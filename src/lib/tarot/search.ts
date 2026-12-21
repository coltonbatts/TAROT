import { getCardElement, type CanonicalElement } from "./elements";
import type { TarotCard, TarotCategory } from "./types";

const haystackCache = new WeakMap<TarotCard, string>();

function buildSearchHaystack(card: TarotCard): string {
  const sym = card.symbolismDetail;
  const symbolismExtra = sym
    ? [sym.objects.join(" "), sym.colors.join(" "), sym.direction].filter(Boolean).join(" ")
    : "";
  const relationshipText = [
    ...card.relationships.similar,
    ...card.relationships.contrasting,
    ...card.relationships.previous,
    ...card.relationships.next,
  ]
    .map((item) => (typeof item === "string" ? item : ""))
    .filter(Boolean)
    .join(" ");
  const suitPhilosophyText = card.suitPhilosophy
    ? [
        card.suitPhilosophy.element,
        card.suitPhilosophy.domain,
        card.suitPhilosophy.shadow,
        card.suitPhilosophy.logic,
        card.suitPhilosophy.progression.join(" "),
      ]
        .filter(Boolean)
        .join(" ")
    : "";
  const interpretationText = [
    card.interpretationPatterns.developmentalRole,
    card.interpretationPatterns.systemLinks.join(" "),
    card.interpretationPatterns.reversalModes.join(" "),
  ]
    .filter(Boolean)
    .join(" ");

  const meaningsText = [
    card.meanings.upright.summary,
    card.meanings.upright.detailed,
    card.meanings.upright.keywords.join(" "),
    card.meanings.reversed.summary,
    card.meanings.reversed.detailed,
    card.meanings.reversed.keywords.join(" "),
  ].join(" ");

  const knowledgeText = card.knowledgeMetadata
    ? [
        card.knowledgeMetadata.element,
        card.knowledgeMetadata.astrology,
        card.knowledgeMetadata.hebrewLetter,
        card.knowledgeMetadata.qabalisticPath,
        card.knowledgeMetadata.chakra,
        card.knowledgeMetadata.elementalComposite,
      ]
        .filter(Boolean)
        .join(" ")
    : "";

  const semanticsText = card.symbolismSemantics
    ? [card.symbolismSemantics.interpretation, card.symbolismSemantics.imagery.join(" ")].join(" ")
    : "";

  return [
    card.name,
    card.slug,
    card.arcana,
    card.suit,
    card.rank,
    card.number,
    card.keywords.join(" "),
    card.uprightMeaning,
    card.reversedMeaning,
    card.description,
    card.symbolism,
    card.coreMeaning,
    card.archetype,
    card.numerology,
    card.suitMeaning,
    suitPhilosophyText,
    interpretationText,
    meaningsText,
    knowledgeText,
    semanticsText,
    relationshipText,
    symbolismExtra,
  ]
    .filter((x) => x != null && x !== "")
    .join(" ")
    .toLowerCase();
}

function searchHaystack(card: TarotCard): string {
  let cached = haystackCache.get(card);
  if (cached === undefined) {
    cached = buildSearchHaystack(card);
    haystackCache.set(card, cached);
  }
  return cached;
}

/**
 * Multi-token search: every whitespace-delimited token must appear in the card's
 * normalized knowledge corpus.
 */
export function matchesSearch(card: TarotCard, query: string): boolean {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return true;
  const hay = searchHaystack(card);
  return tokens.every((tok) => hay.includes(tok));
}

/**
 * Relevance score for sorting search matches: exact name > name prefix > name substring
 * > keyword match > correspondence/archetype match > general prose match.
 */
export function scoreCardMatch(card: TarotCard, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const name = card.name.toLowerCase();
  let score = 0;

  if (name === q) score += 120;
  else if (name.startsWith(q)) score += 90;
  else if (name.includes(q)) score += 65;

  const tokens = q.split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    if (name.includes(tok)) score += 28;
    if (
      card.meanings.upright.keywords.some((k) => k.toLowerCase().includes(tok)) ||
      card.meanings.reversed.keywords.some((k) => k.toLowerCase().includes(tok))
    ) {
      score += 18;
    }
    const km = card.knowledgeMetadata;
    if (
      km &&
      [km.element, km.astrology, km.hebrewLetter, km.qabalisticPath]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(tok))
    ) {
      score += 14;
    }
    if (card.archetype?.toLowerCase().includes(tok)) score += 12;
  }

  return score + 1;
}

export function filterCards(
  cardsToFilter: TarotCard[],
  category: TarotCategory,
  query: string,
  elementFilter: CanonicalElement | "all" = "all",
): TarotCard[] {
  const trimmed = query.trim();
  const matched = cardsToFilter.filter((card) => {
    const categoryMatch = category === "all" || getCardCategory(card) === category;
    const elementMatch = elementFilter === "all" || getCardElement(card) === elementFilter;
    const searchMatch = trimmed ? matchesSearch(card, trimmed) : true;
    return categoryMatch && elementMatch && searchMatch;
  });

  if (!trimmed) return matched;

  return [...matched].sort((a, b) => scoreCardMatch(b, trimmed) - scoreCardMatch(a, trimmed));
}

export function getCardCategory(card: TarotCard): TarotCategory {
  return card.arcana === "major" ? "major" : card.suit ?? "all";
}
