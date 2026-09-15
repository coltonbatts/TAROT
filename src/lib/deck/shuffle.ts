/**
 * Deterministic shuffle for stable order per seed (LCG + Fisher–Yates).
 *
 * Pure 32-bit integer arithmetic: the same seed deals the same order on any machine, in any
 * browser, forever. Nothing here reads the clock or Math.random.
 *
 * The divisor is 2^32, not 0xffffffff: dividing by 0xffffffff lets the register land on
 * exactly 1.0, which makes `floor(1.0 * (i + 1)) === i + 1` and writes one past the end of
 * the array — the deck grows to 79 with a hole in it. With 2^32 the range is [0, 1) and
 * `j` is always within [0, i].
 */
const FLOAT_DIVISOR = 0x100000000; // 2^32 → next() in [0, 1)

export function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  let s = seed >>> 0;
  const next = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / FLOAT_DIVISOR;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1)); // invariant: 0 <= j <= i
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
