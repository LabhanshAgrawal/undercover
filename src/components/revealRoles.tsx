import { useState } from "react";
import { useScrollToTop } from "@/utils/useScrollToTop";
import { Player } from "@/utils/gameState";
import EndGameButton, { EndGameActions } from "./endGame";
import { SpyIcon } from "./icons";

type Props = {
  players: Player[];
  index: number;
  onNext: () => void;
  endGame: EndGameActions;
};

export default function RevealRoles({
  players,
  index,
  onNext,
  endGame,
}: Props) {
  useScrollToTop();
  const [revealed, setRevealed] = useState(false);

  const player = players[index];
  const next = players[index + 1];

  const advance = () => {
    setRevealed(false);
    onNext();
  };

  return (
    <div className="screen">
      <header className="progress">
        <div
          className="progress-bar-track"
          role="progressbar"
          aria-label="Players who have seen their word"
          aria-valuemin={0}
          aria-valuemax={players.length}
          aria-valuenow={index}
        >
          <div
            className="progress-bar-fill"
            style={{ width: `${(index / players.length) * 100}%` }}
          />
        </div>
        <div className="section-head">
          <p className="muted">
            Player {index + 1} of {players.length}
          </p>
          <EndGameButton {...endGame} />
        </div>
      </header>

      {/* Every role gets the same card, so a glance across the table gives
          nothing away. */}
      <div
        key={`${index}-${revealed}`}
        className={revealed ? "secret secret--up" : "secret secret--down"}
      >
        {revealed ? (
          <>
            <p className="muted">{player.name}, your word is</p>
            <p className="secret-word">{player.word ?? "No word"}</p>
            <p className="muted">
              {player.word
                ? "Remember it, and keep it to yourself."
                : "You are Mr. White. Listen closely and blend in."}
            </p>
          </>
        ) : (
          <div className="secret-label">
            <span className="hero-mark">
              <SpyIcon />
            </span>
            <p className="muted">Pass the phone to</p>
            <h1 className="headline">{player.name}</h1>
          </div>
        )}
      </div>

      <div className="actions">
        {revealed ? (
          <button
            key="hide"
            type="button"
            className="btn btn--primary btn--lg"
            onClick={advance}
          >
            {next ? `Hide and pass to ${next.name}` : "Hide and start round 1"}
          </button>
        ) : (
          <button
            key="show"
            type="button"
            className="btn btn--primary btn--lg"
            onClick={() => setRevealed(true)}
          >
            Show my word
          </button>
        )}
      </div>
    </div>
  );
}
