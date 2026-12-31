import { FormEvent, useRef, useState } from "react";
import { useScrollToTop } from "@/utils/useScrollToTop";
import { Infiltrators } from "@/utils/gameState";
import { maxInfiltrators } from "@/utils/roles";
import { InstallButton } from "./install";
import { CloseIcon, MinusIcon, PlusIcon, SpyIcon } from "./icons";

const MIN_PLAYERS = 3;

type Props = {
  players: string[];
  setPlayers: (players: string[]) => void;
  infiltrators: Infiltrators;
  setInfiltrators: (infiltrators: Infiltrators) => void;
  startGame: () => void;
};

const ROLES = [
  { key: "black", name: "Undercover", hint: "Gets a slightly different word" },
  { key: "white", name: "Mr. White", hint: "Gets no word and has to bluff" },
] as const;

export default function Players({
  players,
  setPlayers,
  infiltrators,
  setInfiltrators,
  startGame,
}: Props) {
  useScrollToTop();
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const limit = maxInfiltrators(players.length);
  const total = infiltrators.white + infiltrators.black;
  const missing = MIN_PLAYERS - players.length;

  const removePlayer = (player: string) => {
    const remaining = players.filter((p) => p !== player);
    setPlayers(remaining);
    // A smaller group may not have room for as many infiltrators.
    const newLimit = maxInfiltrators(remaining.length);
    if (total > newLimit) {
      const black = Math.min(infiltrators.black, newLimit);
      setInfiltrators({ black, white: newLimit - black });
    }
  };

  const addPlayer = (event: FormEvent) => {
    event.preventDefault();
    const player = name.trim();
    inputRef.current?.focus();
    if (!player) return;
    if (players.some((p) => p.toLowerCase() === player.toLowerCase())) {
      setError(`${player} is already playing. Try another name.`);
      return;
    }
    setPlayers([...players, player]);
    setName("");
    setError("");
  };

  const otherRole = (role: keyof Infiltrators) =>
    role === "white" ? "black" : "white";

  // At the limit, adding one role takes the place of the other.
  const canAdd = (role: keyof Infiltrators) =>
    total < limit || infiltrators[otherRole(role)] > 0;

  const addInfiltrator = (role: keyof Infiltrators) => {
    const other = otherRole(role);
    const next = { ...infiltrators, [role]: infiltrators[role] + 1 };
    if (total >= limit) next[other] -= 1;
    setInfiltrators(next);
  };

  const removeInfiltrator = (role: keyof Infiltrators) =>
    setInfiltrators({ ...infiltrators, [role]: infiltrators[role] - 1 });

  return (
    <div className="screen">
      <header className="hero">
        <span className="hero-mark">
          <SpyIcon />
        </span>
        <h1 className="headline">Undercover</h1>
        <p className="muted">Someone here has a different word. Find them.</p>
        <InstallButton />
      </header>

      <details className="card rules">
        <summary>How to play</summary>
        <ol>
          <li>Pass the phone around. Everyone looks at their word in secret.</li>
          <li>Take turns giving a one-word clue about your word.</li>
          <li>Talk it over, then vote someone out.</li>
          <li>
            Civilians win when every infiltrator is out. Infiltrators win when
            only one civilian is left.
          </li>
          <li>If Mr. White is voted out, they can still win by guessing the word.</li>
        </ol>
      </details>

      <section className="card" aria-labelledby="players-title">
        <div className="section-head">
          <h2 id="players-title" className="title">
            Players
          </h2>
          <span className="muted">{players.length}</span>
        </div>
        <p className="muted">Add names in the order you&apos;re sitting.</p>
        {players.length > 0 && (
          <ol className="rows">
            {players.map((player, i) => (
              <li key={player} className="row">
                <span className="seat">{i + 1}</span>
                <span className="row-name">{player}</span>
                <button
                  type="button"
                  className="btn btn--quiet btn--icon-only"
                  aria-label={`Remove ${player}`}
                  onClick={() => removePlayer(player)}
                >
                  <CloseIcon />
                </button>
              </li>
            ))}
          </ol>
        )}
        <form className="add-player" onSubmit={addPlayer}>
          <input
            ref={inputRef}
            type="text"
            className="input"
            placeholder="Player name"
            aria-label="Player name"
            aria-invalid={!!error}
            aria-describedby={error ? "name-error" : undefined}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="done"
            maxLength={20}
            spellCheck={false}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
          />
          <button type="submit" className="btn btn--secondary">
            Add
          </button>
        </form>
        {error && (
          <p id="name-error" className="field-error" role="alert">
            {error}
          </p>
        )}
      </section>

      <section className="card" aria-labelledby="infiltrators-title">
        <div className="section-head">
          <h2 id="infiltrators-title" className="title">
            Infiltrators
          </h2>
          <span className="muted">
            {total} of {limit} max
          </span>
        </div>
        <ul className="rows">
          {ROLES.map(({ key, name: role, hint }) => (
            <li key={key} className="row">
              <div className="row-name">
                {role}
                <p className="muted">{hint}</p>
              </div>
              <div className="counter">
                <button
                  type="button"
                  className="btn btn--secondary btn--icon-only"
                  aria-label={`Fewer ${role}`}
                  disabled={infiltrators[key] === 0 || total === 1}
                  onClick={() => removeInfiltrator(key)}
                >
                  <MinusIcon />
                </button>
                <output aria-label={`${role} count`}>{infiltrators[key]}</output>
                <button
                  type="button"
                  className="btn btn--secondary btn--icon-only"
                  aria-label={`More ${role}`}
                  disabled={!canAdd(key)}
                  onClick={() => addInfiltrator(key)}
                >
                  <PlusIcon />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="actions">
        <button
          type="button"
          className="btn btn--primary btn--lg"
          disabled={missing > 0}
          onClick={startGame}
        >
          {missing > 0
            ? `Add ${missing} more ${missing === 1 ? "player" : "players"}`
            : "Start game"}
        </button>
      </div>
    </div>
  );
}
