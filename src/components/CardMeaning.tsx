import type { TarotCard, TarotOrientation } from "../lib/tarot";
import { keywordsBeside, meaningParagraphs } from "../lib/ui/words";

type CardMeaningProps = {
  card: TarotCard;
  orientation: TarotOrientation;
};

/** The whole reading for a card, in the open: the gist first, then what it means for you. */
export function CardMeaning({ card, orientation }: CardMeaningProps) {
  const { keywords, summary, detailed } = card.meanings[orientation];
  const words = keywordsBeside(keywords, summary);
  const paragraphs = detailed.trim() === summary.trim() ? [] : meaningParagraphs(detailed);

  return (
    <div className="max-w-[34rem] text-left">
      {words.length ? (
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-lg font-semibold text-accent" aria-label="Keywords">
          {words.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      ) : null}
      <p className={`text-xl font-medium leading-relaxed ${words.length ? "mt-3" : ""}`}>
        {summary}
      </p>
      <div className="mt-4 space-y-4 text-[17px] leading-relaxed">
        {paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    </div>
  );
}
