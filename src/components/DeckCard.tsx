import { memo } from "react";
import { Link } from "react-router-dom";
import {
  ELEMENT_THEMES,
  formatCardMetaShort,
  formatMajorRoman,
  getCardElement,
  type TarotCard,
} from "../lib/tarot";
import { tarotCardThumbnailPath } from "../lib/tarot/thumbnailPath";
import { TarotCardImage } from "./TarotCardImage";

export type DeckCardProps = {
  card: TarotCard;
  index: number;
  search: string;
  reducedMotionPref: boolean;
  compact?: boolean;
  compareMode?: boolean;
  selected?: boolean;
  onToggleCompare?: (slug: string) => void;
};

export const DeckCard = memo(function DeckCard({
  card,
  index,
  search,
  reducedMotionPref,
  compact = false,
  compareMode = false,
  selected = false,
  onToggleCompare,
}: DeckCardProps) {
  const staggerMs = Math.min(index * 10, 260);
  const to = {
    pathname: `/cards/${card.slug}`,
    search: search ? `?${search}` : "",
  } as const;

  const element = getCardElement(card);
  const elTheme = element ? ELEMENT_THEMES[element] : null;
  const roman = card.arcana === "major" ? formatMajorRoman(card.number) : "";

  const shellClass = [
    "group relative flex w-full min-w-0 flex-col text-left touch-manipulation outline-none",
    "focus-visible:ring-1 focus-visible:ring-ochre/80 focus-visible:ring-offset-2 focus-visible:ring-offset-void",
    reducedMotionPref ? "" : "animate-card-in",
  ].join(" ");

  const frame = (
    <>
      <div
        className={[
          "specular-edge relative aspect-[2/3] w-full overflow-hidden border bg-panel transition-all duration-300 ease-out",
          selected
            ? "border-ochre ring-1 ring-ochre/70 shadow-[0_14px_36px_rgba(0,0,0,0.85)]"
            : "border-line/80 group-hover:border-line-strong",
          !reducedMotionPref && !compareMode
            ? "group-hover:-translate-y-1.5 group-hover:shadow-[0_22px_44px_-12px_rgba(0,0,0,0.92)]"
            : "",
        ].join(" ")}
      >
        <TarotCardImage
          src={tarotCardThumbnailPath(card.imagePath)}
          highResSrc={card.imagePath}
          alt=""
          className="h-full w-full object-contain object-center transition-transform duration-500 ease-out group-hover:scale-[1.035]"
          loading="lazy"
        />

        {/* Subtle bottom archival gradient vignette on hover */}
        {!compact ? (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-void/90 via-void/35 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            aria-hidden
          />
        ) : null}

        {/* Top-left Major Roman numeral or elemental sigil */}
        {!compact && (roman || elTheme) ? (
          <span
            aria-hidden
            className="pointer-events-none absolute left-1.5 top-1.5 border border-line/70 bg-void/80 px-1.5 py-0.5 font-mono text-[9px] tracking-wider text-bone/85 backdrop-blur-sm opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          >
            {roman ? roman : elTheme?.sigil}
          </span>
        ) : null}

        {compareMode ? (
          <span
            aria-hidden
            className={[
              "absolute right-2 top-2 flex h-6 w-6 items-center justify-center border font-mono text-[11px] transition-colors",
              selected
                ? "border-ochre bg-ochre text-void font-semibold"
                : "border-line-strong bg-void/85 text-muted group-hover:border-bone/70",
            ].join(" ")}
          >
            {selected ? "✓" : "+"}
          </span>
        ) : null}
      </div>

      <div className={compact ? "mt-1.5 px-0.5" : "mt-2.5 px-0.5"}>
        <div className="flex items-baseline justify-between gap-1.5">
          <p
            className={[
              "truncate font-display font-medium leading-snug text-bone/90 transition-colors group-hover:text-bone",
              compact ? "text-[11px]" : "text-[13px]",
            ].join(" ")}
          >
            {card.name}
          </p>
          {!compact && elTheme ? (
            <span
              className={`shrink-0 font-mono text-[9px] opacity-75 ${elTheme.textClass}`}
              title={elTheme.label}
              aria-hidden
            >
              {elTheme.sigil}
            </span>
          ) : null}
        </div>
        {!compact ? (
          <p className="mt-0.5 truncate font-mono text-[9px] uppercase tracking-wider text-faint">
            {formatCardMetaShort(card)}
          </p>
        ) : null}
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
