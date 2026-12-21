import {
  ALL_ELEMENTS,
  ELEMENT_THEMES,
  evaluateElementalDignity,
  getCardElement,
  getResolvedRelationshipGroups,
  type CanonicalElement,
  type ElementalDignityResult,
  type TarotCard,
} from "../tarot";
import type { DrawnCard, Reading } from "./reading";

export type ElementBreakdownItem = {
  element: CanonicalElement;
  count: number;
  ratio: number;
};

export type NumberEcho = {
  number: number;
  rankLabel: string;
  cards: TarotCard[];
};

export type RelationshipChain = {
  from: TarotCard;
  to: TarotCard;
  kind: "similar" | "contrasting" | "the card before" | "the card after";
};

export type DignityPair = {
  leftIndex: number;
  rightIndex: number;
  left: DrawnCard;
  right: DrawnCard;
  dignity: ElementalDignityResult;
};

export type ReadingSynthesis = {
  elementCounts: ElementBreakdownItem[];
  dominantElement: CanonicalElement | null;
  missingElements: CanonicalElement[];
  majorCount: number;
  minorCount: number;
  courtCount: number;
  reversedCount: number;
  sharedKeywords: string[];
  numberEchoes: NumberEcho[];
  relationshipChains: RelationshipChain[];
  adjacentDignities: DignityPair[];
  /** Concise, deterministic editorial synthesis observations grounded in the deck rules. */
  insights: string[];
};

const RANK_LABELS: Record<number, string> = {
  1: "Aces",
  2: "Twos",
  3: "Threes",
  4: "Fours",
  5: "Fives",
  6: "Sixes",
  7: "Sevens",
  8: "Eights",
  9: "Nines",
  10: "Tens",
  11: "Pages",
  12: "Knights",
  13: "Queens",
  14: "Kings",
};

export function synthesizeReading(drawn: DrawnCard[]): ReadingSynthesis {
  const counts: Record<CanonicalElement, number> = {
    fire: 0,
    water: 0,
    air: 0,
    earth: 0,
  };

  let majorCount = 0;
  let minorCount = 0;
  let courtCount = 0;
  let reversedCount = 0;

  const numberGroups = new Map<number, TarotCard[]>();

  for (const d of drawn) {
    const el = getCardElement(d.card);
    if (el) counts[el] += 1;

    if (d.card.arcana === "major") {
      majorCount += 1;
    } else {
      minorCount += 1;
      if (d.card.number != null) {
        const list = numberGroups.get(d.card.number) ?? [];
        list.push(d.card);
        numberGroups.set(d.card.number, list);
        if (d.card.number >= 11) courtCount += 1;
      }
    }

    if (d.orientation === "reversed") reversedCount += 1;
  }

  const totalWithEl = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
  const elementCounts: ElementBreakdownItem[] = ALL_ELEMENTS.map((el) => ({
    element: el,
    count: counts[el],
    ratio: counts[el] / totalWithEl,
  }));

  const sortedByCount = [...elementCounts].sort((a, b) => b.count - a.count);
  const dominantElement =
    sortedByCount[0] &&
    sortedByCount[0].count > 0 &&
    (sortedByCount[0].count > (sortedByCount[1]?.count ?? 0) || drawn.length === 1)
      ? sortedByCount[0].element
      : null;

  const missingElements =
    drawn.length >= 3
      ? elementCounts.filter((e) => e.count === 0).map((e) => e.element)
      : [];

  // Shared keywords across all cards (or across at least 2 cards for 4+ card spreads)
  const keywordFreq = new Map<string, number>();
  for (const d of drawn) {
    const seen = new Set<string>();
    for (const kw of d.keywords) {
      const k = kw.trim().toLowerCase();
      if (!k || seen.has(k)) continue;
      seen.add(k);
      keywordFreq.set(k, (keywordFreq.get(k) ?? 0) + 1);
    }
  }
  const minMatches = drawn.length <= 3 ? drawn.length : 2;
  const sharedKeywords =
    drawn.length >= 2
      ? [...keywordFreq.entries()]
          .filter(([, c]) => c >= minMatches)
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .map(([k]) => k)
      : [];

  // Repeating Minor numbers across suits
  const numberEchoes: NumberEcho[] = [...numberGroups.entries()]
    .filter(([, cards]) => cards.length >= 2)
    .sort((a, b) => a[0] - b[0])
    .map(([num, cards]) => ({
      number: num,
      rankLabel: RANK_LABELS[num] ?? `Number ${num}`,
      cards,
    }));

  // Recorded relationship chains
  const relationshipChains: RelationshipChain[] = [];
  for (const a of drawn) {
    const groups = getResolvedRelationshipGroups(a.card);
    for (const b of drawn) {
      if (a.card.slug === b.card.slug) continue;
      const found = (
        [
          ["similar", groups.similar],
          ["contrasting", groups.contrasting],
          ["the card before", groups.previous],
          ["the card after", groups.next],
        ] as const
      ).find(([, list]) => list.some((c) => c.slug === b.card.slug));
      if (found) {
        relationshipChains.push({ from: a.card, to: b.card, kind: found[0] });
      }
    }
  }

  // Adjacent Golden Dawn Elemental Dignities
  const adjacentDignities: DignityPair[] = [];
  for (let i = 0; i < drawn.length - 1; i++) {
    const left = drawn[i]!;
    const right = drawn[i + 1]!;
    const dignity = evaluateElementalDignity(left.card, right.card);
    if (dignity) {
      adjacentDignities.push({
        leftIndex: i,
        rightIndex: i + 1,
        left,
        right,
        dignity,
      });
    }
  }

  // Build concise, grounded editorial insights
  const insights: string[] = [];

  if (drawn.length > 1) {
    if (majorCount >= Math.ceil(drawn.length * 0.5)) {
      insights.push(
        `Heavy Major Arcana gravity (${majorCount} of ${drawn.length}): this layout points to archetypal thresholds and structural turns rather than routine friction.`,
      );
    } else if (majorCount === 0) {
      insights.push(
        `Entirely Minor Arcana: the matter sits squarely in day-to-day agency, choices, and practical adjustment.`,
      );
    }
  }

  if (dominantElement) {
    const theme = ELEMENT_THEMES[dominantElement];
    insights.push(
      `${theme.label} (${theme.suitLabel}) leads the atmosphere (${counts[dominantElement]} of ${drawn.length} cards).`,
    );
  }

  if (missingElements.length > 0 && missingElements.length < 4) {
    const labels = missingElements.map((e) => ELEMENT_THEMES[e].label).join(" & ");
    insights.push(`Absent element${missingElements.length > 1 ? "s" : ""}: ${labels} — notice what is unvoiced or missing from the current frame.`);
  }

  if (numberEchoes.length > 0) {
    const echoText = numberEchoes
      .map((e) => `${e.cards.length} ${e.rankLabel}`)
      .join(", ");
    insights.push(`Numerological echo (${echoText}): a single structural stage is repeating across different domains.`);
  }

  if (courtCount >= 2) {
    insights.push(
      `${courtCount} Court cards appear — pay attention to roles, temperaments, and specific people shaping the outcome.`,
    );
  }

  if (reversedCount > 0) {
    insights.push(
      `${reversedCount} of ${drawn.length} reversed — read each inversion as internalized, delayed, or resistant energy rather than a flat opposite.`,
    );
  }

  return {
    elementCounts,
    dominantElement,
    missingElements,
    majorCount,
    minorCount,
    courtCount,
    reversedCount,
    sharedKeywords,
    numberEchoes,
    relationshipChains,
    adjacentDignities,
    insights,
  };
}

/** Export a reading + synthesis + optional user notes as clean, archival Markdown. */
export function formatReadingAsMarkdown(params: {
  reading: Reading;
  synthesis: ReadingSynthesis;
  question?: string;
  notes?: string;
  permalink?: string;
}): string {
  const { reading, synthesis, question, notes, permalink } = params;
  const lines: string[] = [];

  lines.push(`# ${reading.spread.name} — Deal #${reading.seed}`);
  if (question?.trim()) {
    lines.push("", `> **Question:** ${question.trim()}`);
  }
  lines.push("", `_${reading.spread.note}_`, "");

  lines.push("## Drawn Cards", "");
  reading.drawn.forEach((d, idx) => {
    const ori = d.orientation === "reversed" ? " (Reversed)" : "";
    const el = getCardElement(d.card);
    const elTag = el ? ` · ${ELEMENT_THEMES[el].label}` : "";
    lines.push(
      `### ${String(idx + 1).padStart(2, "0")}. ${d.label} — ${d.card.name}${ori}${elTag}`,
    );
    lines.push(`*${d.question}*`);
    if (d.keywords.length) {
      lines.push(`- **Keywords:** ${d.keywords.slice(0, 5).join(", ")}`);
    }
    if (d.reading) {
      lines.push(`- **Reading:** ${d.reading}`);
    }
    lines.push("");
  });

  if (synthesis.insights.length > 0) {
    lines.push("## Synthesis", "");
    for (const insight of synthesis.insights) {
      lines.push(`- ${insight}`);
    }
    lines.push("");
  }

  if (notes?.trim()) {
    lines.push("## Reflection Notes", "", notes.trim(), "");
  }

  if (permalink) {
    lines.push("---", `Reproducible link: ${permalink}`);
  }

  return lines.join("\n");
}
