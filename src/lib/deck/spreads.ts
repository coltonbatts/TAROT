/**
 * Spreads for the reading table.
 *
 * A position is a question. The card answers the question it was dealt into, which is why
 * the same card reads differently in the same spread on a different night. Position names
 * are drawn from the app's own knowledge layer (`progression_systems`, `number_meanings`)
 * so a spread speaks in the same register as the card pages.
 */

export type SpreadId = "draw" | "journey" | "house";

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
];

export const DEFAULT_SPREAD_ID: SpreadId = "journey";

export function getSpread(id: string | null | undefined): Spread {
  const found = SPREADS.find((s) => s.id === id);
  return found ?? SPREADS.find((s) => s.id === DEFAULT_SPREAD_ID) ?? SPREADS[0];
}
