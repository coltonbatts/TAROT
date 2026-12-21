/**
 * Spreads for the reading table.
 *
 * A position is a question. The card answers the question it was dealt into, which is why
 * the same card reads differently in the same spread on a different night. Position names
 * are drawn from the app's own knowledge layer (`progression_systems`, `number_meanings`)
 * so a spread speaks in the same register as the card pages.
 */

export type SpreadId = "draw" | "journey" | "mirror" | "house" | "celtic";

export type SpreadPosition = {
  label: string;
  question: string;
};

export type Spread = {
  id: SpreadId;
  name: string;
  note: string;
  positions: SpreadPosition[];
};

export const SPREADS: Spread[] = [
  {
    id: "draw",
    name: "The Draw",
    note: "One card, one question. The oldest way to use a deck.",
    positions: [{ label: "The matter", question: "What is actually in front of you." }],
  },
  {
    id: "journey",
    name: "The Journey",
    note: "Departure, trial, return — the shape the major arcana already traces.",
    positions: [
      { label: "Departure", question: "What is being left, and what leaving it cost." },
      { label: "Trial", question: "What is met on the road and cannot be walked around." },
      { label: "Return", question: "What comes back changed, and who carries it." },
    ],
  },
  {
    id: "mirror",
    name: "The Mirror",
    note: "Four lenses for psychological and relational inquiry — conscious, shadow, bridge, synthesis.",
    positions: [
      { label: "Surface", question: "What you are consciously presenting or holding." },
      { label: "Shadow", question: "What operates beneath awareness or resists naming." },
      { label: "The Bridge", question: "What connects the two poles without collapsing either." },
      { label: "Integration", question: "What clarity emerges when both sides are seen." },
    ],
  },
  {
    id: "house",
    name: "The House",
    note: "Five rooms. Read the whole layout before reading any single card.",
    positions: [
      { label: "Situation", question: "The room as it stands." },
      { label: "Obstacle", question: "What in it is load-bearing and wrong." },
      { label: "Foundation", question: "What underneath has always been true." },
      { label: "Counsel", question: "What to do that has not been done." },
      { label: "Outcome", question: "What it becomes if nothing else changes." },
    ],
  },
  {
    id: "celtic",
    name: "Celtic Cross",
    note: "Ten-card classical architecture — a six-card cruciform heart flanked by a four-card staff of trajectory.",
    positions: [
      { label: "Present", question: "The heart of the matter right now." },
      { label: "Crossing", question: "The force intersecting or challenging the center." },
      { label: "Foundation", question: "The deep root and unstated origin beneath the situation." },
      { label: "Recent Past", question: "What is receding yet still echoing into today." },
      { label: "Crown", question: "The highest aim, ideal, or conscious horizon above." },
      { label: "Near Future", question: "What approaches immediately on the current vector." },
      { label: "Self", question: "Your stance, agency, and inner posture in the matter." },
      { label: "Environment", question: "External currents, allies, and surrounding pressures." },
      { label: "Hopes & Fears", question: "The hidden wish intertwined with the quiet dread." },
      { label: "Resolution", question: "The culminating trajectory if all forces run their course." },
    ],
  },
];

export const DEFAULT_SPREAD_ID: SpreadId = "journey";

export function getSpread(id: string | null | undefined): Spread {
  const found = SPREADS.find((s) => s.id === id);
  return found ?? SPREADS.find((s) => s.id === DEFAULT_SPREAD_ID) ?? SPREADS[0];
}
