import {
  KeyboardEvent,
  PointerEvent,
  ReactNode,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import clsx from "clsx";
import { CloseIcon, GripIcon } from "./icons";

type Props = {
  players: string[];
  setPlayers: (players: string[]) => void;
  removePlayer: (player: string) => void;
  /** Shown beside the name. */
  note?: (player: string) => ReactNode;
  canRemove?: (player: string) => boolean;
};

type Drag = {
  pointerId: number;
  from: number;
  to: number;
  startY: number;
  offset: number;
  /** Row positions when the drag began, before anything moved. */
  rows: { middle: number; height: number }[];
};

/** How close to the top or bottom of the screen a drag starts scrolling. */
const SCROLL_EDGE = 100;
const SCROLL_STEP = 12;

function move(players: string[], from: number, to: number) {
  const next = [...players];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export default function PlayerList({
  players,
  setPlayers,
  removePlayer,
  note,
  canRemove = () => true,
}: Props) {
  const listRef = useRef<HTMLOListElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);

  const startDrag = (event: PointerEvent<HTMLElement>, from: number) => {
    if (drag || event.button !== 0 || !listRef.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const rows = Array.from(listRef.current.children, (row) => {
      const { top, height } = row.getBoundingClientRect();
      return { middle: top + height / 2, height };
    });
    setDrag({
      pointerId: event.pointerId,
      from,
      to: from,
      startY: event.clientY + window.scrollY,
      offset: 0,
      rows,
    });
  };

  const moveDrag = (event: PointerEvent) => {
    if (drag?.pointerId !== event.pointerId) return;
    if (event.clientY < SCROLL_EDGE) window.scrollBy(0, -SCROLL_STEP);
    else if (event.clientY > window.innerHeight - SCROLL_EDGE)
      window.scrollBy(0, SCROLL_STEP);

    const { from, rows, startY } = drag;
    const offset = event.clientY + window.scrollY - startY;
    const middle = rows[from].middle + offset;
    // The new position is the number of other rows it now sits below.
    const to = rows.filter(
      (row, i) =>
        i !== from &&
        // Rows make way once the dragged one is halfway over them.
        (i < from
          ? row.middle + row.height / 2 < middle
          : row.middle - row.height / 2 < middle)
    ).length;
    setDrag({ ...drag, offset, to });
  };

  const endDrag = (event: PointerEvent) => {
    if (drag?.pointerId !== event.pointerId) return;
    if (drag.to !== drag.from) setPlayers(move(players, drag.from, drag.to));
    setDrag(null);
  };

  const moveWithKeys = (event: KeyboardEvent<HTMLElement>, from: number) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const to = from + step;
    if (drag || to < 0 || to >= players.length) return;
    // Moving the row can drop focus, so put it back for the next key press.
    const handle = event.currentTarget;
    flushSync(() => setPlayers(move(players, from, to)));
    handle.focus();
  };

  const rowOffset = (i: number) => {
    if (!drag) return 0;
    const { from, to, offset, rows } = drag;
    if (i === from) return offset;
    if (i > from && i <= to) return -rows[from].height;
    if (i < from && i >= to) return rows[from].height;
    return 0;
  };

  return (
    <ol ref={listRef} className={clsx("rows", drag && "rows--sorting")}>
      {players.map((player, i) => (
        <li
          key={player}
          className={clsx("row", drag?.from === i && "row--dragging")}
          style={
            drag ? { transform: `translateY(${rowOffset(i)}px)` } : undefined
          }
        >
          {players.length > 1 && (
            <button
              type="button"
              className="grip"
              aria-label={`Move ${player}, seat ${i + 1} of ${
                players.length
              }. Use the up and down arrow keys.`}
              onPointerDown={(event) => startDrag(event, i)}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={() => setDrag(null)}
              onKeyDown={(event) => moveWithKeys(event, i)}
            >
              <GripIcon />
            </button>
          )}
          <span className="seat">{i + 1}</span>
          <span className="row-name">{player}</span>
          {note?.(player)}
          {canRemove(player) && (
            <button
              type="button"
              className="btn btn--quiet btn--icon-only"
              aria-label={`Remove ${player}`}
              onClick={() => removePlayer(player)}
            >
              <CloseIcon />
            </button>
          )}
        </li>
      ))}
    </ol>
  );
}
