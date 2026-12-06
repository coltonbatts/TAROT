import { Link } from "react-router-dom";
import { TAROT_CARD_IMAGE_FALLBACK, type TarotCard, type TarotOrientation } from "../lib/tarot";
import { tarotCardThumbnailPath } from "../lib/tarot/thumbnailPath";
import { TarotCardImage } from "./TarotCardImage";

export type ReadingCardProps = {
  ordinal: number;
  label: string;
  question: string;
  card: TarotCard;
  orientation: TarotOrientation;
  keywords: string[];
  reading: string;
  reducedMotion: boolean;
  isFace: boolean;
  onToggle: () => void;
};

export function ReadingCard({
  ordinal,
  label,
  question,
  card,
  orientation,
  keywords,
  reading,
  reducedMotion,
  isFace,
  onToggle,
}: ReadingCardProps) {
  const reversed = orientation === "reversed";
  const cover = tarotCardThumbnailPath(TAROT_CARD_IMAGE_FALLBACK);
  const entryHref = reversed
    ? `/cards/${card.slug}?orientation=reversed`
    : `/cards/${card.slug}`;

  return (
    <article className="flex min-w-0 flex-col">
      <header className="mb-4 flex min-h-[5.25rem] flex-col justify-end border-b border-line pb-3">
        <p className="font-mono text-[10px] uppercase tracking-archive text-ochre/85">
          {String(ordinal).padStart(2, "0")} · {label}
        </p>
        <p className="mt-1.5 font-body text-sm italic leading-snug text-muted">{question}</p>
      </header>

      <div
        className={[
          "flip-scene w-full transition-transform duration-300",
          reducedMotion ? "" : "hover:-translate-y-1",
        ].join(" ")}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isFace}
          aria-label={
            isFace
              ? `${card.name}${reversed ? ", reversed" : ""} — turn face down`
              : `${label}: reveal card`
          }
          className="group block w-full cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ochre focus-visible:ring-offset-2 focus-visible:ring-offset-void"
        >
          <div
            className={[
              "flip-card aspect-[2/3] w-full",
              isFace ? "is-face" : "",
              reducedMotion ? "transition-none" : "",
            ].join(" ")}
          >
            {/* Cover — the deck's back, face-down */}
            <div className="flip-face flip-face-a border border-line bg-panel shadow-[0_14px_34px_rgba(0,0,0,0.65)] transition-colors group-hover:border-ochre/60">
              <TarotCardImage
                src={cover}
                highResSrc={TAROT_CARD_IMAGE_FALLBACK}
                alt=""
                className="h-full w-full bg-void object-contain object-center"
                loading="lazy"
              />
            </div>

            {/* Face — the scan. Reversed cards are dealt upside down. */}
            <div className="flip-face flip-face-b border border-line-strong bg-panel shadow-[0_18px_40px_rgba(0,0,0,0.8)]">
              <TarotCardImage
                src={tarotCardThumbnailPath(card.imagePath)}
                highResSrc={card.imagePath}
                alt=""
                className={[
                  "h-full w-full bg-void object-contain object-center",
                  reversed ? "rotate-180" : "",
                ].join(" ")}
                loading="lazy"
              />
            </div>
          </div>
        </button>
      </div>

      <div className="mt-5 min-h-[8rem]">
        {isFace ? (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <h3 className="font-display text-xl font-medium leading-tight text-bone">
                {card.name}
              </h3>
              {reversed ? (
                <span className="border border-blood/60 bg-blood/25 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-bone/90">
                  reversed
                </span>
              ) : null}
            </div>
            <p className="font-mono text-[10px] uppercase leading-relaxed tracking-wider text-ochre/85">
              {keywords.slice(0, 4).join(" · ")}
            </p>
            <p className="text-balance font-body text-sm leading-relaxed text-muted">{reading}</p>
            <Link
              to={entryHref}
              className="inline-flex items-center gap-1 pt-1 font-mono text-[10px] uppercase tracking-archive text-muted underline decoration-line underline-offset-4 transition hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
            >
              Full entry <span aria-hidden>→</span>
            </Link>
          </div>
        ) : (
          <button
            type="button"
            onClick={onToggle}
            className="font-mono text-[10px] uppercase tracking-archive text-faint transition hover:text-bone"
          >
            Tap card to reveal
          </button>
        )}
      </div>
    </article>
  );
}
