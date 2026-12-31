import { FormEvent, useState } from "react";
import clsx from "clsx";
import { useScrollToTop } from "@/utils/useScrollToTop";
import { ROLE_BADGES, ROLE_LABELS } from "@/utils/roles";
import { eliminate, GameState, VoteStep } from "@/utils/gameState";
import EndGameButton, { EndGameActions } from "./endGame";
import Modal from "./modal";

type Props = {
  game: GameState;
  setGame: (game: GameState) => void;
  endGame: EndGameActions;
};

const normalize = (word: string) =>
  word.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();

export default function Vote({ game, setGame, endGame }: Props) {
  const { round, players, realWord, vote } = game;
  useScrollToTop();
  const [guess, setGuess] = useState("");

  const setVote = (next: VoteStep | null) => setGame({ ...game, vote: next });
  const target = vote && players.find((player) => player.name === vote.name);
  const alive = players.filter((player) => player.isAlive);
  const out = players.filter((player) => !player.isAlive);
  const close = () => setVote(null);

  const checkGuess = (event: FormEvent, name: string) => {
    event.preventDefault();
    if (!normalize(guess)) return;
    if (normalize(guess) === normalize(realWord)) {
      setGame({ ...game, vote: null, winner: "white" });
    } else {
      setVote({ type: "outcome", name, wrongGuess: guess.trim() });
    }
  };

  return (
    <div className="screen">
      <header className="section-head">
        <h1 className="title">Round {round}</h1>
        <EndGameButton {...endGame} />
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
                onClick={() => setVote({ type: "confirm", name: player.name })}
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

      {target && vote?.type === "confirm" && (
        <Modal
          key="confirm"
          title={`Vote out ${target.name}?`}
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
                  setVote({
                    type: target.role === "white" ? "guess" : "outcome",
                    name: target.name,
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

      {target && vote?.type === "guess" && (
        <Modal
          key="guess"
          title={`${target.name} is Mr. White`}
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
            onSubmit={(event) => checkGuess(event, target.name)}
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

      {target && vote?.type === "outcome" && (
        <Modal
          key="outcome"
          title={
            vote.wrongGuess
              ? "Wrong guess"
              : `${target.name} was ${
                  target.role === "civilian" ? "a civilian" : "undercover"
                }`
          }
          footer={
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => setGame(eliminate(game, target.name))}
            >
              Continue
            </button>
          }
        >
          <p className="muted">
            {vote.wrongGuess
              ? `The word isn't “${vote.wrongGuess}”. ${target.name} is out.`
              : target.role === "civilian"
              ? "You voted out one of your own."
              : "Good call. That's one infiltrator down."}
          </p>
        </Modal>
      )}
    </div>
  );
}
