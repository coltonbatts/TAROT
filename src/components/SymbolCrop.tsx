import symbols from "../data/card-symbols.json";
import type { TarotCard } from "../lib/tarot";
import { tarotCardDetailPath } from "../lib/tarot/thumbnailPath";

/** x and y are the centre and size is the width, all as a percentage of the card. */
export type CardSymbol = { label: string; x: number; y: number; size: number };

const RATIO = 0.585;

export function getCardSymbols(slug: string): CardSymbol[] {
  return (symbols as Record<string, CardSymbol[]>)[slug] ?? [];
}

/** A square close-up cut from the card's own artwork. */
export function SymbolCrop({ card, symbol }: { card: TarotCard; symbol: CardSymbol }) {
  const h = symbol.size * RATIO;
  const x = ((symbol.x - symbol.size / 2) / (100 - symbol.size)) * 100;
  const y = ((symbol.y - h / 2) / (100 - h)) * 100;
  return (
    <span
      aria-hidden
      className="block aspect-square w-full rounded-2xl bg-inset bg-no-repeat"
      style={{
        backgroundImage: `url("${tarotCardDetailPath(card.imagePath)}")`,
        backgroundSize: `${10000 / symbol.size}% auto`,
        backgroundPosition: `${x}% ${y}%`,
      }}
    />
  );
}
