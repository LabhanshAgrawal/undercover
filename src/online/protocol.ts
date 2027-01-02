import { HostAction, PlayerAction, View } from "./room";

/** What phones can ask the server to do. */
export type RoomAction =
  | PlayerAction
  | HostAction
  | { type: "create"; name: string }
  | { type: "close" };

export type RoomReply =
  | { view: View }
  /** Left or closed a room, so there is nothing more to see. */
  | { view: null }
  | { problem: Problem; message: string };

export type Problem =
  /** No such room, or it has been closed. */
  | "missing"
  /** You aren't in this room. */
  | "removed"
  /** Something the player can fix, explained in the message. */
  | "invalid"
  | "server";

/** Sent with every request, so the secret id stays out of addresses. */
export const PLAYER_HEADER = "x-player";
