import sample from "lodash/sample";
import sampleSize from "lodash/sampleSize";
import shuffle from "lodash/shuffle";
import data from "@/pages/api/data.json";
import { pickStarter, rotateTo } from "./turnOrder";

export type Player = {
  name: string;
  role: "white" | "black" | "civilian";
  /** Mr. White has no word. */
  word: string | null;
  isAlive: boolean;
};

export type Infiltrators = { white: number; black: number };

export type Winner = "civilians" | "infiltrators" | "white";

/** Where a vote has got to. Saved, so reopening can't undo a shown role. */
export type VoteStep = {
  type: "confirm" | "guess" | "outcome";
  name: string;
  wrongGuess?: string;
};

/** Everything needed to carry on with a game after closing the tab. */
export type GameState = {
  id: number;
  startingPlayer: string;
  realWord: string;
  fakeWord: string;
  /** Seating order, beginning with whoever starts the round. */
  players: Player[];
  /** 0 while players are looking at their words. */
  round: number;
  revealIndex: number;
  vote: VoteStep | null;
  winner: Winner | null;
};

export function createGame(
  names: string[],
  infiltrators: Infiltrators,
  previousStarter?: string
): GameState {
  const [realWord, fakeWord] = shuffle(sample(data.words));
  const white = sampleSize(names, infiltrators.white);
  const black = sampleSize(
    names.filter((name) => !white.includes(name)),
    infiltrators.black
  );
  const startingPlayer = pickStarter(names, previousStarter);

  return {
    id: Date.now(),
    startingPlayer,
    realWord,
    fakeWord,
    players: rotateTo(names, names.indexOf(startingPlayer)).map((name) => {
      if (white.includes(name))
        return { name, role: "white", word: null, isAlive: true };
      if (black.includes(name))
        return { name, role: "black", word: fakeWord, isAlive: true };
      return { name, role: "civilian", word: realWord, isAlive: true };
    }),
    round: 0,
    revealIndex: 0,
    vote: null,
    winner: null,
  };
}

export function findWinner(players: Player[]): Winner | null {
  const alive = players.filter((player) => player.isAlive);
  const civilians = alive.filter((player) => player.role === "civilian");
  if (civilians.length === alive.length) return "civilians";
  if (civilians.length <= 1) return "infiltrators";
  return null;
}

export function eliminate(game: GameState, name: string): GameState {
  const players = game.players.map((player) =>
    player.name === name ? { ...player, isAlive: false } : player
  );
  const winner = findWinner(players);
  if (winner) return { ...game, players, winner, vote: null };

  // Every elimination begins a new round, so choose a new living starter.
  const starter = pickStarter(
    players.filter((player) => player.isAlive).map((player) => player.name),
    game.players[0].name
  );
  return {
    ...game,
    players: rotateTo(
      players,
      players.findIndex((player) => player.name === starter)
    ),
    round: game.round + 1,
    vote: null,
  };
}

const STORAGE_KEY = "undercover-game-v1";

type Saved = { game: GameState | null; previousStarter?: string };

export function loadGame(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (saved && (saved.game === null || saved.game?.players?.length > 0))
      return saved;
  } catch {}
  return { game: null };
}

/** Storage can be blocked or full; the game still works without it. */
export function saveGame(saved: Saved) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {}
}
