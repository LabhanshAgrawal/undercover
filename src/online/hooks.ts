import { useCallback, useEffect, useRef, useState } from "react";
import { connect, Connection } from "./connection";
import {
  applyHostAction,
  applyPlayerAction,
  HOST_ID,
  HostAction,
  PlayerAction,
  Room,
  View,
  viewFor,
} from "./room";
import { saveSession, Session } from "./session";

/** Phones that were only put away for a moment are usually still connected. */
const AWAY_MS = 3000;
const CHECK_MS = 5000;
const RETRY_MS = 20000;
const GIVE_UP_HINT_MS = 20000;

/** What the host sends. */
type HostMessage =
  | { type: "view"; view: View }
  | { type: "refused"; reason: string }
  | { type: "closed" };

/** Calls back when the phone is picked up again after being locked. */
function useReturn(onReturn: () => void) {
  const callback = useRef(onReturn);
  callback.current = onReturn;
  useEffect(() => {
    let hiddenAt = 0;
    const onChange = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > AWAY_MS) callback.current();
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
}

/** Keeps the screen on, because a locked phone drops its connections. */
export function useWakeLock() {
  useEffect(() => {
    let active = true;
    let lock: { release: () => Promise<void> } | null = null;
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await (navigator as any).wakeLock?.request("screen");
        if (active) lock = next ?? null;
        else next?.release();
      } catch {} // not supported, or low battery
    };
    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", request);
      lock?.release().catch(() => {});
    };
  }, []);
}

export function useHost(initial: Room) {
  const [room, setRoom] = useState(initial);
  const [online, setOnline] = useState<Set<string>>(() => new Set());
  const [unavailable, setUnavailable] = useState(false);
  const roomRef = useRef(initial);
  const onlineRef = useRef(online);
  const connection = useRef<Connection | null>(null);

  const sendView = useCallback((id: string, to = id) => {
    const view = viewFor(roomRef.current, id, onlineRef.current);
    connection.current?.send({ type: "view", view }, to);
  }, []);

  const update = useCallback(
    (next: Room) => {
      if (next === roomRef.current) return;
      roomRef.current = next;
      setRoom(next);
      // Saved before anyone is told, so a reload can't undo what they saw.
      saveSession({ kind: "host", room: next });
      onlineRef.current.forEach((id) => sendView(id));
    },
    [sendView]
  );

  useEffect(() => {
    saveSession({ kind: "host", room: roomRef.current });
    const current = connect(initial.code, {
      onConnect: sendView,
      onChange: (ids) => {
        onlineRef.current = ids;
        setOnline(ids);
        ids.forEach((id) => sendView(id));
      },
      onMessage: (message, id) => {
        try {
          update(
            applyPlayerAction(roomRef.current, id, message as PlayerAction)
          );
        } catch (error) {
          const reason = error instanceof Error ? error.message : "";
          current.send({ type: "refused", reason }, id);
        }
      },
      onBlocked: () => {},
      onUnavailable: () => setUnavailable(true),
    });
    connection.current = current;
    return () => current.close();
  }, [initial.code, sendView, update]);

  useReturn(async () => {
    const ids = Array.from(onlineRef.current);
    const answers = await Promise.all(
      ids.map((id) => connection.current?.isReachable(id))
    );
    if (!answers.some(Boolean)) connection.current?.restart();
  });

  const act = useCallback(
    (action: PlayerAction) =>
      update(applyPlayerAction(roomRef.current, HOST_ID, action)),
    [update]
  );
  const host = useCallback(
    (action: HostAction) => update(applyHostAction(roomRef.current, action)),
    [update]
  );
  const closeRoom = useCallback(() => {
    onlineRef.current.forEach((id) =>
      connection.current?.send({ type: "closed" }, id)
    );
  }, []);

  return {
    view: viewFor(room, HOST_ID, online),
    act,
    host,
    closeRoom,
    unavailable,
  };
}

type GuestSession = Extract<Session, { kind: "guest" }>;

export type GuestStatus =
  | "connecting"
  | "connected"
  | "refused"
  | "removed"
  | "closed"
  | "unavailable";

export function useGuest(initial: GuestSession) {
  const session = useRef(initial);
  const [view, setView] = useState<View | null>(null);
  const [status, setStatus] = useState<GuestStatus>("connecting");
  const [reason, setReason] = useState("");
  const [slow, setSlow] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const connection = useRef<Connection | null>(null);
  const statusRef = useRef<GuestStatus>(status);

  const changeStatus = useCallback((next: GuestStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  useEffect(() => {
    saveSession(session.current);
    const isHost = (id: string) => id === session.current.hostId;
    const ended = () =>
      ["refused", "removed", "closed", "unavailable"].includes(
        statusRef.current
      );

    const current = connect(initial.code, {
      onConnect: () => {},
      onChange: (ids) => {
        const { hostId } = session.current;
        if (statusRef.current === "connected" && hostId && !ids.has(hostId))
          changeStatus("connecting");
      },
      onMessage: (raw, id) => {
        const message = raw as HostMessage;
        if (ended()) return;
        if (!session.current.hostId) {
          // Only the host sends these.
          session.current = { ...session.current, hostId: id };
          saveSession(session.current);
        }
        if (!isHost(id)) return;

        if (message.type === "closed") {
          saveSession(null);
          changeStatus("closed");
        } else if (message.type === "refused") {
          saveSession(null);
          setReason(message.reason);
          changeStatus("refused");
        } else if (message.type === "view") {
          if (message.view.you) {
            if (!session.current.joined) {
              session.current = { ...session.current, joined: true };
              saveSession(session.current);
            }
            setView(message.view);
            setBlocked(false);
            changeStatus("connected");
          } else if (session.current.joined) {
            saveSession(null);
            changeStatus("removed");
          } else {
            const { name } = session.current;
            current.send({ type: "join", name }, id);
          }
        }
      },
      onBlocked: () => setBlocked(true),
      onUnavailable: () => changeStatus("unavailable"),
    });
    connection.current = current;

    // Notices a lost connection, then keeps trying to get back in.
    let checking = false;
    let lastTry = Date.now();
    const timer = setInterval(async () => {
      if (checking || ended() || document.visibilityState === "hidden") return;
      const { hostId } = session.current;
      if (statusRef.current === "connected" && hostId) {
        checking = true;
        const reachable = await current.isReachable(hostId);
        checking = false;
        if (reachable || ended()) return;
        changeStatus("connecting");
        lastTry = 0;
      }
      if (Date.now() - lastTry > RETRY_MS) {
        lastTry = Date.now();
        current.restart();
      }
    }, CHECK_MS);

    return () => {
      clearInterval(timer);
      current.close();
    };
  }, [changeStatus, initial.code]);

  useReturn(async () => {
    const { hostId } = session.current;
    if (hostId && (await connection.current?.isReachable(hostId))) return;
    if (statusRef.current === "connected") changeStatus("connecting");
    if (statusRef.current === "connecting") connection.current?.restart();
  });

  useEffect(() => {
    setSlow(false);
    if (status !== "connecting") return;
    const timer = setTimeout(() => setSlow(true), GIVE_UP_HINT_MS);
    return () => clearTimeout(timer);
  }, [status]);

  const act = useCallback((action: PlayerAction) => {
    const { hostId } = session.current;
    if (hostId) connection.current?.send(action, hostId);
  }, []);

  return { view, status, reason, slow, blocked, act };
}
