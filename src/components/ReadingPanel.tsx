import { Link } from "react-router-dom";
import { CardArt } from "./CardArt";
import type { DrawnCard } from "../lib/deck/reading";
import { keywordsBeside } from "../lib/ui/words";

type ReadingPanelProps = {
  drawn?: DrawnCard;
  total: number;
  /** Turns the next face-down card. Absent once all are face up. */
  onNext?: () => void;
  /** Repeat the art here when the cards on the table are small. */
  showArt?: boolean;
  /** Set when the visitor is entering cards from their own deck. */
  own?: {
    onReversed: (reversed: boolean) => void;
    onChange: () => void;
  };
};

/** The one place words appear while reading: whichever card is selected. */
export function ReadingPanel({ drawn, total, onNext, showArt, own }: ReadingPanelProps) {
  if (!drawn) {
    return (
      <div className="flex flex-col items-center gap-5 text-center lg:items-start lg:text-left">
        <img src="/art/magpie.webp" alt="" className="w-40 lg:w-64" />
        <p className="font-display text-2xl leading-snug sm:text-3xl">
          {own
            ? total === 1
              ? "Draw from your own deck, then add your card."
              : "Draw from your own deck, then add each card."
            : total === 1
              ? "Think of a question, then turn the card."
              : "Think of a question, then turn a card."}
        </p>
      </div>
    );
  }

  const keywords = keywordsBeside(drawn.keywords, drawn.reading);
  const reversed = drawn.orientation === "reversed";
  return (
    <div aria-live="polite">
      {showArt ? (
        <div className="mb-6 w-[150px] lg:w-[180px]">
          <CardArt card={drawn.card} reversed={reversed} large />
        </div>
      ) : null}
      <p className="text-lg font-semibold">{drawn.label}</p>
      <p className="text-muted">{drawn.question}</p>
      <h2 className="mt-5 font-display text-[clamp(2.25rem,4vw,3.25rem)] leading-[1.02]">
        {drawn.card.name}
      </h2>
      {own ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          <div
            role="group"
            aria-label="How it landed"
            className="flex rounded-full border border-bone/30 p-1"
          >
            {[false, true].map((value) => (
              <button
                key={String(value)}
                type="button"
                aria-pressed={reversed === value}
                onClick={() => own.onReversed(value)}
                className={`min-h-10 rounded-full px-4 text-[15px] font-semibold transition-colors ${
                  reversed === value ? "bg-bone text-panel" : "hover:bg-bone/10"
                }`}
              >
                {value ? "Reversed" : "Upright"}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={own.onChange}
            className="min-h-10 font-semibold underline decoration-2 underline-offset-4"
          >
            Change card
          </button>
        </div>
      ) : null}
      {reversed && !own ? <p className="mt-1.5 font-semibold text-blood">Reversed</p> : null}
      {keywords.length ? (
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-lg font-semibold">
          {keywords.map((k) => (
            <span key={k}>{k}</span>
          ))}
        </p>
      ) : null}
      <p className="mt-3 text-lg leading-relaxed">{drawn.reading}</p>
      <div className="mt-6 flex flex-wrap gap-2.5">
        {onNext ? (
          <button type="button" onClick={onNext} className="btn btn-ink">
            {own ? "Add next card" : "Next card"}
          </button>
        ) : null}
        <Link
          to={`/cards/${drawn.card.slug}${reversed ? "?orientation=reversed" : ""}`}
          className="btn"
        >
          See the full card
        </Link>
      </div>
    </div>
  );
}
