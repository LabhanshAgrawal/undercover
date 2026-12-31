import Head from "next/head";
import { useEffect, useState } from "react";
import { useCookies } from "react-cookie";
import Players from "@/components/players";
import Game from "@/components/game";
import {
  createGame,
  GameState,
  Infiltrators,
  loadGame,
  saveGame,
} from "@/utils/gameState";

const COOKIE_OPTIONS = { path: "/", maxAge: 60 * 60 * 24 * 365 };

export default function Home() {
  const [loaded, setLoaded] = useState(false);
  const [game, setGame] = useState<GameState | null>(null);
  const [previousStarter, setPreviousStarter] = useState<string>();
  const [players, setPlayers] = useState<string[]>([]);
  const [infiltrators, setInfiltrators] = useState<Infiltrators>({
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
    const saved = loadGame();
    setGame(saved.game);
    setPreviousStarter(saved.previousStarter);
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!loaded) return;
    setCookie("players", players, COOKIE_OPTIONS);
    setCookie("infiltrators", infiltrators, COOKIE_OPTIONS);
  }, [infiltrators, loaded, players, setCookie]);

  useEffect(() => {
    if (loaded) saveGame({ game, previousStarter });
  }, [game, loaded, previousStarter]);

  const startGame = () => {
    const next = createGame(players, infiltrators, previousStarter);
    setGame(next);
    setPreviousStarter(next.startingPlayer);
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
      <main className={loaded ? undefined : "is-loading"}>
        {game ? (
          <Game
            key={game.id}
            game={game}
            setGame={setGame}
            playAgain={startGame}
            changePlayers={() => setGame(null)}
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
