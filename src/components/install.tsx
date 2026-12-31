import { useEffect, useState } from "react";
import {
  canSuggestInstall,
  promptInstall,
  snoozeInstall,
  useInstallMethod,
} from "@/utils/install";
import Modal from "./modal";

const SUGGEST_DELAY_MS = 1500;

function InstallDialog({
  method,
  onClose,
}: {
  method: "prompt" | "ios";
  onClose: () => void;
}) {
  return (
    <Modal
      title="Install Undercover"
      onClose={onClose}
      footer={
        method === "ios" ? (
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Got it
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={onClose}
            >
              Not now
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                promptInstall();
                onClose();
              }}
            >
              Install
            </button>
          </>
        )
      }
    >
      <p className="muted">
        Open it from your home screen, full screen, even without internet.
      </p>
      {method === "ios" && (
        <ol className="steps">
          <li>
            Tap <strong>Share</strong> in your browser. It may be under the
            menu button.
          </li>
          <li>
            Choose <strong>Add to Home Screen</strong>.
          </li>
          <li>
            Tap <strong>Add</strong>.
          </li>
        </ol>
      )}
    </Modal>
  );
}

/** Always available on the setup screen while the game isn't installed. */
export function InstallButton() {
  const method = useInstallMethod();
  const [open, setOpen] = useState(false);

  if (method === "none") return null;
  return (
    <>
      <button
        type="button"
        className="btn btn--secondary"
        onClick={() => (method === "ios" ? setOpen(true) : promptInstall())}
      >
        Install app
      </button>
      {open && method === "ios" && (
        <InstallDialog method="ios" onClose={() => setOpen(false)} />
      )}
    </>
  );
}

/** Offers to install once a game has finished, at most once a month. */
export function InstallSuggestion() {
  const method = useInstallMethod();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (method === "none" || !canSuggestInstall()) return;
    const timer = setTimeout(() => {
      snoozeInstall();
      setOpen(true);
    }, SUGGEST_DELAY_MS);
    return () => clearTimeout(timer);
  }, [method]);

  if (!open || method === "none") return null;
  return <InstallDialog method={method} onClose={() => setOpen(false)} />;
}
