import type { DrawnCard } from "../deck/reading";
import type { SpreadPosition } from "../deck/spreads";
import { getCardBySlug, type TarotCard, type TarotOrientation } from "../tarot";

/** A card someone drew from their own deck, or null where nothing has been added yet. */
export type OwnCard = { card: TarotCard; orientation: TarotOrientation } | null;

/** Read `the-star,,death:r`: one entry per position, blank where empty, `:r` when reversed. */
export function parseOwnCards(raw: string, size: number): OwnCard[] {
  const parts = raw.split(",");
  const seen = new Set<string>();
  return Array.from({ length: size }, (_, i) => {
    const [slug = "", mark] = (parts[i] ?? "").trim().split(":");
    const card = slug ? getCardBySlug(slug) : undefined;
    // A deck holds one of each card.
    if (!card || seen.has(card.slug)) return null;
    seen.add(card.slug);
    return { card, orientation: mark === "r" ? "reversed" : "upright" };
  });
}

export function formatOwnCards(cards: OwnCard[]): string {
  return cards
    .map((c) => (c ? `${c.card.slug}${c.orientation === "reversed" ? ":r" : ""}` : ""))
    .join(",")
    .replace(/,+$/, "");
}

/** The same shape a dealt card has, so the table, panel and summary treat both alike. */
export function readOwnCard(own: OwnCard, position: SpreadPosition): DrawnCard | null {
  if (!own) return null;
  const meaning = own.card.meanings[own.orientation];
  return {
    label: position.label,
    question: position.question,
    card: own.card,
    orientation: own.orientation,
    keywords: meaning.keywords,
    reading: meaning.summary,
  };
}

export function ownCardsQuery(spreadId: string, mine: string): string {
  return new URLSearchParams({ spread: spreadId, mine }).toString();
}
