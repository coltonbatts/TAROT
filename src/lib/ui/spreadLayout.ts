import type { SpreadId } from "../deck/spreads";

/**
 * Where each card sits on the table, measured in card widths from the top-left corner.
 * Order matches `spread.positions`. Used for both the table and the spread pictures.
 */
export type CardSpot = { x: number; y: number; turned?: boolean };
export type SpreadLayout = { width: number; height: number; spots: CardSpot[] };

/** Card height, in card widths. */
export const CARD_H = 1 / 0.585;

const G = 0.2;
const across = (n: number, y = 0, offset = 0): CardSpot[] =>
  Array.from({ length: n }, (_, i) => ({ x: offset + i * (1 + G), y }));

const ROW = CARD_H + 0.42;
const STEP = CARD_H + 0.14;

export const SPREAD_LAYOUTS: Record<SpreadId, SpreadLayout> = {
  draw: { width: 1, height: CARD_H, spots: across(1) },
  journey: { width: 3 + 2 * G, height: CARD_H, spots: across(3) },
  mirror: { width: 4 + 3 * G, height: CARD_H, spots: across(4) },
  house: {
    width: 3 + 2 * G,
    height: ROW + CARD_H,
    spots: [...across(3), ...across(2, ROW, (1 + G) / 2)],
  },
  celtic: {
    width: 5.1,
    height: STEP * 3 + CARD_H,
    spots: [
      { x: 1.4, y: STEP * 1.5 },
      { x: 1.4, y: STEP * 1.5, turned: true },
      { x: 1.4, y: STEP * 2.5 },
      { x: 0, y: STEP * 1.5 },
      { x: 1.4, y: STEP * 0.5 },
      { x: 2.8, y: STEP * 1.5 },
      { x: 4.1, y: STEP * 3 },
      { x: 4.1, y: STEP * 2 },
      { x: 4.1, y: STEP },
      { x: 4.1, y: 0 },
    ],
  },
};

/** Four across is too small on a phone, so The Mirror becomes two by two. */
export const MIRROR_NARROW: SpreadLayout = {
  width: 2 + G,
  height: ROW + CARD_H,
  spots: [...across(2), ...across(2, ROW)],
};
