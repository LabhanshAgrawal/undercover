import type { NextApiRequest, NextApiResponse } from "next";
import { PLAYER_HEADER, RoomAction, RoomReply } from "@/online/protocol";
import {
  applyHostAction,
  applyPlayerAction,
  canTakeOver,
  cleanCode,
  HostAction,
  PlayerAction,
  PlayerError,
  viewFor,
} from "@/online/room";
import {
  addRoom,
  changeRoom,
  checkIn,
  deleteRoom,
  readRoom,
  StoredRoom,
} from "@/online/store";

export const config = { api: { bodyParser: { sizeLimit: "8kb" } } };

const PLAYER_ACTIONS = ["join", "leave", "ready", "vote", "guess"];

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<RoomReply>
) {
  res.setHeader("Cache-Control", "no-store");

  const id = req.headers[PLAYER_HEADER];
  if (typeof id !== "string" || !/^[a-z0-9-]{20,64}$/.test(id))
    return res
      .status(400)
      .json({ problem: "invalid", message: "Reload the page and try again." });

  const missing = () =>
    res.status(404).json({
      problem: "missing",
      message: "There's no game with that code.",
    });
  const show = (stored: StoredRoom | null) => {
    if (!stored) return missing();
    const view = viewFor(stored.room, stored.version, id, stored.away);
    return view
      ? res.status(200).json({ view })
      : res.status(403).json({
          problem: "removed",
          message: "You aren't in this game.",
        });
  };

  try {
    if (req.method === "GET") {
      const code = cleanCode(String(req.query.code));
      const stored = await readRoom(code);
      if (req.query.here && stored?.room.members.some((m) => m.id === id)) {
        await checkIn(code, id);
        stored.away[id] = 0;
      }
      return show(stored);
    }

    if (req.method !== "POST") return res.status(405).end();

    const code = cleanCode(String(req.body?.code));
    const action = (req.body?.action ?? {}) as RoomAction;
    switch (action.type) {
      case "create":
        if (!String(action.name ?? "").trim())
          throw new PlayerError("Enter your name first.");
        return show(await addRoom(id, action.name));

      case "close": {
        const stored = await readRoom(code);
        if (stored?.room.hostId === id) await deleteRoom(code);
        return res.status(200).json({ view: null });
      }

      case "leave":
        await changeRoom(code, id, ({ room }) =>
          applyPlayerAction(room, id, action)
        );
        return res.status(200).json({ view: null });

      case "take-over":
        return show(
          await changeRoom(code, id, ({ room, away }) =>
            canTakeOver(room, away) && room.members.some((m) => m.id === id)
              ? { ...room, hostId: id }
              : room
          )
        );

      default:
        return show(
          await changeRoom(code, id, ({ room }) => {
            if (PLAYER_ACTIONS.includes(action.type))
              return applyPlayerAction(room, id, action as PlayerAction);
            return room.hostId === id
              ? applyHostAction(room, action as HostAction)
              : room;
          })
        );
    }
  } catch (error) {
    if (error instanceof PlayerError)
      return res
        .status(409)
        .json({ problem: "invalid", message: error.message });
    console.error(error);
    return res.status(500).json({
      problem: "server",
      message: "Something went wrong. Try again in a moment.",
    });
  }
}
