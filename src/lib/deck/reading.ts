/**
 * Deterministic readings.
 *
 * The shuffle is seeded, so a reading is reproducible: the seed rides in the URL and the
 * same seed deals the same cards forever. A reading you can cite, return to, and hand to
 * someone else as a link — the same discipline as a render with a fixed seed.
 */
import type { TarotCard, TarotOrientation } from "../tarot/types";
import { tarotCards } from "../tarot/normalize";
import { getSpread, type Spread, type SpreadId, DEFAULT_SPREAD_ID } from "./spreads";
import { seededShuffle } from "./shuffle";

const MAX_SEED = 0xffffffff;
/** Independent stream for reversals, so card order and orientation vary separately. */
const REVERSAL_SALT = 0x9e3779b9;

export type DrawnCard = {
  label: string;
  question: string;
  card: TarotCard;
  orientation: TarotOrientation;
  keywords: string[];
  /** One line from the knowledge layer, for the position as dealt. */
  reading: string;
};

export type Reading = {
  seed: number;
  spread: Spread;
  reversals: boolean;
  drawn: DrawnCard[];
};

/** Coerce anything the URL can hold into a stable uint32. */
export function normalizeSeed(raw: string | number | null | undefined, fallback: number): number {
  const n = typeof raw === "number" ? raw : Number.parseInt(String(raw ?? ""), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.abs(Math.trunc(n)) % (MAX_SEED + 1);
}

export function randomSeed(): number {
  return Math.floor(Math.random() * (MAX_SEED + 1));
}

/** Seed for a fresh deal: today's date. Stable for the whole day, changes at midnight. */
export function todaySeed(date = new Date()): number {
  return normalizeSeed(
    date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate(),
    1,
  );
}

export function drawReading(seed: number, spreadId: SpreadId | string, reversals: boolean): Reading {
  const spread = getSpread(spreadId);
  const order = seededShuffle(tarotCards, seed);
  const flipBits = seededShuffle(
    Array.from({ length: tarotCards.length }, (_, i) => i),
    (seed ^ REVERSAL_SALT) >>> 0,
  );

  const drawn = spread.positions.map((position, i) => {
    const card = order[i % order.length];
    const orientation: TarotOrientation =
      reversals && flipBits[i % flipBits.length] % 2 === 0 ? "reversed" : "upright";
    const block = card.meanings[orientation];

    return {
      label: position.label,
      question: position.question,
      card,
      orientation,
      keywords: block.keywords,
      reading: block.summary,
    };
  });

  return { seed, spread, reversals, drawn };
}

/** Query string for a reading — the address of a specific deal. */
export function readingQuery(seed: number, spreadId: SpreadId, reversals: boolean): string {
  const q = new URLSearchParams();
  q.set("s", String(seed));
  q.set("spread", spreadId);
  if (reversals) q.set("rev", "1");
  return q.toString();
}

export function isSpreadId(value: string | null | undefined): value is SpreadId {
  return value === "draw" || value === "journey" || value === "house";
}

export { DEFAULT_SPREAD_ID };
