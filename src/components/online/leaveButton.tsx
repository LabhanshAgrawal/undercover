import { useState } from "react";
import Modal from "../modal";

type Props = {
  isHost: boolean;
  inGame: boolean;
  onLeave: () => void;
  /** Only for the host, during a game. */
  onRestart?: () => void;
  onLobby?: () => void;
};

export default function LeaveButton({
  isHost,
  inGame,
  onLeave,
  onRestart,
  onLobby,
}: Props) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const label = isHost ? (inGame ? "End game" : "Close game") : "Leave";

  return (
    <>
      <button
        type="button"
        className="btn btn--quiet"
        onClick={() => setOpen(true)}
      >
        {label}
      </button>
      {open && (
        <Modal
          title={isHost ? "End this game?" : "Leave this game?"}
          onClose={close}
          stacked
          footer={
            <>
              {onRestart && (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={onRestart}
                >
                  Restart with same players
                </button>
              )}
              {onLobby && (
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={onLobby}
                >
                  Change players
                </button>
              )}
              <button
                type="button"
                className={
                  onLobby
                    ? "btn btn--secondary btn--danger"
                    : "btn btn--primary btn--danger"
                }
                onClick={onLeave}
              >
                {isHost ? "Close for everyone" : "Leave"}
              </button>
              <button type="button" className="btn btn--quiet" onClick={close}>
                {inGame ? "Keep playing" : "Stay"}
              </button>
            </>
          }
        >
          <p className="muted">
            {isHost
              ? "The game runs on your phone, so closing it ends it for everyone."
              : inGame
              ? "You'll be out of the current game."
              : "You can join again with the same code."}
          </p>
        </Modal>
      )}
    </>
  );
}
