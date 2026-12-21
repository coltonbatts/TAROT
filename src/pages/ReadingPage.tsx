import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ReadingCard } from "../components/ReadingCard";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { soundscape } from "../lib/audio/soundscape";
import {
  drawReading,
  hashSeedPhrase,
  isSpreadId,
  normalizeSeed,
  randomSeed,
  readingQuery,
  todaySeed,
} from "../lib/deck/reading";
import { DEFAULT_SPREAD_ID, SPREADS, getSpread, type SpreadId } from "../lib/deck/spreads";
import { formatReadingAsMarkdown, synthesizeReading } from "../lib/deck/synthesis";
import { ELEMENT_THEMES, applyAmbientAura } from "../lib/tarot";

const JOURNAL_KEY = "tarot.journal.v1";

type SavedReading = {
  id: string;
  savedAt: string;
  seed: number;
  spreadId: SpreadId;
  spreadName: string;
  reversed: boolean;
  question: string;
  notes?: string;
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
    window.localStorage.setItem(JOURNAL_KEY, JSON.stringify(entries.slice(0, 40)));
  } catch {
    /* ignore storage quota errors */
  }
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

  const synthesis = useMemo(() => synthesizeReading(theReading.drawn), [theReading.drawn]);

  const [revealedIndices, setRevealedIndices] = useState<number[]>([]);
  const [question, setQuestion] = useState("");
  const [reflectionNotes, setReflectionNotes] = useState("");
  const [seedPhrase, setSeedPhrase] = useState("");
  const [copied, setCopied] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);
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
    document.title = `${spread.name} · Reading · Tarot`;
  }, [spread.name]);

  const totalCards = theReading.drawn.length;
  const allRevealed = revealedIndices.length === totalCards && totalCards > 0;

  // Shift ambient elemental aura once spread is revealed
  useEffect(() => {
    if (allRevealed && synthesis.dominantElement) {
      applyAmbientAura(synthesis.dominantElement);
    } else {
      applyAmbientAura("default");
    }
    return () => applyAmbientAura("default");
  }, [allRevealed, synthesis.dominantElement]);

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
    soundscape.playDeal();
    setParam("s", String(randomSeed()));
  }, [setParam]);

  const applySeedPhrase = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!seedPhrase.trim()) return;
      soundscape.playDeal();
      const hashed = hashSeedPhrase(seedPhrase);
      setParam("s", String(hashed));
      if (!question.trim() && !/^\d+$/.test(seedPhrase.trim())) {
        setQuestion(seedPhrase.trim());
      }
      setSeedPhrase("");
    },
    [question, seedPhrase, setParam],
  );

  const toggleCard = useCallback(
    (idx: number) => {
      setRevealedIndices((prev) => {
        const already = prev.includes(idx);
        if (!already) {
          const card = theReading.drawn[idx]?.card;
          soundscape.playCardFlip(card?.arcana === "major");
        } else {
          soundscape.playTick();
        }
        return already ? prev.filter((i) => i !== idx) : [...prev, idx];
      });
    },
    [theReading.drawn],
  );

  const toggleRevealAll = useCallback(() => {
    setRevealedIndices((prev) => {
      const opening = prev.length !== totalCards;
      if (opening) soundscape.playDeal();
      else soundscape.playTick();
      return opening ? Array.from({ length: totalCards }, (_, i) => i) : [];
    });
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

  const copyMarkdown = useCallback(async () => {
    const md = formatReadingAsMarkdown({
      reading: theReading,
      synthesis,
      question,
      notes: reflectionNotes,
      permalink,
    });
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMd(true);
      window.setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      setCopiedMd(false);
    }
  }, [permalink, question, reflectionNotes, synthesis, theReading]);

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
      notes: reflectionNotes.trim() || undefined,
      cards: theReading.drawn.map(
        (d) => `${d.card.name}${d.orientation === "reversed" ? " (rev)" : ""}`,
      ),
    };
    const next = [
      entry,
      ...journal.filter(
        (j) => !(j.seed === seed && j.spreadId === spreadId && j.reversed === reversed),
      ),
    ];
    setJournal(next);
    persistJournal(next);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
  }, [journal, question, reflectionNotes, reversed, seed, spread.name, spreadId, theReading.drawn]);

  const deleteJournalEntry = useCallback(
    (id: string) => {
      const next = journal.filter((j) => j.id !== id);
      setJournal(next);
      persistJournal(next);
    },
    [journal],
  );

  const exportJournalJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(journal, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tarot-journal-${todaySeed()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [journal]);

  const compareHref = useMemo(() => {
    const q = new URLSearchParams();
    for (const d of theReading.drawn.slice(0, 6)) {
      q.append("c", d.orientation === "reversed" ? `${d.card.slug}:r` : d.card.slug);
    }
    return `/compare?${q.toString()}`;
  }, [theReading.drawn]);

  const renderCard = (i: number, compact = false) => {
    const d = theReading.drawn[i]!;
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
        compact={compact}
        onToggle={() => toggleCard(i)}
      />
    );
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-8 sm:px-6 lg:px-8">
      {/* Header & Controls */}
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-label text-ochre/90">
              Deterministic Reading Table · Golden Dawn Synthesis
            </p>
            <h1 className="font-display text-[clamp(1.85rem,4vw,2.75rem)] font-medium leading-tight tracking-tight text-bone">
              {spread.name}
            </h1>
            <p className="font-body text-sm italic text-muted sm:text-base">{spread.note}</p>
          </div>

          <button
            type="button"
            onClick={() => {
              soundscape.playTick();
              setParam("s", String(todaySeed()));
            }}
            className="self-start border border-line bg-panel px-3 py-1.5 font-mono text-[10px] uppercase tracking-archive text-muted transition hover:border-ochre/60 hover:text-bone sm:self-auto"
          >
            Today&apos;s Seed (#{todaySeed()})
          </button>
        </div>

        {/* Spread tabs + Focus question + Deterministic Phrase Hash */}
        <div className="obsidian-panel space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 pb-4">
            <div className="flex flex-wrap gap-1" role="group" aria-label="Choose a spread">
              {SPREADS.map((s) => {
                const active = s.id === spread.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      soundscape.playTick();
                      setParam("spread", s.id, true);
                    }}
                    className={[
                      "border px-3 py-1.5 font-mono text-[10px] uppercase tracking-archive transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ochre",
                      active
                        ? "border-ochre/65 bg-inset text-bone"
                        : "border-transparent text-muted hover:border-line hover:text-bone",
                    ].join(" ")}
                  >
                    {s.name}
                    <span className="ml-1.5 tabular-nums text-faint">{s.positions.length}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={reversed}
                onClick={() => {
                  soundscape.playTick();
                  setParam("rev", reversed ? null : "1", true);
                }}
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
                className="border border-ochre/65 bg-blood/30 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-archive text-bone transition-colors hover:border-ochre hover:bg-blood/45 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ochre"
              >
                Deal again
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="flex min-w-0 items-center gap-2 border-b border-line/60 pb-1.5 focus-within:border-ochre/70">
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

            <form
              onSubmit={applySeedPhrase}
              className="flex min-w-0 items-center gap-2 border-b border-line/60 pb-1.5 focus-within:border-ochre/70"
            >
              <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-faint">
                Seed Phrase
              </span>
              <input
                type="text"
                value={seedPhrase}
                onChange={(e) => setSeedPhrase(e.target.value)}
                placeholder="Hash any word or number into a seed…"
                className="min-w-0 flex-1 bg-transparent font-mono text-xs text-bone outline-none placeholder:text-faint/80"
              />
              <button
                type="submit"
                disabled={!seedPhrase.trim()}
                className="shrink-0 border border-line bg-void px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-ochre transition hover:border-ochre disabled:opacity-30"
              >
                Hash
              </button>
            </form>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 font-mono text-[10px] uppercase tabular-nums tracking-wider text-muted">
            <span>
              Deal #{seed} · {revealedIndices.length}/{totalCards} revealed
            </span>
            {allRevealed ? (
              <span className="text-ochre/90">
                {synthesis.majorCount} Major · {synthesis.minorCount} Minor
                {synthesis.reversedCount ? ` · ${synthesis.reversedCount} Reversed` : ""}
              </span>
            ) : (
              <span className="text-faint">Reveal all cards to unlock synthesis telemetry</span>
            )}
          </div>
        </div>
      </div>

      {/* The Table */}
      <section aria-label="Dealt cards" className="mt-10">
        {spreadId === "celtic" ? (
          /* Authentic 10-card Celtic Cross: 6-card Cruciform Heart + 4-card Staff */
          <div className="mx-auto grid max-w-[1380px] grid-cols-1 gap-12 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-4">
              <p className="font-mono text-[10px] uppercase tracking-label text-faint">
                I. The Cruciform Heart (Positions 01–06)
              </p>
              <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((idx) => renderCard(idx, true))}
              </div>
            </div>

            <div className="space-y-4 border-t border-line pt-8 xl:border-l xl:border-t-0 xl:pl-8 xl:pt-0">
              <p className="font-mono text-[10px] uppercase tracking-label text-faint">
                II. The Staff of Trajectory (Positions 07–10)
              </p>
              <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-1">
                {[9, 8, 7, 6].map((idx) => renderCard(idx, true))}
              </div>
            </div>
          </div>
        ) : spreadId === "house" ? (
          /* Spatial House layout: 3 on top, 2 centered below */
          <div className="mx-auto max-w-5xl space-y-12">
            <div className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-3">
              {[0, 1, 2].map((i) => renderCard(i))}
            </div>
            <div className="mx-auto grid max-w-3xl grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2">
              {[3, 4].map((i) => renderCard(i))}
            </div>
          </div>
        ) : spreadId === "mirror" ? (
          /* 4-card Symmetrical Mirror */
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => renderCard(i))}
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
            {theReading.drawn.map((_, i) => renderCard(i))}
          </div>
        )}
      </section>

      {/* Synthesis Telemetry — gated until all cards are revealed */}
      <div className="mx-auto mt-16 max-w-5xl space-y-8">
        <section className="obsidian-panel p-6 sm:p-8" aria-label="Layout synthesis">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-mono text-[10px] uppercase tracking-label text-ochre/90">
                Layout Synthesis &amp; Elemental Telemetry
              </h2>
            </div>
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
                  onClick={copyMarkdown}
                  className="border border-line bg-inset px-2.5 py-1 font-mono text-[10px] uppercase tracking-archive text-muted transition hover:border-ochre/60 hover:text-bone"
                >
                  {copiedMd ? "Markdown copied ✓" : "Copy Markdown"}
                </button>
                <button
                  type="button"
                  onClick={saveToJournal}
                  className="border border-ochre/60 bg-blood/25 px-3 py-1 font-mono text-[10px] uppercase tracking-archive text-bone transition hover:border-ochre hover:bg-blood/40"
                >
                  {savedFeedback ? "Saved ✓" : "Save to journal"}
                </button>
              </div>
            ) : null}
          </div>

          {allRevealed ? (
            <div className="mt-6 space-y-7 border-t border-line/70 pt-6">
              {/* Elemental Balance Telemetry Bar */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-faint">
                    Elemental Balance
                  </p>
                  <div className="flex flex-wrap gap-3 font-mono text-[10px]">
                    {synthesis.elementCounts.map((item) => {
                      const theme = ELEMENT_THEMES[item.element];
                      return (
                        <span
                          key={item.element}
                          className={item.count > 0 ? theme.textClass : "text-faint/60"}
                        >
                          {theme.sigil} {theme.label} {item.count}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="flex h-2 w-full overflow-hidden border border-line/70 bg-void">
                  {synthesis.elementCounts.map((item) => {
                    if (item.count === 0) return null;
                    const theme = ELEMENT_THEMES[item.element];
                    return (
                      <div
                        key={item.element}
                        style={{
                          width: `${(item.ratio * 100).toFixed(1)}%`,
                          backgroundColor: theme.accent,
                        }}
                        title={`${theme.label}: ${item.count}`}
                        className="h-full transition-all duration-700"
                      />
                    );
                  })}
                </div>
              </div>

              {/* Structural Insights */}
              {synthesis.insights.length > 0 ? (
                <ul className="space-y-2.5 text-sm leading-relaxed text-bone/90">
                  {synthesis.insights.map((line) => (
                    <li key={line} className="flex gap-2.5">
                      <span className="mt-0.5 text-ochre" aria-hidden>
                        ✦
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              {/* Adjacent Golden Dawn Elemental Dignities */}
              {synthesis.adjacentDignities.length > 0 ? (
                <div className="space-y-3 border-t border-line/60 pt-5">
                  <p className="font-mono text-[10px] uppercase tracking-label text-faint">
                    Neighboring Elemental Dignities
                  </p>
                  <div className="grid gap-3 md:grid-cols-2">
                    {synthesis.adjacentDignities.map((pair) => {
                      const badgeClass =
                        pair.dignity.relation === "friendly" ||
                        pair.dignity.relation === "reinforced"
                          ? "border-ochre/50 bg-ochre/10 text-ochre"
                          : pair.dignity.relation === "weakening"
                            ? "border-blood/70 bg-blood/20 text-bone"
                            : "border-line bg-void text-muted";
                      return (
                        <div
                          key={`${pair.leftIndex}-${pair.rightIndex}`}
                          className="border border-line/70 bg-void/60 p-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-mono text-[11px] text-bone">
                              {pair.left.card.name} <span className="text-faint">↔</span>{" "}
                              {pair.right.card.name}
                            </p>
                            <span
                              className={`border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider ${badgeClass}`}
                            >
                              {pair.dignity.label}
                            </span>
                          </div>
                          <p className="mt-1.5 font-body text-xs leading-relaxed text-muted">
                            {pair.dignity.summary}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Recorded Relationship Chains, Number Echoes, Shared Keywords */}
              <div className="grid gap-5 border-t border-line/60 pt-5 md:grid-cols-2">
                <div className="space-y-2">
                  <p className="font-mono text-[10px] uppercase tracking-label text-faint">
                    Recorded Card Relationships
                  </p>
                  {synthesis.relationshipChains.length > 0 ? (
                    <ul className="space-y-1.5 text-sm">
                      {synthesis.relationshipChains.map((c) => (
                        <li
                          key={`${c.from.slug}-${c.to.slug}-${c.kind}`}
                          className="text-bone/90"
                        >
                          {c.from.name} <span className="text-faint">— {c.kind} —</span>{" "}
                          {c.to.name}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted">
                      No direct dataset relatives in this deal — read primarily by position and
                      elemental dignity.
                    </p>
                  )}
                </div>

                <div className="space-y-3">
                  {synthesis.numberEchoes.length > 0 ? (
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-label text-faint">
                        Numerological Echoes
                      </p>
                      <ul className="mt-1.5 space-y-1 text-sm text-bone/90">
                        {synthesis.numberEchoes.map((echo) => (
                          <li key={echo.number}>
                            <span className="text-ochre">{echo.rankLabel}:</span>{" "}
                            {echo.cards.map((c) => c.name).join(" · ")}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {synthesis.sharedKeywords.length > 0 ? (
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-label text-faint">
                        Recurring Keywords
                      </p>
                      <p className="mt-1 font-mono text-xs text-bone/90">
                        {synthesis.sharedKeywords.slice(0, 8).join(" · ")}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Reflection notes before saving to journal */}
              <div className="border-t border-line/60 pt-5">
                <label className="block space-y-2">
                  <span className="font-mono text-[10px] uppercase tracking-label text-faint">
                    Personal Reflection Note (saved locally with journal &amp; Markdown export)
                  </span>
                  <textarea
                    rows={2}
                    value={reflectionNotes}
                    onChange={(e) => setReflectionNotes(e.target.value)}
                    placeholder="Record your intuitive synthesis or observations before saving…"
                    className="w-full border border-line bg-void/70 p-3 font-body text-sm text-bone outline-none placeholder:text-faint/70 focus:border-ochre/65"
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-line/70 pt-4">
              <p className="text-sm text-muted">
                Reveal all {totalCards} {totalCards === 1 ? "card" : "cards"} to unlock the
                Elemental Dignity telemetry and layout synthesis without spoilers.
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
        <section className="obsidian-panel p-5 sm:p-6" aria-label="Deal permalink">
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
          <section className="obsidian-panel p-5 sm:p-6" aria-label="Saved readings">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-baseline gap-3">
                <h2 className="font-mono text-[10px] uppercase tracking-label text-ochre/90">
                  Saved Reading Journal
                </h2>
                <span className="font-mono text-[10px] tabular-nums text-faint">
                  {journal.length} stored locally
                </span>
              </div>
              <button
                type="button"
                onClick={exportJournalJson}
                className="border border-line bg-void px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-muted transition hover:border-ochre/60 hover:text-bone"
              >
                Export JSON
              </button>
            </div>

            <ul className="mt-4 divide-y divide-line/60 border-t border-line/60">
              {journal.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-4"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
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
                      <p className="font-body text-sm italic text-bone/85">
                        &ldquo;{entry.question}&rdquo;
                      </p>
                    ) : null}
                    <p className="font-mono text-[11px] text-muted">{entry.cards.join(" · ")}</p>
                    {entry.notes ? (
                      <p className="border-l-2 border-ochre/40 pl-3 font-body text-xs text-muted">
                        {entry.notes}
                      </p>
                    ) : null}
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
