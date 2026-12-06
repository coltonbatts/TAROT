import { memo } from "react";
import { Link } from "react-router-dom";
import { formatCardMetaShort, type TarotCard } from "../lib/tarot";
import { tarotCardThumbnailPath } from "../lib/tarot/thumbnailPath";
import { TarotCardImage } from "./TarotCardImage";

export type DeckCardProps = {
  card: TarotCard;
  index: number;
  search: string;
  reducedMotionPref: boolean;
  compareMode?: boolean;
  selected?: boolean;
  onToggleCompare?: (slug: string) => void;
};

export const DeckCard = memo(function DeckCard({
  card,
  index,
  search,
  reducedMotionPref,
  compareMode = false,
  selected = false,
  onToggleCompare,
}: DeckCardProps) {
  const staggerMs = Math.min(index * 12, 320);
  const to = {
    pathname: `/cards/${card.slug}`,
    search: search ? `?${search}` : "",
  } as const;

  const shellClass = [
    "group relative flex w-full min-w-0 flex-col text-left touch-manipulation outline-none",
    "focus-visible:ring-1 focus-visible:ring-ochre/80 focus-visible:ring-offset-2 focus-visible:ring-offset-void",
    reducedMotionPref ? "" : "animate-card-in",
  ].join(" ");

  const frame = (
    <>
      <div
        className={[
          "relative aspect-[2/3] w-full overflow-hidden border bg-panel transition-all duration-300 ease-out",
          selected
            ? "border-ochre ring-1 ring-ochre/70 shadow-[0_12px_32px_rgba(0,0,0,0.75)]"
            : "border-line/70 group-hover:border-line-strong",
          !reducedMotionPref && !compareMode
            ? "group-hover:-translate-y-1.5 group-hover:shadow-[0_18px_38px_rgba(0,0,0,0.85)]"
            : "",
        ].join(" ")}
      >
        <TarotCardImage
          src={tarotCardThumbnailPath(card.imagePath)}
          highResSrc={card.imagePath}
          alt=""
          className="h-full w-full object-contain object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          loading="lazy"
        />

        {compareMode ? (
          <span
            aria-hidden
            className={[
              "absolute right-2 top-2 flex h-6 w-6 items-center justify-center border font-mono text-[11px] transition-colors",
              selected
                ? "border-ochre bg-ochre text-void font-semibold"
                : "border-line-strong bg-void/80 text-muted group-hover:border-bone/60",
            ].join(" ")}
          >
            {selected ? "✓" : "+"}
          </span>
        ) : null}
      </div>

      <div className="mt-2.5 px-0.5">
        <p className="truncate font-display text-[13px] font-medium leading-snug text-bone/90 transition-colors group-hover:text-bone">
          {card.name}
        </p>
        <p className="mt-0.5 truncate font-mono text-[9px] uppercase tracking-wider text-faint">
          {formatCardMetaShort(card)}
        </p>
      </div>
    </>
  );

  const animStyle = reducedMotionPref ? undefined : { animationDelay: `${staggerMs}ms` };

  if (compareMode) {
    return (
      <button
        type="button"
        aria-pressed={selected}
        aria-label={selected ? `${card.name}, selected for compare` : `${card.name}, select for compare`}
        onClick={() => onToggleCompare?.(card.slug)}
        className={shellClass}
        style={animStyle}
      >
        {frame}
      </button>
    );
  }

  return (
    <Link to={to} aria-label={card.name} className={shellClass} style={animStyle}>
      {frame}
    </Link>
  );
});
