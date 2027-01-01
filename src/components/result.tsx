import { ReactNode } from "react";
import { useScrollToTop } from "@/utils/useScrollToTop";
import { ROLE_BADGES, ROLE_LABELS } from "@/utils/roles";
import { Player, Winner } from "@/utils/gameState";
import { InstallSuggestion } from "./install";
import { SpyIcon } from "./icons";

type Props = {
  winner: Winner;
  players: Pick<Player, "name" | "role">[];
  realWord: string;
  fakeWord: string;
  /** The buttons at the bottom. */
  actions: ReactNode;
};

const COPY: Record<Winner, { title: string; detail: string }> = {
  civilians: {
    title: "Civilians win",
    detail: "Every infiltrator was found.",
  },
  infiltrators: {
    title: "Infiltrators win",
    detail: "Only one civilian is left.",
  },
  white: {
    title: "Mr. White wins",
    detail: "They guessed the word.",
  },
};

export default function Result({
  winner,
  players,
  realWord,
  fakeWord,
  actions,
}: Props) {
  useScrollToTop();
  const hasUndercover = players.some((player) => player.role === "black");

  return (
    <div className="screen">
      <header className="hero">
        <span className="hero-mark">
          <SpyIcon />
        </span>
        <h1 className="headline">{COPY[winner].title}</h1>
        <p className="muted">{COPY[winner].detail}</p>
      </header>

      <dl className="card words">
        <div>
          <dt className="muted">Civilian word</dt>
          <dd>{realWord}</dd>
        </div>
        {hasUndercover && (
          <div>
            <dt className="muted">Undercover word</dt>
            <dd>{fakeWord}</dd>
          </div>
        )}
      </dl>

      <section className="card" aria-labelledby="roles-title">
        <h2 id="roles-title" className="title">
          Who was who
        </h2>
        <ul className="rows">
          {players.map((player) => (
            <li key={player.name} className="row">
              <span className="row-name">{player.name}</span>
              <span className={ROLE_BADGES[player.role]}>
                {ROLE_LABELS[player.role]}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="actions">{actions}</div>
      <InstallSuggestion />
    </div>
  );
}
