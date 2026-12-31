import { useState } from "react";
import Modal from "./modal";

export type EndGameActions = {
  restart: () => void;
  changePlayers: () => void;
};

export default function EndGameButton({
  restart,
  changePlayers,
}: EndGameActions) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        className="btn btn--quiet"
        onClick={() => setOpen(true)}
      >
        End game
      </button>
      {open && (
        <Modal
          title="End this game?"
          onClose={close}
          stacked
          footer={
            <>
              <button
                type="button"
                className="btn btn--primary"
                onClick={restart}
              >
                Restart with same players
              </button>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={changePlayers}
              >
                Change players
              </button>
              <button type="button" className="btn btn--quiet" onClick={close}>
                Keep playing
              </button>
            </>
          }
        >
          <p className="muted">
            This game will be lost. Restarting deals new words and roles.
          </p>
        </Modal>
      )}
    </>
  );
}
