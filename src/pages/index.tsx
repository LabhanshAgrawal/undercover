import Head from "next/head";
import { useEffect, useState } from "react";
import { useCookies } from "react-cookie";
import Players from "@/components/players";
import Game from "@/components/game";
import ModePicker, { Mode } from "@/components/modePicker";
import Online from "@/components/online";
import OnlineStart from "@/components/online/start";
import { View } from "@/online/room";
import {
  loadSession,
  saveSession,
  Session,
  takeInviteCode,
} from "@/online/session";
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
  const [mode, setMode] = useState<Mode>("one-phone");
  const [session, setSession] = useState<Session | null>(null);
  const [firstView, setFirstView] = useState<View | null>(null);
  const [inviteCode, setInviteCode] = useState("");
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
    const code = takeInviteCode();
    const online = loadSession();
    if (online && (!code || code === online.code)) setSession(online);
    else setInviteCode(code);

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

  const modePicker = <ModePicker mode={mode} setMode={setMode} />;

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
        {session ? (
          <Online
            session={session}
            firstView={firstView}
            onExit={() => {
              saveSession(null);
              setSession(null);
              setMode("own-phones");
            }}
            onRejoin={(code) => {
              saveSession(null);
              setSession(null);
              setInviteCode(code);
            }}
          />
        ) : inviteCode || (mode === "own-phones" && !game) ? (
          <OnlineStart
            key={inviteCode}
            inviteCode={inviteCode}
            clearInvite={() => setInviteCode("")}
            onStart={(next, view) => {
              saveSession(next);
              setInviteCode("");
              setFirstView(view);
              setSession(next);
            }}
            modePicker={modePicker}
          />
        ) : game ? (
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
            modePicker={modePicker}
          />
        )}
      </main>
    </>
  );
}
