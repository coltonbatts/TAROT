import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ReadingCard } from "../components/ReadingCard";
import { getResolvedRelationshipGroups, type TarotCard } from "../lib/tarot";
import {
  drawReading,
  isSpreadId,
  normalizeSeed,
  randomSeed,
  readingQuery,
  todaySeed,
  type DrawnCard,
} from "../lib/deck/reading";
import { DEFAULT_SPREAD_ID, SPREADS, getSpread, type SpreadId } from "../lib/deck/spreads";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

const JOURNAL_KEY = "tarot.journal.v1";

type SavedReading = {
  id: string;
  savedAt: string;
  seed: number;
  spreadId: SpreadId;
  spreadName: string;
  reversed: boolean;
  question: string;
  cards: string[];
};

function loadJournal(): SavedReading[] {
  try {
    const raw = window.localStorage.getItem(JOURNAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistJournal(entries: SavedReading[]) {
  try {
    window.localStorage.setItem(JOURNAL_KEY, JSON.stringify(entries.slice(0, 25)));
  } catch {
    /* ignore storage quota errors */
  }
}

function sharedKeywords(drawn: DrawnCard[]): string[] {
  if (drawn.length < 2) return [];
  const sets = drawn.map((d) => new Set(d.keywords.map((k) => k.toLowerCase())));
  const [first, ...rest] = sets;
  return [...first].filter((k) => rest.every((s) => s.has(k))).sort();
}

function sharedElement(drawn: DrawnCard[]): string | null {
  const els = drawn
    .map((d) => d.card.knowledgeMetadata?.element?.trim())
    .filter(Boolean) as string[];
  if (els.length !== drawn.length || els.length === 0) return null;
  const unique = new Set(els.map((e) => e.toLowerCase()));
  return unique.size === 1 ? els[0] : null;
}

type Chain = { from: TarotCard; to: TarotCard; kind: string };

function relationshipChains(drawn: DrawnCard[]): Chain[] {
  const out: Chain[] = [];
  for (const a of drawn) {
    const groups = getResolvedRelationshipGroups(a.card);
    for (const b of drawn) {
      if (a.card.slug === b.card.slug) continue;
      const kind = (
        [
          ["similar", groups.similar],
          ["contrasting", groups.contrasting],
          ["the card before", groups.previous],
          ["the card after", groups.next],
        ] as const
      ).find(([, list]) => list.some((c) => c.slug === b.card.slug))?.[0];
      if (kind) out.push({ from: a.card, to: b.card, kind });
    }
  }
  return out;
}

export function ReadingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const reducedMotion = usePrefersReducedMotion();

  const rawSpread = searchParams.get("spread");
  const spreadId: SpreadId = isSpreadId(rawSpread) ? rawSpread : DEFAULT_SPREAD_ID;
  const reversed = searchParams.get("rev") === "1";
  const seed = normalizeSeed(searchParams.get("s"), todaySeed());
  const spread = getSpread(spreadId);

  const theReading = useMemo(
    () => drawReading(seed, spreadId, reversed),
    [seed, spreadId, reversed],
  );

  const [revealedIndices, setRevealedIndices] = useState<number[]>([]);
  const [question, setQuestion] = useState("");
  const [copied, setCopied] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [journal, setJournal] = useState<SavedReading[]>(() =>
    typeof window !== "undefined" ? loadJournal() : [],
  );

  // Adopt today's seed in the URL on a seedless visit.
  useEffect(() => {
    if (searchParams.get("s")) return;
    const next = new URLSearchParams(searchParams);
    next.set("s", String(seed));
    setSearchParams(next, { replace: true });
  }, [searchParams, seed, setSearchParams]);

  // Reset face-down state when deal parameters change.
  useEffect(() => {
    setRevealedIndices([]);
    setSavedFeedback(false);
  }, [seed, spreadId, reversed]);

  useEffect(() => {
    document.title = "Reading · Tarot";
  }, []);

  const setParam = useCallback(
    (key: string, value: string | null, replace = false) => {
      const next = new URLSearchParams(searchParams);
      if (value === null) next.delete(key);
      else next.set(key, value);
      setSearchParams(next, { replace });
    },
    [searchParams, setSearchParams],
  );

  const deal = useCallback(() => {
    setParam("s", String(randomSeed()));
  }, [setParam]);

  const totalCards = theReading.drawn.length;
  const allRevealed = revealedIndices.length === totalCards && totalCards > 0;

  const toggleCard = useCallback((idx: number) => {
    setRevealedIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx],
    );
  }, []);

  const toggleRevealAll = useCallback(() => {
    setRevealedIndices((prev) =>
      prev.length === totalCards ? [] : Array.from({ length: totalCards }, (_, i) => i),
    );
  }, [totalCards]);

  const permalink = useMemo(() => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/reading?${readingQuery(seed, spreadId, reversed)}`;
  }, [seed, spreadId, reversed]);

  const copyPermalink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(permalink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }, [permalink]);

  const saveToJournal = useCallback(() => {
    const entry: SavedReading = {
      id: `${seed}-${spreadId}-${reversed ? "r" : "u"}-${Date.now()}`,
      savedAt: new Date().toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      seed,
      spreadId,
      spreadName: spread.name,
      reversed,
      question: question.trim(),
      cards: theReading.drawn.map(
        (d) => `${d.card.name}${d.orientation === "reversed" ? " (rev)" : ""}`,
      ),
    };
    const next = [entry, ...journal.filter((j) => !(j.seed === seed && j.spreadId === spreadId && j.reversed === reversed))];
    setJournal(next);
    persistJournal(next);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
  }, [journal, question, reversed, seed, spread.name, spreadId, theReading.drawn]);

  const deleteJournalEntry = useCallback(
    (id: string) => {
      const next = journal.filter((j) => j.id !== id);
      setJournal(next);
      persistJournal(next);
    },
    [journal],
  );

  const compareHref = useMemo(() => {
    const q = new URLSearchParams();
    for (const d of theReading.drawn) q.append("c", d.card.slug);
    return `/compare?${q.toString()}`;
  }, [theReading.drawn]);

  const reversedCount = theReading.drawn.filter((d) => d.orientation === "reversed").length;
  const element = sharedElement(theReading.drawn);
  const common = sharedKeywords(theReading.drawn);
  const chains = relationshipChains(theReading.drawn);

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-28 pt-8 sm:px-6 lg:px-8">
      {/* Header & Controls */}
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="space-y-2">
          <p className="font-mono text-[10px] uppercase tracking-label text-ochre/90">
            Deterministic Reading Table
          </p>
          <h1 className="font-display text-[clamp(1.85rem,4vw,2.75rem)] font-medium leading-tight tracking-tight text-bone">
            {spread.name}
          </h1>
          <p className="font-body text-sm italic text-muted sm:text-base">{spread.note}</p>
        </div>

        {/* Spread tabs + Focus question */}
        <div className="border border-line bg-panel p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 pb-4">
            <div className="flex flex-wrap gap-1" role="group" aria-label="Choose a spread">
              {SPREADS.map((s) => {
                const active = s.id === spread.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setParam("spread", s.id, true)}
                    className={[
                      "border px-3 py-1.5 font-mono text-[10px] uppercase tracking-archive transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ochre",
                      active
                        ? "border-ochre/60 bg-inset text-bone"
                        : "border-transparent text-muted hover:border-line hover:text-bone",
                    ].join(" ")}
                  >
                    {s.name}
                    <span className="ml-1.5 text-faint tabular-nums">{s.positions.length}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={reversed}
                onClick={() => setParam("rev", reversed ? null : "1", true)}
                className={[
                  "border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-archive transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong",
                  reversed
                    ? "border-blood bg-blood/30 text-bone"
                    : "border-line bg-void text-muted hover:border-line-strong hover:text-bone",
                ].join(" ")}
              >
                Reversals {reversed ? "On" : "Off"}
              </button>
              <button
                type="button"
                aria-pressed={allRevealed}
                onClick={toggleRevealAll}
                className="border border-line bg-void px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-archive text-muted transition-colors hover:border-line-strong hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
              >
                {allRevealed ? "Cover all" : "Reveal all"}
              </button>
              <button
                type="button"
                onClick={deal}
                className="border border-ochre/60 bg-blood/30 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-archive text-bone transition-colors hover:border-ochre hover:bg-blood/45 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ochre"
              >
                Deal again
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex min-w-0 flex-1 items-center gap-2 border-b border-line/60 pb-1.5 focus-within:border-ochre/70">
              <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-faint">
                Question
              </span>
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Optional intention for this deal…"
                className="min-w-0 flex-1 bg-transparent font-body text-sm text-bone outline-none placeholder:text-faint/80"
              />
            </label>

            <p className="shrink-0 font-mono text-[10px] uppercase tabular-nums tracking-wider text-muted">
              Deal #{seed} · {revealedIndices.length}/{totalCards} revealed
              {allRevealed && reversedCount ? ` · ${reversedCount} reversed` : ""}
            </p>
          </div>
        </div>
      </div>

      {/* The Table */}
      <section aria-label="Dealt cards" className="mt-10">
        {spread.positions.length === 5 ? (
          /* Spatial House layout: 3 foundation/room cards on top, 2 counsel/outcome cards centered below */
          <div className="mx-auto max-w-5xl space-y-12">
            <div className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-3">
              {theReading.drawn.slice(0, 3).map((d, i) => (
                <ReadingCard
                  key={`${d.card.slug}-${i}`}
                  ordinal={i + 1}
                  label={d.label}
                  question={d.question}
                  card={d.card}
                  orientation={d.orientation}
                  keywords={d.keywords}
                  reading={d.reading}
                  reducedMotion={reducedMotion}
                  isFace={revealedIndices.includes(i)}
                  onToggle={() => toggleCard(i)}
                />
              ))}
            </div>
            <div className="mx-auto grid max-w-3xl grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2">
              {theReading.drawn.slice(3, 5).map((d, idx) => {
                const i = idx + 3;
                return (
                  <ReadingCard
                    key={`${d.card.slug}-${i}`}
                    ordinal={i + 1}
                    label={d.label}
                    question={d.question}
                    card={d.card}
                    orientation={d.orientation}
                    keywords={d.keywords}
                    reading={d.reading}
                    reducedMotion={reducedMotion}
                    isFace={revealedIndices.includes(i)}
                    onToggle={() => toggleCard(i)}
                  />
                );
              })}
            </div>
          </div>
        ) : (
          <div
            className={[
              "grid gap-x-8 gap-y-12",
              spread.positions.length === 1
                ? "mx-auto max-w-[300px] grid-cols-1"
                : "mx-auto max-w-4xl grid-cols-1 sm:grid-cols-3",
            ].join(" ")}
          >
            {theReading.drawn.map((d, i) => (
              <ReadingCard
                key={`${d.card.slug}-${i}`}
                ordinal={i + 1}
                label={d.label}
                question={d.question}
                card={d.card}
                orientation={d.orientation}
                keywords={d.keywords}
                reading={d.reading}
                reducedMotion={reducedMotion}
                isFace={revealedIndices.includes(i)}
                onToggle={() => toggleCard(i)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Synthesis — gated until all cards are revealed (no spoilers!) */}
      <div className="mx-auto mt-16 max-w-4xl space-y-8">
        <section className="border border-line bg-panel p-6 sm:p-8" aria-label="Layout synthesis">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-mono text-[10px] uppercase tracking-label text-ochre/90">
              The Layout
            </h2>
            {allRevealed ? (
              <div className="flex flex-wrap items-center gap-2">
                {theReading.drawn.length >= 2 ? (
                  <Link
                    to={compareHref}
                    className="border border-line bg-inset px-2.5 py-1 font-mono text-[10px] uppercase tracking-archive text-muted transition hover:border-line-strong hover:text-bone"
                  >
                    Compare spread →
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={saveToJournal}
                  className="border border-line bg-inset px-2.5 py-1 font-mono text-[10px] uppercase tracking-archive text-bone transition hover:border-ochre/60"
                >
                  {savedFeedback ? "Saved ✓" : "Save to journal"}
                </button>
              </div>
            ) : null}
          </div>

          {allRevealed ? (
            <div className="mt-5 space-y-4 border-t border-line/70 pt-5 text-sm leading-relaxed text-muted">
              {chains.length ? (
                <ul className="space-y-1.5">
                  {chains.map((c) => (
                    <li key={`${c.from.slug}-${c.to.slug}-${c.kind}`} className="text-bone">
                      {c.from.name} <span className="text-faint">— {c.kind} —</span> {c.to.name}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>
                  No card in this layout is a stated relative of another. Read the spread by
                  position alone.
                </p>
              )}

              {element ? (
                <p>
                  Every card here sits in{" "}
                  <span className="text-bone">{element.toLowerCase()}</span>.
                </p>
              ) : null}

              {common.length ? (
                <p>
                  Shared across the deal:{" "}
                  <span className="text-bone">{common.slice(0, 6).join(", ")}</span>.
                </p>
              ) : null}

              <p className="text-faint">
                {reversedCount === 0
                  ? "Nothing came up reversed."
                  : `${reversedCount} of ${theReading.drawn.length} came up reversed — read the block against the card, not instead of it.`}
              </p>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-line/70 pt-4">
              <p className="text-sm text-muted">
                Reveal all {totalCards} {totalCards === 1 ? "card" : "cards"} to unlock the layout
                synthesis without spoilers.
              </p>
              <button
                type="button"
                onClick={toggleRevealAll}
                className="border border-line bg-inset px-3 py-1.5 font-mono text-[10px] uppercase tracking-archive text-bone transition hover:border-ochre/60"
              >
                Reveal all
              </button>
            </div>
          )}
        </section>

        {/* Permalink */}
        <section className="border border-line bg-panel/60 p-5 sm:p-6" aria-label="Deal permalink">
          <p className="font-mono text-[10px] uppercase tracking-label text-faint">
            Reproducible Deal Address
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <code className="min-w-0 flex-1 break-all border border-line/60 bg-void px-3 py-2 font-mono text-[11px] text-muted">
              {permalink}
            </code>
            <button
              type="button"
              onClick={copyPermalink}
              className="border border-line bg-inset px-3 py-2 font-mono text-[10px] uppercase tracking-archive text-bone transition hover:border-ochre/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
            >
              {copied ? "Copied ✓" : "Copy link"}
            </button>
          </div>
          <p className="mt-2.5 text-xs text-faint">
            Same address, same cards. Every deal is deterministic from its seed.
          </p>
        </section>

        {/* Saved Journal */}
        {journal.length > 0 ? (
          <section className="border border-line bg-panel/60 p-5 sm:p-6" aria-label="Saved readings">
            <div className="flex items-baseline justify-between">
              <h2 className="font-mono text-[10px] uppercase tracking-label text-ochre/90">
                Saved Readings
              </h2>
              <span className="font-mono text-[10px] tabular-nums text-faint">
                {journal.length} saved locally
              </span>
            </div>

            <ul className="mt-4 divide-y divide-line/60 border-t border-line/60">
              {journal.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <Link
                        to={`/reading?${readingQuery(entry.seed, entry.spreadId, entry.reversed)}`}
                        className="font-display text-base text-bone underline decoration-line underline-offset-4 hover:text-bone-50"
                      >
                        {entry.spreadName}
                      </Link>
                      <span className="font-mono text-[10px] text-faint">
                        {entry.savedAt} · #{entry.seed}
                      </span>
                    </div>
                    {entry.question ? (
                      <p className="font-body text-sm italic text-bone/80">
                        &ldquo;{entry.question}&rdquo;
                      </p>
                    ) : null}
                    <p className="font-mono text-[11px] text-muted">{entry.cards.join(" · ")}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteJournalEntry(entry.id)}
                    aria-label={`Remove saved ${entry.spreadName} reading`}
                    className="border border-line px-2 py-1 font-mono text-[10px] text-faint transition hover:border-line-strong hover:text-bone"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
