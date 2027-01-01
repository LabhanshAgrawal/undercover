import { ReactNode } from "react";
import { useGuest, useHost, useWakeLock } from "@/online/hooks";
import { Room, View } from "@/online/room";
import { saveSession, Session } from "@/online/session";
import { SpyIcon } from "../icons";
import OnlineGame from "./game";
import Lobby from "./lobby";

const UNAVAILABLE =
  "Couldn't load online play. Check your connection and reload the page.";

function Host({ room, onExit }: { room: Room; onExit: () => void }) {
  useWakeLock();
  const { view, act, host, closeRoom, unavailable } = useHost(room);
  const leave = () => {
    closeRoom();
    saveSession(null);
    onExit();
  };

  return (
    <>
      {unavailable && (
        <p className="banner" role="alert">
          {UNAVAILABLE}
        </p>
      )}
      {view.game ? (
        <OnlineGame
          key={view.game.ballot.split("-")[0]}
          view={view}
          game={view.game}
          act={act}
          host={host}
          onLeave={leave}
        />
      ) : (
        <Lobby view={view} host={host} onLeave={leave} />
      )}
    </>
  );
}

type GuestSession = Extract<Session, { kind: "guest" }>;

function Message({
  title,
  children,
  button,
  onClick,
}: {
  title: string;
  children: ReactNode;
  button: string;
  onClick: () => void;
}) {
  return (
    <div className="screen">
      <div className="hero hero--middle" role="status">
        <span className="hero-mark">
          <SpyIcon />
        </span>
        <h1 className="headline">{title}</h1>
        <p className="muted">{children}</p>
        <button type="button" className="btn btn--secondary" onClick={onClick}>
          {button}
        </button>
      </div>
    </div>
  );
}

function Guest({
  session,
  onExit,
  onRejoin,
}: {
  session: GuestSession;
  onExit: () => void;
  onRejoin: () => void;
}) {
  useWakeLock();
  const { view, status, reason, slow, blocked, act } = useGuest(session);
  const leave = () => {
    act({ type: "leave" });
    saveSession(null);
    onExit();
  };

  const problem = blocked
    ? "Your network is blocking the connection. Join the same Wi-Fi as the host, or turn off any VPN."
    : slow
    ? "This is taking a while. Check that the host has the game open. Joining the same Wi-Fi can help."
    : null;

  switch (status) {
    case "closed":
      return (
        <Message title="Game closed" button="Back to start" onClick={onExit}>
          The host ended this game.
        </Message>
      );
    case "removed":
      return (
        <Message title="You're out" button="Join again" onClick={onRejoin}>
          The host removed you from the game.
        </Message>
      );
    case "refused":
      return (
        <Message title="Couldn't join" button="Go back" onClick={onRejoin}>
          {reason}
        </Message>
      );
    case "unavailable":
      return (
        <Message title="Couldn't connect" button="Go back" onClick={onRejoin}>
          {UNAVAILABLE}
        </Message>
      );
  }

  if (!view) {
    return (
      <Message
        title={`Joining ${session.code}`}
        button="Cancel"
        onClick={() => {
          saveSession(null);
          onExit();
        }}
      >
        {problem ??
          "Looking for the host's phone. This can take a few seconds."}
      </Message>
    );
  }

  const connected = status === "connected";
  return (
    <GuestScreens
      view={view}
      act={act}
      leave={leave}
      banner={connected ? null : problem ?? "Connection lost. Reconnecting…"}
    />
  );
}

function GuestScreens({
  view,
  act,
  leave,
  banner,
}: {
  view: View;
  act: ReturnType<typeof useGuest>["act"];
  leave: () => void;
  banner: string | null;
}) {
  return (
    <>
      {banner && (
        <p className="banner" role="status">
          {banner}
        </p>
      )}
      {view.game ? (
        <OnlineGame
          key={view.game.ballot.split("-")[0]}
          view={view}
          game={view.game}
          act={act}
          onLeave={leave}
        />
      ) : (
        <Lobby view={view} onLeave={leave} />
      )}
    </>
  );
}

type Props = {
  session: Session;
  onExit: () => void;
  /** Back to the join screen, with the code filled in. */
  onRejoin: (code: string) => void;
};

export default function Online({ session, onExit, onRejoin }: Props) {
  return session.kind === "host" ? (
    <Host room={session.room} onExit={onExit} />
  ) : (
    <Guest
      session={session}
      onExit={onExit}
      onRejoin={() => onRejoin(session.code)}
    />
  );
}
