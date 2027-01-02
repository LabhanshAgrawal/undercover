import { FormEvent, ReactNode, useState } from "react";
import { sendAction } from "@/online/client";
import { RoomAction } from "@/online/protocol";
import { cleanCode, CODE_LENGTH, View } from "@/online/room";
import { createPlayerId, loadName, saveName, Session } from "@/online/session";
import { useScrollToTop } from "@/utils/useScrollToTop";
import Intro from "../intro";

type Props = {
  /** From an invite link. */
  inviteCode: string;
  clearInvite: () => void;
  onStart: (session: Session, view: View) => void;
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Kept between tries, so a join that got through isn't seen as someone new.
  const [playerId] = useState(createPlayerId);
  const player = name.trim();

  const enter = async (action: RoomAction) => {
    if (busy || !player) return;
    setBusy(true);
    setError("");
    saveName(player);
    const reply = await sendAction({ code, playerId }, action);
    setBusy(false);
    if (!reply) setError("Couldn't connect. Check your internet.");
    else if ("problem" in reply) setError(reply.message);
    else if (reply.view)
      onStart({ code: reply.view.code, playerId }, reply.view);
  };

  const join = (event: FormEvent) => {
    event.preventDefault();
    if (code.length === CODE_LENGTH) enter({ type: "join", name: player });
  };

  const problem = error && (
    <p className="field-error" role="alert">
      {error}
    </p>
  );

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
          {problem}
          <button
            type="submit"
            className="btn btn--primary btn--lg"
            disabled={!player || busy}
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
        {problem}
      </section>
      <section className="card form" aria-labelledby="new-title">
        <h2 id="new-title" className="title">
          Start a new game
        </h2>
        <button
          type="button"
          className="btn btn--primary btn--lg"
          disabled={!player || busy}
          onClick={() => enter({ type: "create", name: player })}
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
            disabled={!player || busy || code.length !== CODE_LENGTH}
          >
            Join
          </button>
        </div>
      </form>
    </div>
  );
}
