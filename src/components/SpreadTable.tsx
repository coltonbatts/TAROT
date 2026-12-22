import { useEffect, useState, type CSSProperties } from "react";
import type { DrawnCard } from "../lib/deck/reading";
import { getSpread, type SpreadId } from "../lib/deck/spreads";
import { MIRROR_NARROW, SPREAD_LAYOUTS } from "../lib/ui/spreadLayout";
import { FlipCard } from "./CardArt";

type SpreadTableProps = {
  spreadId: SpreadId;
  /** Null marks a spot still waiting for a card from the visitor's own deck. */
  drawn: Array<DrawnCard | null>;
  turned: number[];
  current: number | null;
  onSelect: (index: number) => void;
};

function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia("(max-width: 639px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const sync = () => setNarrow(mq.matches);
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return narrow;
}

/** The table: every card laid out where the spread puts it, sized to fit the window. */
export function SpreadTable({ spreadId, drawn, turned, current, onSelect }: SpreadTableProps) {
  const narrow = useNarrow();
  const layout = spreadId === "mirror" && narrow ? MIRROR_NARROW : SPREAD_LAYOUTS[spreadId];
  const { width, height, spots } = layout;
  const labelled = spreadId !== "celtic";
  // Keep the whole spread on screen, but never let one card get absurdly large.
  const maxWidth = `min(100%, calc(max(100dvh - ${labelled ? 400 : 350}px, ${labelled ? 360 : 640}px) * ${(width / height).toFixed(4)}), ${Math.round(width * 280)}px)`;

  return (
    <section aria-label="Your cards" className={labelled ? "pb-10" : ""}>
      <ol
        className="relative mx-auto"
        style={{ width: maxWidth, aspectRatio: `${width} / ${height}` }}
      >
        {getSpread(spreadId).positions.map(({ label }, i) => {
          const d = drawn[i];
          const spot = spots[i]!;
          const open = turned.includes(i);
          const reversed = d?.orientation === "reversed";
          return (
            <li
              key={label}
              className="deal absolute"
              style={
                {
                  "--i": i,
                  "--from-x": `${(width / 2 - spot.x - 0.5) * 60}px`,
                  left: `${(spot.x / width) * 100}%`,
                  top: `${(spot.y / height) * 100}%`,
                  width: `${100 / width}%`,
                  zIndex: spot.turned ? 2 : 1,
                } as CSSProperties
              }
            >
              <div className={spot.turned ? "rotate-90" : ""}>
                <div
                  className={`rounded-[5%/2.925%] transition-[transform,box-shadow] duration-300 ${
                    current === i ? "shadow-[0_0_0_2px_#ffffff,0_0_0_4px_#8a1230]" : "hover:-translate-y-1.5"
                  }`}
                >
                  {d ? (
                    <FlipCard
                      key={d.card.slug}
                      card={d.card}
                      open={open}
                      reversed={reversed}
                      large={width < 2}
                      onFlip={() => onSelect(i)}
                      label={
                        open
                          ? `${label}: ${d.card.name}${reversed ? ", reversed" : ""}`
                          : `${label}: turn over this card`
                      }
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelect(i)}
                      aria-label={`${label}: add your card`}
                      className={`flex aspect-card w-full justify-center rounded-[5%/2.925%] border border-line-strong font-display font-light text-muted transition-colors hover:border-accent hover:text-accent ${
                        labelled
                          ? "items-center text-5xl"
                          : "items-start pt-[8%] text-xl sm:text-2xl"
                      }`}
                    >
                      <span aria-hidden>{labelled ? "+" : i + 1}</span>
                    </button>
                  )}
                </div>
              </div>
              {labelled ? (
                <p className="absolute inset-x-[-8%] top-full mt-2.5 text-center text-sm font-semibold sm:text-base">
                  {label}
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
