import { FormEvent, ReactNode, useRef, useState } from "react";
import { useScrollToTop } from "@/utils/useScrollToTop";
import { Infiltrators } from "@/utils/gameState";
import { MIN_PLAYERS } from "@/online/room";
import { maxInfiltrators } from "@/utils/roles";
import Intro from "./intro";
import PlayerList from "./playerList";
import InfiltratorPicker from "./infiltratorPicker";

type Props = {
  players: string[];
  setPlayers: (players: string[]) => void;
  infiltrators: Infiltrators;
  setInfiltrators: (infiltrators: Infiltrators) => void;
  startGame: () => void;
  /** Switches between one phone and everyone's own. */
  modePicker: ReactNode;
};

export default function Players({
  players,
  setPlayers,
  infiltrators,
  setInfiltrators,
  startGame,
  modePicker,
}: Props) {
  useScrollToTop();
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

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

  return (
    <div className="screen">
      <Intro />
      {modePicker}

      <section className="card" aria-labelledby="players-title">
        <div className="section-head">
          <h2 id="players-title" className="title">
            Players
          </h2>
          <span className="muted">{players.length}</span>
        </div>
        <p className="muted">
          Add names in the order you&apos;re sitting.
          {players.length > 1 && " Drag to change it."}
        </p>
        {players.length > 0 && (
          <PlayerList
            players={players}
            setPlayers={setPlayers}
            removePlayer={removePlayer}
          />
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

      <InfiltratorPicker
        playerCount={players.length}
        infiltrators={infiltrators}
        setInfiltrators={setInfiltrators}
      />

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
