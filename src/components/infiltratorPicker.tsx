import { Infiltrators } from "@/utils/gameState";
import { maxInfiltrators } from "@/utils/roles";
import { MinusIcon, PlusIcon } from "./icons";

const ROLES = [
  { key: "black", name: "Undercover", hint: "Gets a slightly different word" },
  { key: "white", name: "Mr. White", hint: "Gets no word and has to bluff" },
] as const;

type Props = {
  playerCount: number;
  infiltrators: Infiltrators;
  setInfiltrators: (infiltrators: Infiltrators) => void;
};

export default function InfiltratorPicker({
  playerCount,
  infiltrators,
  setInfiltrators,
}: Props) {
  const limit = maxInfiltrators(playerCount);
  const total = infiltrators.white + infiltrators.black;

  const otherRole = (role: keyof Infiltrators) =>
    role === "white" ? "black" : "white";

  // At the limit, adding one role takes the place of the other.
  const canAdd = (role: keyof Infiltrators) =>
    total < limit || infiltrators[otherRole(role)] > 0;

  const addInfiltrator = (role: keyof Infiltrators) => {
    const other = otherRole(role);
    const next = { ...infiltrators, [role]: infiltrators[role] + 1 };
    if (total >= limit) next[other] -= 1;
    setInfiltrators(next);
  };

  const removeInfiltrator = (role: keyof Infiltrators) =>
    setInfiltrators({ ...infiltrators, [role]: infiltrators[role] - 1 });

  return (
    <section className="card" aria-labelledby="infiltrators-title">
      <div className="section-head">
        <h2 id="infiltrators-title" className="title">
          Infiltrators
        </h2>
        <span className="muted">
          {total} of {limit} max
        </span>
      </div>
      <ul className="rows">
        {ROLES.map(({ key, name: role, hint }) => (
          <li key={key} className="row">
            <div className="row-name">
              {role}
              <p className="muted">{hint}</p>
            </div>
            <div className="counter">
              <button
                type="button"
                className="btn btn--secondary btn--icon-only"
                aria-label={`Fewer ${role}`}
                disabled={infiltrators[key] === 0 || total === 1}
                onClick={() => removeInfiltrator(key)}
              >
                <MinusIcon />
              </button>
              <output aria-label={`${role} count`}>{infiltrators[key]}</output>
              <button
                type="button"
                className="btn btn--secondary btn--icon-only"
                aria-label={`More ${role}`}
                disabled={!canAdd(key)}
                onClick={() => addInfiltrator(key)}
              >
                <PlusIcon />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
