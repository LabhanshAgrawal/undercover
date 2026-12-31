import Head from "next/head";
import { useEffect, useState } from "react";
import { useCookies } from "react-cookie";
import sample from "lodash/sample";
import Players from "@/components/players";
import Game from "@/components/game";
import { pickStarter } from "@/utils/turnOrder";
import data from "./api/data.json";

const COOKIE_OPTIONS = { path: "/", maxAge: 60 * 60 * 24 * 365 };

type Match = { id: number; words: string[]; startingPlayer: string };

export default function Home() {
  const [match, setMatch] = useState<Match | null>(null);
  const [lastMatch, setLastMatch] = useState<Match | null>(null);
  const [players, setPlayers] = useState<string[]>([]);
  const [infiltrators, setInfiltrators] = useState({
    white: 0,
    black: 1,
  });
  const [cookies, setCookie] = useCookies(["players", "infiltrators"]);

  useEffect(() => {
    if (cookies.players) {
      setPlayers(cookies.players);
    }
    if (cookies.infiltrators) {
      setInfiltrators(cookies.infiltrators);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setCookie("players", players, COOKIE_OPTIONS);
    setCookie("infiltrators", infiltrators, COOKIE_OPTIONS);
  }, [infiltrators, players, setCookie]);

  const startGame = () => {
    const next = {
      id: (lastMatch?.id ?? 0) + 1,
      words: sample(data.words) as string[],
      startingPlayer: pickStarter(players, lastMatch?.startingPlayer),
    };
    setMatch(next);
    setLastMatch(next);
  };

  return (
    <>
      <Head>
        <title>Undercover</title>
        <meta
          name="description"
          content="A pass-the-phone party game. Find out who has a different word."
        />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
      </Head>
      <main>
        {match ? (
          <Game
            key={match.id}
            players={players}
            infiltrators={infiltrators}
            words={match.words}
            startingPlayer={match.startingPlayer}
            playAgain={startGame}
            endGame={() => setMatch(null)}
          />
        ) : (
          <Players
            players={players}
            setPlayers={setPlayers}
            infiltrators={infiltrators}
            setInfiltrators={setInfiltrators}
            startGame={startGame}
          />
        )}
      </main>
    </>
  );
}
