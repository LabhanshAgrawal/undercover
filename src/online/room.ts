/**
 * The rules of a game played on everyone's own phone. Only the server holds
 * the `Room`. Phones send actions and get back a `View` with just what that
 * player may see.
 */
import {
  createGame,
  eliminate,
  findWinner,
  GameState,
  Infiltrators,
  Player,
  Winner,
} from "@/utils/gameState";
import { maxInfiltrators } from "@/utils/roles";
import { rotateTo } from "@/utils/turnOrder";

export const MIN_PLAYERS = 3;
const MAX_PLAYERS = 20;
const MAX_NAME = 20;

/** The id is secret: it proves who is asking, so views never include it. */
type Member = { id: string; name: string };

type Outcome =
  | {
      kind: "out";
      name: string;
      role: Player["role"];
      tally: Tally;
      wrongGuess?: string;
    }
  | { kind: "tie"; tally: Tally };

type Tally = { name: string; votes: number }[];

type Stage = "reveal" | "clues" | "vote" | "guess" | "outcome";

type OnlineGame = {
  base: GameState;
  stage: Stage;
  /** Players who have looked at their word. */
  ready: string[];
  /** Voter to the player they voted for. */
  votes: Record<string, string>;
  /** Set for the second vote after a tie. */
  tied: string[] | null;
  /** Who Mr. White's guess or the result is about. */
  outcome: Outcome | null;
};

export type Room = {
  code: string;
  hostId: string;
  /** In seating order. */
  members: Member[];
  infiltrators: Infiltrators;
  game: OnlineGame | null;
  previousStarter?: string;
};

export type PlayerAction =
  | { type: "join"; name: string }
  | { type: "leave" }
  | { type: "ready" }
  | { type: "vote"; ballot: string; name: string }
  | { type: "guess"; word: string }
  /** Only works while the host is away. */
  | { type: "take-over" };

export type HostAction =
  /** `after` is the game being replaced, so a double tap deals only once. */
  | { type: "start"; after: number | null }
  | { type: "begin-round" }
  | { type: "open-voting" }
  | { type: "close-voting" }
  | { type: "skip-guess" }
  | { type: "continue" }
  | { type: "to-lobby" }
  | { type: "remove"; name: string }
  | { type: "reorder"; names: string[] }
  | { type: "infiltrators"; infiltrators: Infiltrators };

export type GameView = {
  id: number;
  stage: Stage | "over";
  round: number;
  /** Your own word. Null for Mr. White and for people only watching. */
  word: string | null;
  playing: boolean;
  alive: boolean;
  /** Roles are filled in once they are public. */
  players: { name: string; isAlive: boolean; role: Player["role"] | null }[];
  ready: string[];
  voted: string[];
  myVote: string | null;
  tied: string[] | null;
  /** Changes with every vote, so a late tap can't count in the next one. */
  ballot: string;
  outcome: Outcome | null;
  result: { winner: Winner; realWord: string; fakeWord: string } | null;
};

export type View = {
  code: string;
  /** Goes up with every change, so late replies can be told apart. */
  version: number;
  you: string;
  isHost: boolean;
  /** The host has been gone long enough for someone else to take over. */
  hostAway: boolean;
  members: { name: string; online: boolean; isHost: boolean }[];
  infiltrators: Infiltrators;
  game: GameView | null;
};

const CODE_LETTERS = "BCDFGHJKLMNPQRSTVWXZ"; // no vowels, so no words
export const CODE_LENGTH = 5;

export function createCode() {
  const random = crypto.getRandomValues(new Uint32Array(CODE_LENGTH));
  return Array.from(random, (n) => CODE_LETTERS[n % CODE_LETTERS.length]).join(
    ""
  );
}

export const cleanCode = (code: string) =>
  code
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, CODE_LENGTH);

/** A problem the player can fix, worded for them. */
export class PlayerError extends Error {}

const cleanName = (name: unknown) => String(name).trim().slice(0, MAX_NAME);
const normalizeWord = (word: string) =>
  word.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();

export const createRoom = (hostId: string, hostName: string): Room => ({
  code: createCode(),
  hostId,
  members: [{ id: hostId, name: cleanName(hostName) }],
  infiltrators: { white: 0, black: 1 },
  game: null,
});

const living = (game: OnlineGame) =>
  game.base.players.filter((player) => player.isAlive);

const isLiving = (game: OnlineGame, name: string) =>
  living(game).some((player) => player.name === name);

const ballotOf = (game: OnlineGame) =>
  [game.base.id, game.base.round, game.tied ? 2 : 1].join("-");

const withGame = (room: Room, changes: Partial<OnlineGame>): Room =>
  room.game ? { ...room, game: { ...room.game, ...changes } } : room;

/** A smaller group may not have room for as many infiltrators. */
function fitInfiltrators(room: Room): Room {
  const limit = maxInfiltrators(room.members.length);
  const { white, black } = room.infiltrators;
  if (white + black <= limit) return room;
  const fitted = Math.min(black, limit);
  return { ...room, infiltrators: { black: fitted, white: limit - fitted } };
}

function countVotes(room: Room): Room {
  const game = room.game;
  if (!game) return room;

  const counts = new Map<string, number>();
  Object.values(game.votes).forEach((name) =>
    counts.set(name, (counts.get(name) ?? 0) + 1)
  );
  const tally = Array.from(counts, ([name, votes]) => ({ name, votes })).sort(
    (a, b) => b.votes - a.votes
  );
  if (tally.length === 0) return room;

  const top = tally.filter(({ votes }) => votes === tally[0].votes);
  if (top.length > 1) {
    // One more vote between the tied players; if that ties too, nobody is out.
    return game.tied
      ? withGame(room, { stage: "outcome", outcome: { kind: "tie", tally } })
      : withGame(room, { tied: top.map(({ name }) => name), votes: {} });
  }

  const { name } = top[0];
  const role = game.base.players.find((p) => p.name === name)!.role;
  return withGame(room, {
    stage: role === "white" ? "guess" : "outcome",
    outcome: { kind: "out", name, role, tally },
  });
}

const countIfComplete = (room: Room): Room =>
  room.game?.stage === "vote" &&
  living(room.game).every(({ name }) => name in room.game!.votes)
    ? countVotes(room)
    : room;

const beginIfReady = (room: Room): Room =>
  room.game?.stage === "reveal" &&
  living(room.game).every(({ name }) => room.game!.ready.includes(name))
    ? beginRound(room)
    : room;

const beginRound = (room: Room): Room =>
  room.game
    ? withGame(room, {
        stage: "clues",
        votes: {},
        tied: null,
        outcome: null,
        base: { ...room.game.base, round: Math.max(room.game.base.round, 1) },
      })
    : room;

/** Takes someone out of the game in progress without ending the round. */
function dropFromGame(room: Room, name: string): Room {
  const game = room.game;
  if (!game || game.base.winner || !isLiving(game, name)) return room;

  const marked = game.base.players.map((player) =>
    player.name === name ? { ...player, isAlive: false } : player
  );
  const winner = findWinner(marked);
  const first = marked.findIndex((player) => player.isAlive);
  const players = winner ? marked : rotateTo(marked, first);

  const votes = Object.fromEntries(
    Object.entries(game.votes).filter(
      ([voter, target]) => voter !== name && target !== name
    )
  );
  const stillTied = game.tied?.filter((other) => other !== name) ?? null;
  const tieOver = stillTied !== null && stillTied.length < 2;

  let next = withGame(room, {
    base: { ...game.base, players, winner },
    votes: tieOver ? {} : votes,
    tied: tieOver ? null : stillTied,
  });
  if (game.stage === "guess" && game.outcome?.kind === "out") {
    if (game.outcome.name === name) next = withGame(next, { stage: "outcome" });
  }
  return winner ? next : beginIfReady(countIfComplete(next));
}

function removeMember(room: Room, name: string): Room {
  const member = room.members.find((m) => m.name === name);
  if (member?.id === room.hostId) return room;
  if (!member) return dropFromGame(room, name);
  return fitInfiltrators({
    ...dropFromGame(room, name),
    members: room.members.filter((m) => m !== member),
  });
}

function join(room: Room, id: string, rawName: string): Room {
  const name = cleanName(rawName);
  if (room.members.some((member) => member.id === id)) return room;
  if (!name) throw new PlayerError("Enter a name to join.");
  if (room.members.length >= MAX_PLAYERS)
    throw new PlayerError("This game is full.");
  // Names stay taken while a game they belong to is running.
  const taken = [
    ...room.members.map((member) => member.name),
    ...(room.game?.base.players.map((player) => player.name) ?? []),
  ];
  if (taken.some((other) => other.toLowerCase() === name.toLowerCase()))
    throw new PlayerError(`${name} is already playing. Try another name.`);
  return { ...room, members: [...room.members, { id, name }] };
}

/** Throws a `PlayerError` when someone can't join. */
export function applyPlayerAction(
  room: Room,
  id: string,
  action: PlayerAction
): Room {
  if (action.type === "join") return join(room, id, action.name);

  const name = room.members.find((member) => member.id === id)?.name;
  if (!name) return room;
  if (action.type === "leave") return removeMember(room, name);

  const game = room.game;
  if (!game || game.base.winner || !isLiving(game, name)) return room;

  switch (action.type) {
    case "ready":
      if (game.stage !== "reveal" || game.ready.includes(name)) return room;
      return beginIfReady(withGame(room, { ready: [...game.ready, name] }));

    case "vote": {
      const allowed =
        game.stage === "vote" &&
        action.ballot === ballotOf(game) &&
        action.name !== name &&
        isLiving(game, action.name) &&
        (!game.tied || game.tied.includes(action.name));
      if (!allowed) return room;
      return countIfComplete(
        withGame(room, { votes: { ...game.votes, [name]: action.name } })
      );
    }

    case "guess": {
      const { outcome } = game;
      if (game.stage !== "guess" || outcome?.kind !== "out") return room;
      const guess = String(action.word).trim().slice(0, 40);
      if (outcome.name !== name || !normalizeWord(guess)) return room;
      if (normalizeWord(guess) === normalizeWord(game.base.realWord))
        return withGame(room, { base: { ...game.base, winner: "white" } });
      return withGame(room, {
        stage: "outcome",
        outcome: { ...outcome, wrongGuess: guess },
      });
    }

    default:
      return room;
  }
}

function start(room: Room): Room {
  if (room.members.length < MIN_PLAYERS) return room;
  const base = createGame(
    room.members.map((member) => member.name),
    room.infiltrators,
    room.previousStarter
  );
  return {
    ...room,
    previousStarter: base.startingPlayer,
    game: {
      base,
      stage: "reveal",
      ready: [],
      votes: {},
      tied: null,
      outcome: null,
    },
  };
}

export function applyHostAction(room: Room, action: HostAction): Room {
  const game = room.game;
  switch (action.type) {
    case "start":
      return (game?.base.id ?? null) === action.after ? start(room) : room;
    case "to-lobby":
      return fitInfiltrators({ ...room, game: null });
    case "remove":
      return removeMember(room, action.name);
    case "infiltrators": {
      const white = Math.floor(Number(action.infiltrators?.white));
      const black = Math.floor(Number(action.infiltrators?.black));
      if (!(white >= 0 && black >= 0 && white + black >= 1)) return room;
      return fitInfiltrators({ ...room, infiltrators: { white, black } });
    }
    case "reorder": {
      if (!Array.isArray(action.names)) return room;
      const seat = (member: Member) => action.names.indexOf(member.name);
      return {
        ...room,
        members: [...room.members].sort((a, b) => seat(a) - seat(b)),
      };
    }
    case "begin-round":
      return game?.stage === "reveal" ? beginRound(room) : room;
    case "open-voting":
      return game?.stage === "clues"
        ? withGame(room, { stage: "vote", votes: {}, tied: null })
        : room;
    case "close-voting":
      return game?.stage === "vote" ? countVotes(room) : room;
    case "skip-guess":
      return game?.stage === "guess"
        ? withGame(room, { stage: "outcome" })
        : room;
    case "continue": {
      if (game?.stage !== "outcome" || !game.outcome) return room;
      const { outcome } = game;
      if (outcome.kind === "out")
        return beginRound(
          withGame(room, { base: eliminate(game.base, outcome.name) })
        );
      return beginRound(
        withGame(room, { base: { ...game.base, round: game.base.round + 1 } })
      );
    }
    default:
      return room; // from the network, so it could be anything
  }
}

function viewGame(game: OnlineGame, name: string): GameView {
  const { base, outcome } = game;
  const self = base.players.find((player) => player.name === name);
  const over = base.winner !== null;

  return {
    id: base.id,
    stage: over ? "over" : game.stage,
    round: base.round,
    word: self?.word ?? null,
    playing: !!self,
    alive: !!self?.isAlive,
    players: base.players.map((player) => ({
      name: player.name,
      isAlive: player.isAlive,
      role: over || !player.isAlive ? player.role : null,
    })),
    ready: game.ready,
    voted: Object.keys(game.votes),
    myVote: game.votes[name] ?? null,
    tied: game.tied,
    ballot: ballotOf(game),
    outcome,
    result: base.winner && {
      winner: base.winner,
      realWord: base.realWord,
      fakeWord: base.fakeWord,
    },
  };
}

/** Seconds since each player's phone last checked in, by member id. */
export type Away = Record<string, number>;

const AWAY_SECONDS = 25;
const TAKE_OVER_SECONDS = 60;
const awayFor = (away: Away, id: string) => away[id] ?? Infinity;

export const canTakeOver = (room: Room, away: Away) =>
  awayFor(away, room.hostId) > TAKE_OVER_SECONDS;

/** Null for anyone who isn't in the room. */
export function viewFor(
  room: Room,
  version: number,
  id: string,
  away: Away
): View | null {
  const member = room.members.find((other) => other.id === id);
  if (!member) return null;
  return {
    code: room.code,
    version,
    you: member.name,
    isHost: id === room.hostId,
    hostAway: canTakeOver(room, away),
    members: room.members.map((other) => ({
      name: other.name,
      online: other.id === id || awayFor(away, other.id) <= AWAY_SECONDS,
      isHost: other.id === room.hostId,
    })),
    infiltrators: room.infiltrators,
    game: room.game && viewGame(room.game, member.name),
  };
}
