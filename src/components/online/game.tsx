import { FormEvent, ReactNode, useState } from "react";
import clsx from "clsx";
import { GameView, HostAction, PlayerAction, View } from "@/online/room";
import { ROLE_BADGES, ROLE_LABELS } from "@/utils/roles";
import { useScrollToTop } from "@/utils/useScrollToTop";
import { SpyIcon } from "../icons";
import Modal from "../modal";
import Result from "../result";
import LeaveButton from "./leaveButton";

type Props = {
  view: View;
  game: GameView;
  act: (action: PlayerAction) => void;
  /** Only on the host's phone. */
  host?: (action: HostAction) => void;
  onLeave: () => void;
};

const list = (names: string[]) =>
  names.length < 2
    ? names.join("")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

function Header({
  title,
  game,
  host,
  onLeave,
}: Pick<Props, "game" | "host" | "onLeave"> & { title: string }) {
  return (
    <header className="section-head">
      <h1 className="title">{title}</h1>
      <LeaveButton
        isHost={!!host}
        inGame
        onLeave={onLeave}
        onRestart={host && (() => host({ type: "start", after: game.id }))}
        onLobby={host && (() => host({ type: "to-lobby" }))}
      />
    </header>
  );
}

/** Your word, face up. Looks the same for everyone at a glance. */
function Word({ word }: { word: string | null }) {
  return (
    <>
      <p className="muted">Your word is</p>
      <p className="secret-word">{word ?? "No word"}</p>
      <p className="muted">
        {word
          ? "Remember it, and keep it to yourself."
          : "You are Mr. White. Listen closely and blend in."}
      </p>
    </>
  );
}

function Reveal({ view, game, act, host, onLeave }: Props) {
  useScrollToTop();
  const [revealed, setRevealed] = useState(false);
  const isReady = game.ready.includes(view.you);
  const living = game.players.filter((player) => player.isAlive);
  const waitingFor = living
    .map((player) => player.name)
    .filter((name) => !game.ready.includes(name));

  return (
    <div className="screen">
      <Header title="Your word" game={game} host={host} onLeave={onLeave} />
      <div
        key={String(revealed)}
        className={revealed ? "secret secret--up" : "secret secret--down"}
      >
        {revealed ? (
          <Word word={game.word} />
        ) : (
          <div className="secret-label">
            <span className="hero-mark">
              <SpyIcon />
            </span>
            <p className="headline">{view.you}</p>
            <p className="muted">
              {isReady
                ? `Waiting for ${list(waitingFor)}`
                : "Make sure nobody can see your screen"}
            </p>
          </div>
        )}
      </div>
      <div className="actions">
        {revealed ? (
          <button
            key="hide"
            type="button"
            className="btn btn--primary btn--lg"
            onClick={() => {
              setRevealed(false);
              act({ type: "ready" });
            }}
          >
            Hide my word
          </button>
        ) : (
          <button
            key="show"
            type="button"
            className={clsx(
              "btn btn--lg",
              isReady ? "btn--secondary" : "btn--primary"
            )}
            onClick={() => setRevealed(true)}
          >
            {isReady ? "Show my word again" : "Show my word"}
          </button>
        )}
        {host && isReady && !revealed && (
          <button
            type="button"
            className="btn btn--quiet"
            onClick={() => host({ type: "begin-round" })}
          >
            Start without waiting
          </button>
        )}
      </div>
    </div>
  );
}

function PeekButton({ word }: { word: string | null }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        className="btn btn--secondary"
        onClick={() => setOpen(true)}
      >
        See my word
      </button>
      {open && (
        <Modal
          title={word ?? "No word"}
          onClose={close}
          footer={
            <button type="button" className="btn btn--primary" onClick={close}>
              Hide
            </button>
          }
        >
          <p className="muted">
            {word
              ? "Keep it to yourself."
              : "You are Mr. White. Listen closely and blend in."}
          </p>
        </Modal>
      )}
    </>
  );
}

/** Lets the host take out someone who has gone, so the game can go on. */
function RemoveButton({
  name,
  host,
}: {
  name: string;
  host: (action: HostAction) => void;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        className="btn btn--quiet"
        aria-label={`Remove ${name}`}
        onClick={() => setOpen(true)}
      >
        Remove
      </button>
      {open && (
        <Modal
          title={`Remove ${name}?`}
          onClose={close}
          footer={
            <>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={close}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn--primary btn--danger"
                onClick={() => {
                  close();
                  host({ type: "remove", name });
                }}
              >
                Remove
              </button>
            </>
          }
        >
          <p className="muted">
            Their phone is locked or offline. Removing them puts them out of
            this game and shows their role.
          </p>
        </Modal>
      )}
    </>
  );
}

function OutList({ game }: { game: GameView }) {
  const out = game.players.filter((player) => !player.isAlive);
  if (out.length === 0) return null;
  return (
    <section className="card" aria-labelledby="out-title">
      <h2 id="out-title" className="title">
        Already out
      </h2>
      <ul className="rows">
        {out.map(({ name, role }) => (
          <li key={name} className="row row--out">
            <span className="row-name">{name}</span>
            {role && (
              <span className={ROLE_BADGES[role]}>{ROLE_LABELS[role]}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Clues({ view, game, host, onLeave }: Props) {
  useScrollToTop();
  const living = game.players.filter((player) => player.isAlive);
  const isOnline = (name: string) =>
    view.members.some((member) => member.name === name && member.online);

  return (
    <div className="screen">
      <Header
        title={`Round ${game.round}`}
        game={game}
        host={host}
        onLeave={onLeave}
      />
      <div className="starter">
        <p className="muted">Goes first</p>
        <p className="headline">
          {living[0].name === view.you ? "You" : living[0].name}
        </p>
        <p className="muted">Say your clues out loud, in the order below.</p>
        {game.alive && <PeekButton word={game.word} />}
      </div>
      <section className="card" aria-labelledby="order-title">
        <h2 id="order-title" className="title">
          Clue order
        </h2>
        <ol className="rows">
          {living.map(({ name }, i) => (
            <li key={name} className="row">
              <span className={clsx("seat", i === 0 && "seat--first")}>
                {i + 1}
              </span>
              <span className="row-name">{name}</span>
              {name === view.you && <span className="muted">You</span>}
              {!isOnline(name) && <span className="muted">Away</span>}
              {host && !isOnline(name) && (
                <RemoveButton name={name} host={host} />
              )}
            </li>
          ))}
        </ol>
      </section>
      <OutList game={game} />
      <div className="actions">
        {host ? (
          <button
            type="button"
            className="btn btn--primary btn--lg"
            onClick={() => host({ type: "open-voting" })}
          >
            Start voting
          </button>
        ) : (
          <p className="waiting">The host starts the vote after the clues</p>
        )}
      </div>
    </div>
  );
}

function Vote({ view, game, act, host, onLeave }: Props) {
  useScrollToTop();
  const [choice, setChoice] = useState<string | null>(null);
  const living = game.players
    .filter((player) => player.isAlive)
    .map((player) => player.name);
  const waitingFor = living.filter((name) => !game.voted.includes(name));
  const options = (game.tied ?? living).filter((name) => name !== view.you);
  const selected = choice ?? game.myVote;
  const canSend = selected !== null && selected !== game.myVote;
  const isOnline = (name: string) =>
    view.members.some((member) => member.name === name && member.online);
  const gone = waitingFor.filter((name) => !isOnline(name));

  return (
    <div className="screen">
      <Header
        title={game.tied ? "Tie! Vote again" : `Round ${game.round} vote`}
        game={game}
        host={host}
        onLeave={onLeave}
      />
      {game.tied && (
        <p className="muted">
          It&apos;s between {list(game.tied)}. If it ties again, nobody is out.
        </p>
      )}

      {game.alive && (
        <fieldset className="card">
          <legend className="sr-only">Who should be out?</legend>
          <p className="title" aria-hidden="true">
            Who should be out?
          </p>
          <p className="muted">Nobody sees who you voted for.</p>
          <div className="rows">
            {options.map((name) => (
              <label key={name} className="row choice">
                <input
                  type="radio"
                  name="vote"
                  checked={selected === name}
                  onChange={() => setChoice(name)}
                />
                <span className="row-name">{name}</span>
                {game.myVote === name && (
                  <span className="muted">Your vote</span>
                )}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <section className="card" aria-live="polite">
        <div className="section-head">
          <h2 className="title">Votes in</h2>
          <span className="muted">
            {living.length - waitingFor.length} of {living.length}
          </span>
        </div>
        {waitingFor.length > 0 && (
          <p className="muted">Waiting for {list(waitingFor)}</p>
        )}
        {host && gone.length > 0 && (
          <ul className="rows">
            {gone.map((name) => (
              <li key={name} className="row">
                <span className="row-name">{name}</span>
                <span className="muted">Away</span>
                <RemoveButton name={name} host={host} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="actions">
        {game.alive && (
          <button
            type="button"
            className="btn btn--primary btn--lg"
            disabled={!canSend}
            onClick={() =>
              selected &&
              act({ type: "vote", ballot: game.ballot, name: selected })
            }
          >
            {!selected
              ? "Choose a player"
              : canSend
              ? game.myVote
                ? `Change vote to ${selected}`
                : `Vote for ${selected}`
              : `You voted for ${selected}`}
          </button>
        )}
        {host && game.voted.length > 0 && (
          <button
            type="button"
            className="btn btn--quiet"
            onClick={() => host({ type: "close-voting" })}
          >
            Count votes without waiting
          </button>
        )}
      </div>
    </div>
  );
}

function Guess({ view, game, act, host, onLeave }: Props) {
  useScrollToTop();
  const [word, setWord] = useState("");
  const name = game.outcome?.kind === "out" ? game.outcome.name : "";
  const isMe = name === view.you;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (word.trim()) act({ type: "guess", word });
  };

  return (
    <div className="screen">
      <Header
        title={`Round ${game.round}`}
        game={game}
        host={host}
        onLeave={onLeave}
      />
      <div className="starter">
        <p className="headline">
          {isMe ? "You're out, Mr. White" : `${name} is Mr. White`}
        </p>
        <p className="muted">
          {isMe
            ? "One last chance: guess the civilians' word to win."
            : "They get one guess at the word. If they're right, they win."}
        </p>
      </div>
      {isMe ? (
        <form className="card form" onSubmit={submit}>
          <input
            type="text"
            className="input"
            aria-label="Your guess"
            placeholder="Your guess"
            autoComplete="off"
            spellCheck={false}
            maxLength={40}
            value={word}
            onChange={(event) => setWord(event.target.value)}
          />
          <button
            type="submit"
            className="btn btn--primary btn--lg"
            disabled={!/[a-z0-9]/i.test(word)}
          >
            Submit guess
          </button>
        </form>
      ) : (
        <p className="waiting">Waiting for {name} to guess</p>
      )}
      {host && !isMe && (
        <div className="actions">
          <button
            type="button"
            className="btn btn--quiet"
            onClick={() => host({ type: "skip-guess" })}
          >
            Skip their guess
          </button>
        </div>
      )}
    </div>
  );
}

function Outcome({ game, host, onLeave }: Props) {
  useScrollToTop();
  const { outcome } = game;
  if (!outcome) return null;

  let title = "Another tie";
  let detail = "Nobody is out this round.";
  if (outcome.kind === "out") {
    const { name, role, wrongGuess } = outcome;
    title = {
      civilian: `${name} was a civilian`,
      black: `${name} was undercover`,
      white: `${name} was Mr. White`,
    }[role];
    detail = {
      civilian: "You voted out one of your own.",
      black: "Good call. That's one infiltrator down.",
      white: wrongGuess
        ? `They guessed “${wrongGuess}”, which is wrong.`
        : "They didn't get to guess.",
    }[role];
  }

  return (
    <div className="screen">
      <Header
        title={`Round ${game.round}`}
        game={game}
        host={host}
        onLeave={onLeave}
      />
      <div className="starter">
        <p className="headline">{title}</p>
        <p className="muted">{detail}</p>
      </div>
      {outcome.tally.length > 0 && (
        <section className="card" aria-labelledby="tally-title">
          <h2 id="tally-title" className="title">
            Votes
          </h2>
          <ul className="rows">
            {outcome.tally.map(({ name, votes }) => (
              <li key={name} className="row">
                <span className="row-name">{name}</span>
                <span className="seat">{votes}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="actions">
        {host ? (
          <button
            type="button"
            className="btn btn--primary btn--lg"
            onClick={() => host({ type: "continue" })}
          >
            Continue
          </button>
        ) : (
          <p className="waiting">Waiting for the host to continue</p>
        )}
      </div>
    </div>
  );
}

function Watching({ game, host, onLeave }: Props) {
  return (
    <div className="screen">
      <Header
        title="Game in progress"
        game={game}
        host={host}
        onLeave={onLeave}
      />
      <div className="starter">
        <p className="headline">You&apos;re in the next one</p>
        <p className="muted">
          This game started before you joined. Keep this page open.
        </p>
      </div>
    </div>
  );
}

const SCREENS: Record<
  Exclude<GameView["stage"], "over">,
  (props: Props) => ReactNode
> = {
  reveal: (props) => <Reveal {...props} />,
  clues: (props) => <Clues key={props.game.round} {...props} />,
  vote: (props) => <Vote key={props.game.ballot} {...props} />,
  guess: (props) => <Guess {...props} />,
  outcome: (props) => <Outcome {...props} />,
};

export default function OnlineGame(props: Props) {
  const { game, host, onLeave } = props;

  if (game.stage === "over" && game.result) {
    return (
      <Result
        {...game.result}
        players={game.players.map(({ name, role }) => ({
          name,
          role: role ?? "civilian",
        }))}
        actions={
          host ? (
            <>
              <button
                type="button"
                className="btn btn--primary btn--lg"
                onClick={() => host({ type: "start", after: game.id })}
              >
                Play again
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--lg"
                onClick={() => host({ type: "to-lobby" })}
              >
                Change players
              </button>
            </>
          ) : (
            <>
              <p className="waiting">Waiting for the host to play again</p>
              <LeaveButton isHost={false} inGame={false} onLeave={onLeave} />
            </>
          )
        }
      />
    );
  }
  if (game.stage === "over") return null;
  if (!game.playing) return <Watching {...props} />;
  if (game.stage === "reveal" && !game.alive) return <Watching {...props} />;
  return <>{SCREENS[game.stage](props)}</>;
}
