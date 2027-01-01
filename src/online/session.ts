import { cleanCode, Room } from "./room";

/** What this phone needs to get back into its online game. */
export type Session =
  | { kind: "host"; room: Room }
  | {
      kind: "guest";
      code: string;
      name: string;
      /** Set once the host has answered, so nobody can pose as them later. */
      hostId?: string;
      joined: boolean;
    };

const SESSION_KEY = "undercover-online-v1";
const NAME_KEY = "undercover-name";

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
}

export function loadSession(): Session | null {
  try {
    const session = JSON.parse(read(SESSION_KEY) ?? "null");
    if (session?.kind === "host" && session.room?.members?.length)
      return session;
    if (session?.kind === "guest" && session.code && session.name)
      return session;
  } catch {}
  return null;
}

export const saveSession = (session: Session | null) =>
  write(SESSION_KEY, session && JSON.stringify(session));

export const loadName = () => read(NAME_KEY) ?? "";
export const saveName = (name: string) => write(NAME_KEY, name);

export const inviteLink = (code: string) =>
  `${window.location.origin}/?join=${code}`;

/** Reads the code from an invite link, then tidies it out of the address. */
export function takeInviteCode() {
  const code = cleanCode(
    new URLSearchParams(window.location.search).get("join") ?? ""
  );
  if (window.location.search)
    window.history.replaceState(window.history.state, "", "/");
  return code;
}
