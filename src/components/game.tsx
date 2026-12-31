import { useState } from "react";
import sampleSize from "lodash/sampleSize";
import AssignRoles from "./assignRoles";
import Vote from "./vote";
import { rotateTo } from "@/utils/turnOrder";

export type Player = {
  name: string;
  role: "white" | "black" | "civilian";
  word: string;
  isAlive: boolean;
};

type Props = {
  players: string[];
  infiltrators: {
    white: number;
    black: number;
  };
  endGame: () => void;
  words: string[];
  startingPlayer?: string;
};

export default function Game({
  players: _players,
  infiltrators,
  endGame,
  words,
  startingPlayer,
}: Props) {
  const [[realWord, fakeWord]] = useState(() => {
    const rotateBy = Math.floor(Math.random() * words.length);
    return [...words.slice(rotateBy), ...words.slice(0, rotateBy)];
  });

  const [players, setPlayers] = useState<Player[]>(() => {
    const white = sampleSize(_players, infiltrators.white);
    const black = sampleSize(
      _players.filter((player) => !white.includes(player)),
      infiltrators.black
    );
    const start = Math.max(
      _players.findIndex((player) => player === startingPlayer),
      0
    );
    return rotateTo(_players, start).map(
      (player) => {
        if (white.includes(player))
          return {
            name: player,
            role: "white",
            word: "You are Mr. White",
            isAlive: true,
          };
        if (black.includes(player))
          return { name: player, role: "black", word: fakeWord, isAlive: true };
        return {
          name: player,
          role: "civilian",
          word: realWord,
          isAlive: true,
        };
      }
    );
  });

  const [rolesAssigned, setRolesAssigned] = useState(false);

  return (
    <div className="flex flex-col items-center justify-center">
      {!rolesAssigned ? (
        <AssignRoles players={players} setRolesAssigned={setRolesAssigned} />
      ) : (
        <Vote players={players} setPlayers={setPlayers} realWord={realWord} endGame={endGame}/>
      )}
    </div>
  );
}
