import { useEffect, useState } from "react";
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
  /** Driven from outside by "Reveal all" / "Cover all". */
  revealed: boolean;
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
  revealed,
}: ReadingCardProps) {
  const [open, setOpen] = useState(revealed);

  useEffect(() => {
    setOpen(revealed);
  }, [revealed]);

  const isFace = open;
  const reversed = orientation === "reversed";
  const cover = tarotCardThumbnailPath(TAROT_CARD_IMAGE_FALLBACK);

  return (
    <article className="min-w-0">
      <header className="mb-4 flex min-h-[5.5rem] flex-col justify-end border-b border-line pb-3">
        <p className="font-mono text-[10px] uppercase tracking-archive text-faint">
          {String(ordinal).padStart(2, "0")} · {label}
        </p>
        <p className="mt-1.5 text-sm italic leading-snug text-muted">{question}</p>
      </header>

      <div
        className={[
          "flip-scene w-full transition-transform duration-300",
          reducedMotion ? "" : "hover:-translate-y-1",
        ].join(" ")}
      >
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={isFace}
          aria-label={
            isFace
              ? `${card.name}${reversed ? ", reversed" : ""} — cover`
              : `${label}: reveal the card`
          }
          className="group block w-full cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong focus-visible:ring-offset-2 focus-visible:ring-offset-void"
        >
          <div
            className={[
              "flip-card aspect-[2/3] w-full",
              isFace ? "is-face" : "",
              reducedMotion ? "transition-none" : "",
            ].join(" ")}
          >
            {/* Cover — the deck's back, face-down */}
            <div className="flip-face flip-face-a bg-void ring-1 ring-line">
              <TarotCardImage
                src={cover}
                alt=""
                className="h-full w-full bg-void object-contain object-center"
                loading="lazy"
              />
            </div>

            {/* Face — the scan. Reversed cards are dealt upside down. */}
            <div className="flip-face flip-face-b bg-void ring-1 ring-line-strong">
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

      <div className="mt-5 min-h-[7.5rem]">
        {isFace ? (
          <>
            <h3 className="flex min-h-[3rem] items-start font-display text-xl leading-tight text-bone">
              {card.name}
              {reversed ? (
                <span className="ml-2 font-mono text-[10px] uppercase leading-none tracking-archive text-muted">
                  reversed
                </span>
              ) : null}
            </h3>
            <p className="mt-2 font-mono text-[10px] uppercase leading-relaxed tracking-wider text-faint">
              {keywords.slice(0, 4).join(" · ")}
            </p>
            <p className="text-balance mt-3 text-sm leading-relaxed text-muted">{reading}</p>
            <Link
              to={`/cards/${card.slug}`}
              className="mt-3 inline-block font-mono text-[10px] uppercase tracking-archive text-muted underline decoration-line underline-offset-4 transition hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
            >
              Full entry
            </Link>
          </>
        ) : (
          <p className="font-mono text-[10px] uppercase tracking-archive text-faint">
            Face down
          </p>
        )}
      </div>
    </article>
  );
}
