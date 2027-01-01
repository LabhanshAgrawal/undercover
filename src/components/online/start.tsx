import { FormEvent, ReactNode, useState } from "react";
import { cleanCode, CODE_LENGTH, createRoom } from "@/online/room";
import { loadName, saveName, Session } from "@/online/session";
import { useScrollToTop } from "@/utils/useScrollToTop";
import Intro from "../intro";

type Props = {
  /** From an invite link. */
  inviteCode: string;
  clearInvite: () => void;
  onStart: (session: Session) => void;
  modePicker: ReactNode;
};

export default function OnlineStart({
  inviteCode,
  clearInvite,
  onStart,
  modePicker,
}: Props) {
  useScrollToTop();
  const [name, setName] = useState(loadName);
  const [code, setCode] = useState(inviteCode);
  const player = name.trim();

  const join = (event: FormEvent) => {
    event.preventDefault();
    if (!player || code.length !== CODE_LENGTH) return;
    saveName(player);
    onStart({ kind: "guest", code, name: player, joined: false });
  };

  const create = () => {
    if (!player) return;
    saveName(player);
    onStart({ kind: "host", room: createRoom(player) });
  };

  const nameField = (
    <div>
      <label className="field-label" htmlFor="your-name">
        Your name
      </label>
      <input
        id="your-name"
        type="text"
        className="input"
        autoComplete="off"
        autoCapitalize="words"
        maxLength={20}
        spellCheck={false}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
    </div>
  );

  if (inviteCode) {
    return (
      <div className="screen">
        <Intro />
        <form className="card form" onSubmit={join}>
          <h2 className="title">Join game {inviteCode}</h2>
          {nameField}
          <button
            type="submit"
            className="btn btn--primary btn--lg"
            disabled={!player}
          >
            Join game
          </button>
          <button
            type="button"
            className="btn btn--quiet"
            onClick={clearInvite}
          >
            Not now
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="screen">
      <Intro />
      {modePicker}
      <section className="card form" aria-label="Your name">
        {nameField}
        <p className="muted">
          Everyone plays on their own phone. You need to be online.
        </p>
      </section>
      <section className="card form" aria-labelledby="new-title">
        <h2 id="new-title" className="title">
          Start a new game
        </h2>
        <button
          type="button"
          className="btn btn--primary btn--lg"
          disabled={!player}
          onClick={create}
        >
          Create game
        </button>
      </section>
      <form className="card form" onSubmit={join}>
        <h2 className="title">Join a friend&apos;s game</h2>
        <div className="join-row">
          <input
            type="text"
            className="input input--code"
            aria-label="Game code"
            placeholder="Code"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={code}
            onChange={(event) => setCode(cleanCode(event.target.value))}
          />
          <button
            type="submit"
            className="btn btn--secondary"
            disabled={!player || code.length !== CODE_LENGTH}
          >
            Join
          </button>
        </div>
      </form>
    </div>
  );
}
