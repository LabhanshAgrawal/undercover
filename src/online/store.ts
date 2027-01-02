/** Keeps rooms in Upstash Redis. Runs only on the server. */
import { Away, createRoom, Room } from "./room";

/** Rooms are forgotten this long after the last move. */
const ROOM_SECONDS = 12 * 60 * 60;
const MAX_TRIES = 10;

const keyOf = (code: string) => `undercover:room:${code}`;
const now = () => Math.floor(Date.now() / 1000);

async function redis<T>(...command: (string | number)[]): Promise<T> {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error("Redis isn't connected");
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(command),
  });
  const reply = await response.json();
  if (!response.ok || reply.error)
    throw new Error(`Redis ${command[0]} failed: ${reply.error}`);
  return reply.result;
}

// Saves only if nobody else has saved since the room was read. A version of 0
// means the room must not exist yet.
const SAVE = `
if (redis.call('HGET', KEYS[1], 'version') or '0') ~= ARGV[1] then return 0 end
redis.call('HSET', KEYS[1], 'room', ARGV[2], 'version', ARGV[1] + 1,
  'seen:' .. ARGV[3], ARGV[4])
redis.call('EXPIRE', KEYS[1], ARGV[5])
return 1`;

// Never brings back a room that has been closed.
const CHECK_IN = `
if redis.call('EXISTS', KEYS[1]) == 1 then
  redis.call('HSET', KEYS[1], 'seen:' .. ARGV[1], ARGV[2])
end
return 1`;

export type StoredRoom = { room: Room; version: number; away: Away };

export async function readRoom(code: string): Promise<StoredRoom | null> {
  const flat = await redis<string[]>("HGETALL", keyOf(code));
  const fields: Record<string, string> = {};
  for (let i = 0; i < flat.length; i += 2) fields[flat[i]] = flat[i + 1];
  if (!fields.room) return null;

  const away: Away = {};
  Object.entries(fields).forEach(([name, value]) => {
    if (name.startsWith("seen:")) away[name.slice(5)] = now() - Number(value);
  });
  return {
    room: JSON.parse(fields.room),
    version: Number(fields.version),
    away,
  };
}

const save = async (room: Room, version: number, id: string) =>
  (await redis<number>(
    "EVAL",
    SAVE,
    1,
    keyOf(room.code),
    version,
    JSON.stringify(room),
    id,
    now(),
    ROOM_SECONDS
  )) === 1;

export const checkIn = (code: string, id: string) =>
  redis("EVAL", CHECK_IN, 1, keyOf(code), id, now());

export const deleteRoom = (code: string) => redis("DEL", keyOf(code));

export async function addRoom(id: string, name: string): Promise<StoredRoom> {
  for (let i = 0; i < MAX_TRIES; i++) {
    const room = createRoom(id, name);
    if (await save(room, 0, id)) return { room, version: 1, away: { [id]: 0 } };
  }
  throw new Error("No free game code");
}

/** Applies a change, starting over if someone else's change got in first. */
export async function changeRoom(
  code: string,
  id: string,
  change: (stored: StoredRoom) => Room
): Promise<StoredRoom | null> {
  for (let i = 0; i < MAX_TRIES; i++) {
    const stored = await readRoom(code);
    if (!stored) return null;
    const room = change(stored);
    const away = { ...stored.away, [id]: 0 };
    if (room === stored.room) return { ...stored, away };
    if (await save(room, stored.version, id))
      return { room, version: stored.version + 1, away };
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 60 * i));
  }
  throw new Error("Too many changes at once");
}
