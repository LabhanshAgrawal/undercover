import { FormEvent, useState } from "react";
import clsx from "clsx";
import { useScrollToTop } from "@/utils/useScrollToTop";
import { ROLE_BADGES, ROLE_LABELS } from "@/utils/roles";
import { Player } from "./game";
import Modal from "./modal";

type Props = {
  round: number;
  players: Player[];
  realWord: string;
  onEliminate: (name: string) => void;
  onMrWhiteWin: () => void;
  endGame: () => void;
};

type Step =
  | { type: "confirm" | "guess"; player: Player }
  | { type: "outcome"; player: Player; wrongGuess?: string }
  | { type: "quit" };

const normalize = (word: string) =>
  word.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();

export default function Vote({
  round,
  players,
  realWord,
  onEliminate,
  onMrWhiteWin,
  endGame,
}: Props) {
  useScrollToTop();
  const [step, setStep] = useState<Step | null>(null);
  const [guess, setGuess] = useState("");

  const alive = players.filter((player) => player.isAlive);
  const out = players.filter((player) => !player.isAlive);
  const close = () => setStep(null);

  const checkGuess = (event: FormEvent, player: Player) => {
    event.preventDefault();
    if (!normalize(guess)) return;
    if (normalize(guess) === normalize(realWord)) onMrWhiteWin();
    else setStep({ type: "outcome", player, wrongGuess: guess.trim() });
  };

  return (
    <div className="screen">
      <header className="section-head">
        <h1 className="title">Round {round}</h1>
        <button
          type="button"
          className="btn btn--quiet"
          onClick={() => setStep({ type: "quit" })}
        >
          End game
        </button>
      </header>

      <div className="starter">
        <p className="muted">Goes first</p>
        <p className="headline">{alive[0].name}</p>
        <p className="muted">
          Each player gives a clue, in the order below. Then vote.
        </p>
      </div>

      <section className="card" aria-labelledby="vote-title">
        <h2 id="vote-title" className="title">
          Who&apos;s out?
        </h2>
        <ol className="rows">
          {alive.map((player, i) => (
            <li key={player.name} className="row">
              <span className={clsx("seat", i === 0 && "seat--first")}>
                {i + 1}
              </span>
              <span className="row-name">{player.name}</span>
              <button
                type="button"
                className="btn btn--secondary btn--danger"
                aria-label={`Vote out ${player.name}`}
                onClick={() => setStep({ type: "confirm", player })}
              >
                Vote out
              </button>
            </li>
          ))}
        </ol>
      </section>

      {out.length > 0 && (
        <section className="card" aria-labelledby="out-title">
          <h2 id="out-title" className="title">
            Already out
          </h2>
          <ul className="rows">
            {out.map((player) => (
              <li key={player.name} className="row row--out">
                <span className="row-name">{player.name}</span>
                <span className={ROLE_BADGES[player.role]}>
                  {ROLE_LABELS[player.role]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {step?.type === "confirm" && (
        <Modal
          key="confirm"
          title={`Vote out ${step.player.name}?`}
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
                onClick={() =>
                  setStep({
                    type: step.player.role === "white" ? "guess" : "outcome",
                    player: step.player,
                  })
                }
              >
                Vote out
              </button>
            </>
          }
        >
          <p className="muted">Their role will be shown to everyone.</p>
        </Modal>
      )}

      {step?.type === "guess" && (
        <Modal
          key="guess"
          title={`${step.player.name} is Mr. White`}
          footer={
            <button
              type="submit"
              form="guess-form"
              className="btn btn--primary"
              disabled={!normalize(guess)}
            >
              Submit guess
            </button>
          }
        >
          <p className="muted">
            One last chance: guess the civilians&apos; word to win.
          </p>
          <form
            id="guess-form"
            onSubmit={(event) => checkGuess(event, step.player)}
          >
            <input
              type="text"
              className="input"
              aria-label="Your guess"
              placeholder="Your guess"
              autoComplete="off"
              spellCheck={false}
              value={guess}
              onChange={(event) => setGuess(event.target.value)}
            />
          </form>
        </Modal>
      )}

      {step?.type === "outcome" && (
        <Modal
          key="outcome"
          title={
            step.wrongGuess
              ? "Wrong guess"
              : `${step.player.name} was ${
                  step.player.role === "civilian" ? "a civilian" : "undercover"
                }`
          }
          footer={
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => onEliminate(step.player.name)}
            >
              Continue
            </button>
          }
        >
          <p className="muted">
            {step.wrongGuess
              ? `The word isn't “${step.wrongGuess}”. ${step.player.name} is out.`
              : step.player.role === "civilian"
              ? "You voted out one of your own."
              : "Good call. That's one infiltrator down."}
          </p>
        </Modal>
      )}

      {step?.type === "quit" && (
        <Modal
          key="quit"
          title="End this game?"
          onClose={close}
          footer={
            <>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={close}
              >
                Keep playing
              </button>
              <button
                type="button"
                className="btn btn--primary btn--danger"
                onClick={endGame}
              >
                End game
              </button>
            </>
          }
        >
          <p className="muted">Your player list will be kept.</p>
        </Modal>
      )}
    </div>
  );
}
