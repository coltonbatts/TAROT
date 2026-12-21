import type { TarotCard } from "./types";

export type CanonicalElement = "fire" | "water" | "air" | "earth";

export type ElementTheme = {
  id: CanonicalElement;
  label: string;
  sigil: string;
  /** OKLCH hue for ambient aura transitions */
  hue: number;
  chroma: number;
  /** Hex accent used in SVG/Canvas graphs and telemetry bars */
  accent: string;
  softBg: string;
  borderClass: string;
  textClass: string;
  suitLabel: string;
};

export const ELEMENT_THEMES: Record<CanonicalElement, ElementTheme> = {
  fire: {
    id: "fire",
    label: "Fire",
    sigil: "🜂",
    hue: 42,
    chroma: 0.11,
    accent: "#cf7549",
    softBg: "rgba(207, 117, 73, 0.13)",
    borderClass: "border-ember/45",
    textClass: "text-ember",
    suitLabel: "Wands",
  },
  water: {
    id: "water",
    label: "Water",
    sigil: "🜄",
    hue: 232,
    chroma: 0.09,
    accent: "#5e8fb3",
    softBg: "rgba(94, 143, 179, 0.13)",
    borderClass: "border-abyss/45",
    textClass: "text-abyss",
    suitLabel: "Cups",
  },
  air: {
    id: "air",
    label: "Air",
    sigil: "🜁",
    hue: 255,
    chroma: 0.04,
    accent: "#a9b7c9",
    softBg: "rgba(169, 183, 201, 0.12)",
    borderClass: "border-gale/45",
    textClass: "text-gale",
    suitLabel: "Swords",
  },
  earth: {
    id: "earth",
    label: "Earth",
    sigil: "🜃",
    hue: 138,
    chroma: 0.075,
    accent: "#7ea177",
    softBg: "rgba(126, 161, 119, 0.13)",
    borderClass: "border-moss/45",
    textClass: "text-moss",
    suitLabel: "Pentacles",
  },
};

export const ALL_ELEMENTS: CanonicalElement[] = ["fire", "water", "air", "earth"];

const SUIT_ELEMENT: Record<string, CanonicalElement> = {
  wands: "fire",
  cups: "water",
  swords: "air",
  pentacles: "earth",
};

/**
 * Resolve a card's canonical classical element (Fire, Water, Air, Earth) from its
 * `knowledgeMetadata.element` or suit fallback.
 */
export function getCardElement(card: TarotCard): CanonicalElement | null {
  const raw = card.knowledgeMetadata?.element?.toLowerCase() ?? "";
  if (raw.includes("fire")) return "fire";
  if (raw.includes("water")) return "water";
  if (raw.includes("air")) return "air";
  if (raw.includes("earth")) return "earth";
  if (card.suit && SUIT_ELEMENT[card.suit]) return SUIT_ELEMENT[card.suit];
  return null;
}

/** Update root CSS `@property` aura tokens for smooth elemental atmosphere transitions. */
export function applyAmbientAura(element: CanonicalElement | "default") {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (element === "default") {
    root.style.setProperty("--aura-hue", "72");
    root.style.setProperty("--aura-chroma", "0.08");
    return;
  }
  const theme = ELEMENT_THEMES[element];
  root.style.setProperty("--aura-hue", String(theme.hue));
  root.style.setProperty("--aura-chroma", String(theme.chroma));
}

export type DignityRelation = "reinforced" | "friendly" | "neutral" | "weakening";

export type ElementalDignityResult = {
  relation: DignityRelation;
  label: string;
  summary: string;
  elements: [CanonicalElement, CanonicalElement];
};

/**
 * Traditional Golden Dawn Elemental Dignities between two cards:
 * - Same element: Reinforced (concentrated power)
 * - Fire + Air / Water + Earth: Friendly & Active (mutually amplifying)
 * - Fire + Water / Air + Earth: Ill-dignified / Weakening (mutual tension or neutralization)
 * - Fire + Earth / Water + Air: Neutral / Complementary (stable, requires conscious bridging)
 */
export function evaluateElementalDignity(
  a: TarotCard,
  b: TarotCard,
): ElementalDignityResult | null {
  const elA = getCardElement(a);
  const elB = getCardElement(b);
  if (!elA || !elB) return null;

  if (elA === elB) {
    return {
      relation: "reinforced",
      label: "Reinforced",
      summary: `Double ${ELEMENT_THEMES[elA].label} concentrates and amplifies the shared current.`,
      elements: [elA, elB],
    };
  }

  const pair = new Set([elA, elB]);
  if (pair.has("fire") && pair.has("air")) {
    return {
      relation: "friendly",
      label: "Friendly (Active)",
      summary: "Air feeds Fire — thought accelerates willpower into decisive action.",
      elements: [elA, elB],
    };
  }
  if (pair.has("water") && pair.has("earth")) {
    return {
      relation: "friendly",
      label: "Friendly (Receptive)",
      summary: "Water nourishes Earth — intuition and feeling ground into lasting form.",
      elements: [elA, elB],
    };
  }
  if (pair.has("fire") && pair.has("water")) {
    return {
      relation: "weakening",
      label: "Opposing Tension",
      summary: "Fire and Water contest each other — impulse collides with emotional undertow.",
      elements: [elA, elB],
    };
  }
  if (pair.has("air") && pair.has("earth")) {
    return {
      relation: "weakening",
      label: "Opposing Tension",
      summary: "Air and Earth pull apart — abstraction resists material inertia.",
      elements: [elA, elB],
    };
  }

  return {
    relation: "neutral",
    label: "Neutral Bridge",
    summary: `${ELEMENT_THEMES[elA].label} and ${ELEMENT_THEMES[elB].label} stay distinct — neither cancels nor inflates the other.`,
    elements: [elA, elB],
  };
}

const ROMAN_NUMERALS: Record<number, string> = {
  0: "0",
  1: "I",
  2: "II",
  3: "III",
  4: "IV",
  5: "V",
  6: "VI",
  7: "VII",
  8: "VIII",
  9: "IX",
  10: "X",
  11: "XI",
  12: "XII",
  13: "XIII",
  14: "XIV",
  15: "XV",
  16: "XVI",
  17: "XVII",
  18: "XVIII",
  19: "XIX",
  20: "XX",
  21: "XXI",
};

export function formatMajorRoman(num: number | undefined): string {
  if (num == null) return "";
  return ROMAN_NUMERALS[num] ?? String(num);
}
