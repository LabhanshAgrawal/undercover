import { PLAYER_HEADER, RoomAction, RoomReply } from "./protocol";
import { Session } from "./session";

const TIMEOUT_MS = 8000;

/** Null when the server couldn't be reached. */
async function request(
  path: string,
  playerId: string,
  options: RequestInit = {}
): Promise<RoomReply | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`/api/room${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        [PLAYER_HEADER]: playerId,
      },
      signal: controller.signal,
    });
    return await response.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** `here` also lets the others know this phone is still in the game. */
export const fetchRoom = ({ code, playerId }: Session, here: boolean) =>
  request(`?code=${code}${here ? "&here=1" : ""}`, playerId);

export const sendAction = (
  { code, playerId }: Session,
  action: RoomAction,
  options?: RequestInit
) =>
  request("", playerId, {
    ...options,
    method: "POST",
    body: JSON.stringify({ code, action }),
  });
