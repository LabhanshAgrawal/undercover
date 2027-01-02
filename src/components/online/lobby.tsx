import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { HostAction, MIN_PLAYERS, View } from "@/online/room";
import { inviteLink } from "@/online/session";
import { useScrollToTop } from "@/utils/useScrollToTop";
import InfiltratorPicker from "../infiltratorPicker";
import PlayerList from "../playerList";
import LeaveButton from "./leaveButton";

function Invite({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const link = inviteLink(code);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: "Undercover", url: link });
      } else {
        await navigator.clipboard.writeText(link);
        setCopied(true);
      }
    } catch {} // closed the share menu, or copying isn't allowed
  };

  return (
    <section className="card invite" aria-labelledby="invite-title">
      <h2 id="invite-title" className="muted">
        Scan to join, or enter the code
      </h2>
      <QRCodeSVG
        className="qr"
        value={link}
        size={168}
        bgColor="transparent"
        fgColor="#1c2b26"
        role="img"
        aria-label="QR code to join the game"
      />
      <p className="game-code">{code}</p>
      <button type="button" className="btn btn--secondary" onClick={share}>
        {copied ? "Link copied" : "Share link"}
      </button>
    </section>
  );
}

type Props = {
  view: View;
  /** Only on the host's phone. */
  host?: (action: HostAction) => void;
  onLeave: () => void;
};

export default function Lobby({ view, host, onLeave }: Props) {
  useScrollToTop();
  const { members } = view;
  const names = members.map((member) => member.name);
  const missing = MIN_PLAYERS - members.length;
  const find = (name: string) => members.find((m) => m.name === name);

  const note = (name: string) => {
    const member = find(name);
    if (!member?.online) return <span className="muted">Away</span>;
    if (name === view.you) return <span className="muted">You</span>;
    if (member.isHost) return <span className="muted">Host</span>;
    return null;
  };

  return (
    <div className="screen">
      <header className="section-head">
        <h1 className="title">Waiting for players</h1>
        <LeaveButton isHost={!!host} inGame={false} onLeave={onLeave} />
      </header>

      <Invite code={view.code} />

      <section className="card" aria-labelledby="players-title">
        <div className="section-head">
          <h2 id="players-title" className="title">
            Players
          </h2>
          <span className="muted">{members.length}</span>
        </div>
        {host ? (
          <>
            {members.length > 1 && (
              <p className="muted">Drag to match where everyone is sitting.</p>
            )}
            <PlayerList
              players={names}
              setPlayers={(next) => host({ type: "reorder", names: next })}
              removePlayer={(name) => host({ type: "remove", name })}
              note={note}
              canRemove={(name) => !find(name)?.isHost}
            />
          </>
        ) : (
          <ol className="rows">
            {names.map((name, i) => (
              <li key={name} className="row">
                <span className="seat">{i + 1}</span>
                <span className="row-name">{name}</span>
                {note(name)}
              </li>
            ))}
          </ol>
        )}
      </section>

      {host && (
        <InfiltratorPicker
          playerCount={members.length}
          infiltrators={view.infiltrators}
          setInfiltrators={(infiltrators) =>
            host({ type: "infiltrators", infiltrators })
          }
        />
      )}

      <div className="actions">
        {host ? (
          <button
            type="button"
            className="btn btn--primary btn--lg"
            disabled={missing > 0}
            onClick={() => host({ type: "start", after: null })}
          >
            {missing > 0
              ? `Waiting for ${missing} more ${
                  missing === 1 ? "player" : "players"
                }`
              : "Start game"}
          </button>
        ) : (
          <p className="waiting">Waiting for the host to start</p>
        )}
      </div>
    </div>
  );
}
