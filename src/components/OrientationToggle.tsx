import type { TarotOrientation } from "../lib/tarot";

type OrientationToggleProps = {
  value: TarotOrientation;
  onChange: (next: TarotOrientation) => void;
};

export function OrientationToggle({ value, onChange }: OrientationToggleProps) {
  return (
    <div
      className="inline-flex rounded-full border border-bone/30 p-1"
      role="group"
      aria-label="Which way up"
    >
      {(["upright", "reversed"] as const).map((o) => (
        <button
          key={o}
          type="button"
          aria-pressed={value === o}
          onClick={() => onChange(o)}
          className={`min-h-10 rounded-full px-5 text-[15px] font-semibold transition-colors ${
            value === o ? "bg-bone text-panel" : "hover:bg-bone/10"
          }`}
        >
          {o === "upright" ? "Upright" : "Reversed"}
        </button>
      ))}
    </div>
  );
}
