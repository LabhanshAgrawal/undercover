import { ReactNode } from "react";
import { sendAction } from "@/online/client";
import { View } from "@/online/room";
import { Session } from "@/online/session";
import { useRoom } from "@/online/useRoom";
import { SpyIcon } from "../icons";
import OnlineGame from "./game";
import Lobby from "./lobby";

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

type Props = {
  session: Session;
  /** Already known when the game has only just been joined. */
  firstView: View | null;
  onExit: () => void;
  /** Back to the join screen, with the code filled in. */
  onRejoin: (code: string) => void;
};

export default function Online({
  session,
  firstView,
  onExit,
  onRejoin,
}: Props) {
  const { view, status, notice, act } = useRoom(session, firstView);

  if (status === "closed") {
    return (
      <Message title="Game closed" button="Back to start" onClick={onExit}>
        This game has ended.
      </Message>
    );
  }
  if (status === "removed") {
    return (
      <Message
        title="You're out"
        button="Join again"
        onClick={() => onRejoin(session.code)}
      >
        The host removed you from the game.
      </Message>
    );
  }
  if (!view) {
    return (
      <Message title="Opening your game" button="Leave" onClick={onExit}>
        {notice || "One moment."}
      </Message>
    );
  }

  const leave = () => {
    const type = view.isHost ? "close" : "leave";
    // Still sent if the page is closed right after.
    sendAction(session, { type }, { keepalive: true });
    onExit();
  };
  const host = view.isHost ? act : undefined;

  return (
    <>
      {notice ? (
        <p className="banner" role="status">
          {notice}
        </p>
      ) : (
        view.hostAway &&
        !view.isHost && (
          <div className="banner" role="status">
            The host is away.{" "}
            <button
              type="button"
              className="banner-action"
              onClick={() => act({ type: "take-over" })}
            >
              Become the host
            </button>
          </div>
        )
      )}
      {view.game ? (
        <OnlineGame
          key={view.game.id}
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
