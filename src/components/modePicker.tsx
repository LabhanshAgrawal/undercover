export type Mode = "one-phone" | "own-phones";

const MODES: { key: Mode; label: string }[] = [
  { key: "one-phone", label: "Pass one phone" },
  { key: "own-phones", label: "Own phones" },
];

type Props = { mode: Mode; setMode: (mode: Mode) => void };

export default function ModePicker({ mode, setMode }: Props) {
  return (
    <div className="modes" role="group" aria-label="How to play">
      {MODES.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          className="mode"
          aria-pressed={mode === key}
          onClick={() => setMode(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
