import clsx from "clsx";
import { ReactNode, useEffect, useRef } from "react";

type Props = {
  title: string;
  children?: ReactNode;
  footer: ReactNode;
  /** Puts the footer buttons on top of each other. */
  stacked?: boolean;
  /** Called on Escape. Leave out when the player has to make a choice. */
  onClose?: () => void;
};

export default function Modal({ title, children, footer, stacked, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="dialog-title"
      onKeyDown={(event) => {
        // Browsers let a second Escape skip the cancel event, so catch the key.
        if (event.key !== "Escape") return;
        event.preventDefault();
        onClose?.();
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
    >
      <div className="dialog-body" aria-live="polite">
        <h2 id="dialog-title" className="dialog-title">
          {title}
        </h2>
        {children}
      </div>
      <div className={clsx("dialog-footer", stacked && "dialog-footer--stacked")}>
        {footer}
      </div>
    </dialog>
  );
}
