import { useCallback, useEffect, useRef, useState } from "react";
import { fetchRoom, sendAction } from "./client";
import { RoomAction, RoomReply } from "./protocol";
import { View } from "./room";
import { saveSession, Session } from "./session";

const POLL_MS = 2000;
/** How many polls between telling the others we're still here. */
const CHECK_IN_EVERY = 5;

export type RoomStatus = "open" | "closed" | "removed";

/** Keeps up with a room on the server, and sends this player's actions. */
export function useRoom(session: Session, initial: View | null) {
  const [view, setView] = useState(initial);
  const [status, setStatus] = useState<RoomStatus>("open");
  const [notice, setNotice] = useState("");
  const latest = useRef(initial?.version ?? 0);
  const sending = useRef(false);

  const receive = useCallback((reply: RoomReply) => {
    if ("problem" in reply) {
      if (reply.problem === "missing" || reply.problem === "removed") {
        saveSession(null); // nothing to come back to
        setStatus(reply.problem === "missing" ? "closed" : "removed");
      } else {
        setNotice(reply.message);
      }
      return;
    }
    setNotice("");
    // A slow reply can arrive after a newer one.
    if (!reply.view || reply.view.version < latest.current) return;
    latest.current = reply.view.version;
    setView(reply.view);
  }, []);

  useEffect(() => {
    if (status !== "open") return;
    let active = true;
    let polling = false;
    let polls = 0;
    let failures = 0;
    let timer: ReturnType<typeof setTimeout>;

    const poll = async () => {
      clearTimeout(timer);
      // Phones in a pocket stop asking, and catch up when they're back.
      if (polling || document.visibilityState === "hidden") return;
      polling = true;
      const reply = await fetchRoom(session, polls % CHECK_IN_EVERY === 0);
      polling = false;
      if (!active) return;
      if (reply) {
        failures = 0;
        polls += 1;
        receive(reply);
      } else {
        failures += 1;
        if (failures > 1) setNotice("Connection lost. Reconnecting…");
      }
      timer = setTimeout(poll, POLL_MS);
    };
    const onReturn = () => {
      polls = 0; // check in straight away
      poll();
    };

    poll();
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("online", onReturn);
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("online", onReturn);
    };
  }, [receive, session, status]);

  const act = useCallback(
    async (action: RoomAction) => {
      if (sending.current) return; // ignore double taps
      sending.current = true;
      const reply = await sendAction(session, action);
      sending.current = false;
      if (reply) receive(reply);
      else setNotice("That didn't go through. Try again.");
    },
    [receive, session]
  );

  return { view, status, notice, act };
}
