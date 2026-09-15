import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ReadingCard } from "../components/ReadingCard";
import {
  getResolvedRelationshipGroups,
  type TarotCard,
  type TarotOrientation,
} from "../lib/tarot";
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

/**
 * A reading is a deterministic deal: the seed lives in the URL, so the same address
 * always lays the same cards. Fresh visitors get today's seed unless they ask for a
 * random one.
 */

function sharedKeywords(drawn: DrawnCard[]): string[] {
  if (drawn.length < 2) return [];
  const sets = drawn.map((d) => new Set(d.keywords.map((k) => k.toLowerCase())));
  const [first, ...rest] = sets;
  return [...first].filter((k) => rest.every((s) => s.has(k))).sort();
}

function sharedElement(drawn: DrawnCard[]): string | null {
  const els = drawn.map((d) => d.card.knowledgeMetadata?.element?.trim()).filter(Boolean) as string[];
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

  const theReading = useMemo(() => drawReading(seed, spreadId, reversed), [seed, spreadId, reversed]);

  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  // A seedless visit adopts today's seed in the address bar, so refresh and back stay put.
  useEffect(() => {
    if (searchParams.get("s")) return;
    const next = new URLSearchParams(searchParams);
    next.set("s", String(seed));
    setSearchParams(next, { replace: true });
  }, [searchParams, seed, setSearchParams]);

  useEffect(() => {
    setRevealed(false);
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

  const reversedCount = theReading.drawn.filter((d) => d.orientation === "reversed").length;
  const element = sharedElement(theReading.drawn);
  const common = sharedKeywords(theReading.drawn);
  const chains = relationshipChains(theReading.drawn);

  return (
    <div className="min-h-screen bg-void text-bone">
      <header className="border-b border-line px-4 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-[1920px]">
          <div className="flex justify-center pt-9 pb-2 sm:pt-11 sm:pb-3">
            <h1 className="text-center font-wordmark text-[clamp(1.75rem,5vw,3rem)] uppercase tracking-archive">
              Reading
            </h1>
          </div>
          <nav
            aria-label="Site"
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 border-t border-line/60 py-5"
          >
            <Link
              to="/"
              className="font-mono text-sm text-muted transition duration-300 hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
            >
              Library
            </Link>
            <Link
              to="/compare"
              className="font-mono text-sm text-muted transition duration-300 hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
            >
              Compare
            </Link>
            <Link
              to="/system"
              className="font-mono text-sm text-muted transition duration-300 hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
            >
              Study
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto w-full max-w-[1400px] px-4 py-10 sm:px-6 lg:px-8">
        {/* Controls */}
        <div className="mx-auto max-w-3xl">
          <div className="flex flex-wrap border-b border-line" role="group" aria-label="Choose a spread">
            {SPREADS.map((s) => {
              const active = s.id === spread.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setParam("spread", s.id, true)}
                  className={[
                    "-mb-px border-b-2 px-3 py-2 font-mono text-[10px] uppercase tracking-archive transition duration-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong",
                    active
                      ? "border-blood text-bone"
                      : "border-transparent text-muted hover:border-line hover:text-bone",
                  ].join(" ")}
                >
                  {s.name}
                  <span className="ml-1.5 text-faint tabular-nums opacity-70">
                    {s.positions.length}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="mt-3 text-sm italic text-muted">{spread.note}</p>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-line/60 pb-4">
            <p className="font-mono text-[10px] uppercase tabular-nums tracking-wider text-muted">
              Deal {seed}
              {reversedCount ? ` · ${reversedCount} reversed` : ""}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={reversed}
                onClick={() => setParam("rev", reversed ? null : "1", true)}
                className={[
                  "border px-2 py-1 font-mono text-[10px] uppercase tracking-archive transition focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong",
                  reversed
                    ? "border-line-strong bg-blood/25 text-bone"
                    : "border-transparent text-muted hover:border-line hover:text-bone",
                ].join(" ")}
              >
                Reversals
              </button>
              <button
                type="button"
                aria-pressed={revealed}
                onClick={() => setRevealed((v) => !v)}
                className={[
                  "border px-2 py-1 font-mono text-[10px] uppercase tracking-archive transition focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong",
                  revealed
                    ? "border-line-strong bg-blood/25 text-bone"
                    : "border-transparent text-muted hover:border-line hover:text-bone",
                ].join(" ")}
              >
                {revealed ? "Cover all" : "Reveal all"}
              </button>
              <button
                type="button"
                onClick={deal}
                className="border border-line-strong bg-blood/25 px-3 py-1 font-mono text-[10px] uppercase tracking-archive text-bone transition hover:bg-blood/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
              >
                Deal again
              </button>
            </div>
          </div>
        </div>

        {/* The table */}
        <div
          className={[
            "mt-10 grid gap-x-8 gap-y-12",
            spread.positions.length === 1
              ? "mx-auto max-w-[300px] grid-cols-1"
              : spread.positions.length === 3
                ? "mx-auto max-w-4xl grid-cols-1 sm:grid-cols-3"
                : "mx-auto max-w-6xl grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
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
              revealed={revealed}
            />
          ))}
        </div>

        {/* Synthesis — only once the whole layout has been read */}
        <div className="mx-auto mt-16 max-w-3xl">
          <h2 className="font-mono text-[10px] uppercase tracking-archive text-faint">
            The layout
          </h2>
          <div className="mt-4 space-y-4 border-t border-line pt-6 text-sm leading-relaxed text-muted">
            {chains.length ? (
              <ul className="space-y-1.5">
                {chains.map((c) => (
                  <li key={`${c.from.slug}-${c.to.slug}-${c.kind}`} className="text-bone">
                    {c.from.name} <span className="text-faint">— {c.kind} —</span> {c.to.name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-faint">
                No card in this layout is a stated relative of another. The spread is read by
                position alone.
              </p>
            )}

            {element ? <p>Every card here sits in {element.toLowerCase()}.</p> : null}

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

          {/* The address of this deal */}
          <div className="mt-10 border-t border-line pt-6">
            <p className="font-mono text-[10px] uppercase tracking-archive text-faint">
              This deal
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <code className="min-w-0 flex-1 break-all font-mono text-[11px] text-muted">
                {permalink}
              </code>
              <button
                type="button"
                onClick={copyPermalink}
                className="border border-line px-2 py-1 font-mono text-[10px] uppercase tracking-archive text-muted transition hover:border-line-strong hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="mt-3 text-xs text-faint">
              Same address, same cards. Every deal is reproducible from the seed — nothing here is
              random twice.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
