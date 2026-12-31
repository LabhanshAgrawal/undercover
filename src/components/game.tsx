import { useState } from "react";
import sampleSize from "lodash/sampleSize";
import shuffle from "lodash/shuffle";
import RevealRoles from "./revealRoles";
import Vote from "./vote";
import Result, { Winner } from "./result";
import { pickStarter, rotateTo } from "@/utils/turnOrder";

export type Player = {
  name: string;
  role: "white" | "black" | "civilian";
  /** Mr. White has no word. */
  word: string | null;
  isAlive: boolean;
};

type Props = {
  players: string[];
  infiltrators: {
    white: number;
    black: number;
  };
  words: string[];
  startingPlayer: string;
  playAgain: () => void;
  endGame: () => void;
};

function findWinner(players: Player[]): Winner | null {
  const alive = players.filter((player) => player.isAlive);
  const civilians = alive.filter((player) => player.role === "civilian");
  if (civilians.length === alive.length) return "civilians";
  if (civilians.length <= 1) return "infiltrators";
  return null;
}

export default function Game({
  players: names,
  infiltrators,
  words,
  startingPlayer,
  playAgain,
  endGame,
}: Props) {
  const [[realWord, fakeWord]] = useState(() => shuffle(words));

  const [players, setPlayers] = useState<Player[]>(() => {
    const white = sampleSize(names, infiltrators.white);
    const black = sampleSize(
      names.filter((name) => !white.includes(name)),
      infiltrators.black
    );
    const start = Math.max(names.indexOf(startingPlayer), 0);
    return rotateTo(names, start).map((name) => {
      if (white.includes(name))
        return { name, role: "white", word: null, isAlive: true };
      if (black.includes(name))
        return { name, role: "black", word: fakeWord, isAlive: true };
      return { name, role: "civilian", word: realWord, isAlive: true };
    });
  });

  const [round, setRound] = useState(0);
  const [winner, setWinner] = useState<Winner | null>(null);

  const eliminate = (name: string) => {
    const updated = players.map((player) =>
      player.name === name ? { ...player, isAlive: false } : player
    );
    const result = findWinner(updated);
    if (result) {
      setPlayers(updated);
      setWinner(result);
      return;
    }
    // Every elimination begins a new round, so choose a new living starter.
    const starter = pickStarter(
      updated.filter((player) => player.isAlive).map((player) => player.name),
      players[0].name
    );
    setPlayers(
      rotateTo(
        updated,
        updated.findIndex((player) => player.name === starter)
      )
    );
    setRound(round + 1);
  };

  if (winner) {
    return (
      <Result
        winner={winner}
        players={players}
        realWord={realWord}
        fakeWord={fakeWord}
        playAgain={playAgain}
        endGame={endGame}
      />
    );
  }

  if (round === 0) {
    return <RevealRoles players={players} onDone={() => setRound(1)} />;
  }

  return (
    <Vote
      key={round}
      round={round}
      players={players}
      realWord={realWord}
      onEliminate={eliminate}
      onMrWhiteWin={() => setWinner("white")}
      endGame={endGame}
    />
  );
}
