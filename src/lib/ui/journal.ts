import type { SpreadId } from "../deck/spreads";

const JOURNAL_KEY = "tarot.journal.v1";

export type SavedReading = {
  id: string;
  savedAt: string;
  seed: number;
  spreadId: SpreadId;
  spreadName: string;
  reversed: boolean;
  question: string;
  notes?: string;
  cards: string[];
  /** Cards from the visitor's own deck, as they appear in the link. */
  mine?: string;
};

export function loadJournal(): SavedReading[] {
  try {
    const raw = window.localStorage.getItem(JOURNAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** False when the browser refused to store it (private browsing, or out of room). */
export function persistJournal(entries: SavedReading[]): boolean {
  try {
    window.localStorage.setItem(JOURNAL_KEY, JSON.stringify(entries.slice(0, 40)));
    return true;
  } catch {
    return false;
  }
}

export function savedToday(): string {
  return new Date().toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Put a reading at the top, replacing an earlier save of the same one. */
export function addToJournal(entry: SavedReading, journal: SavedReading[]): SavedReading[] {
  const same = (j: SavedReading) =>
    entry.mine !== undefined
      ? // The same card can turn up on another night, so only replace today's.
        j.mine === entry.mine && j.spreadId === entry.spreadId && j.savedAt === entry.savedAt
      : j.mine === undefined &&
        j.seed === entry.seed &&
        j.spreadId === entry.spreadId &&
        j.reversed === entry.reversed;
  return [entry, ...journal.filter((j) => !same(j))];
}
