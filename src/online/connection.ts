/**
 * Connects phones directly to each other. Trystero introduces them through
 * public relays, which only ever see encrypted connection details.
 */
type PeerRoom = ReturnType<typeof import("trystero").joinRoom>;

const APP_ID = "undercovergame.vercel.app";

// Everyone has to use the same relays to find each other. Only one needs to
// be working.
const RELAYS = [
  "wss://relay.primal.net",
  "wss://relay.snort.social",
  "wss://nostr.azzamo.net",
  "wss://nostr.hifish.org",
  "wss://relay.mostro.network",
  "wss://nostr-01.yakihonne.com",
  "wss://nostr.sathoarder.com",
  "wss://relay.guggero.org",
];

type Handlers = {
  onMessage: (message: unknown, userId: string) => void;
  /** `to` reaches just the phone that connected. */
  onConnect: (userId: string, to: string) => void;
  onChange: (userIds: Set<string>) => void;
  /** The phones found each other, but the networks wouldn't let them talk. */
  onBlocked: () => void;
  /** The code for playing online couldn't be loaded. */
  onUnavailable: () => void;
};

export type Connection = {
  send: (message: unknown, to: string) => void;
  /** Whether that phone answers right now. */
  isReachable: (userId: string) => Promise<boolean>;
  restart: () => void;
  close: () => void;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Needed by Trystero, and missing before iOS 17.4 and Chrome 119. */
function addWithResolvers() {
  const target = Promise as unknown as { withResolvers?: unknown };
  target.withResolvers ??= function withResolvers() {
    let resolve, reject;
    const promise = new Promise((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };
}

// A room has to be left before it can be joined again, so take turns.
let queue: Promise<unknown> = Promise.resolve();
const enqueue = (task: () => Promise<void>) => {
  queue = queue.then(task, task);
};

export function connect(code: string, handlers: Handlers): Connection {
  let room: PeerRoom | null = null;
  let post: ((message: string, to: string) => void) | null = null;
  let closed = false;
  let muted = false;

  const open = async () => {
    if (closed || room) return;
    addWithResolvers();
    let trystero: typeof import("trystero");
    try {
      trystero = await import("trystero");
    } catch {
      if (!muted) handlers.onUnavailable();
      return;
    }
    if (closed) return;

    const joined = trystero.joinRoom(
      {
        appId: APP_ID,
        relayConfig: { urls: RELAYS, warnOnRelayFailure: false },
      },
      code
    );
    room = joined;

    const isCurrent = () => room === joined && !muted;
    const changed = () => {
      if (isCurrent())
        handlers.onChange(new Set(Object.keys(joined.getUsers())));
    };
    const channel = joined.makeAction<string>("msg");
    post = (message, to) => {
      channel.send(message, { target: to }).catch(() => {});
    };
    channel.onMessage((message, { userId }) => {
      if (!isCurrent()) return;
      try {
        handlers.onMessage(JSON.parse(message), userId);
      } catch {}
    });
    joined.onPeerJoin(({ peerId, userId }) => {
      if (!isCurrent()) return;
      changed();
      handlers.onConnect(userId, peerId);
    });
    joined.onPeerLeave(changed);
    joined.onError(({ code: problem }) => {
      if (isCurrent() && problem === "peer-connect-failed")
        handlers.onBlocked();
    });
  };

  const leave = async () => {
    const leaving = room;
    room = null;
    post = null;
    if (!leaving) return;
    await Promise.race([leaving.leave().catch(() => {}), wait(2000)]);
  };

  enqueue(open);

  return {
    send: (message, to) => post?.(JSON.stringify(message), to),
    isReachable: async (userId) => {
      if (!room?.getUsers()[userId]) return false;
      const answered = room.ping(userId).then(
        () => true,
        () => false
      );
      return Promise.race([answered, wait(3000).then(() => false)]);
    },
    restart: () => {
      enqueue(leave);
      enqueue(open);
    },
    close: () => {
      muted = true;
      // Lets a goodbye message go out first.
      enqueue(async () => {
        await wait(150);
        closed = true;
        await leave();
      });
    },
  };
}
