import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { TarotCardImage } from "../components/TarotCardImage";
import {
  filterCards,
  formatCardMetaShort,
  formatReferenceMetaLine,
  getCardBySlug,
  getResolvedRelationshipGroups,
  tarotCards,
  type TarotCard,
  type TarotOrientation,
} from "../lib/tarot";
import { tarotCardThumbnailPath } from "../lib/tarot/thumbnailPath";

const MAX_CARDS = 6;

const CURATED_PAIRS = [
  { label: "The Sun & The Moon", slugs: ["the-sun", "the-moon"] },
  { label: "The Magician & High Priestess", slugs: ["the-magician", "the-high-priestess"] },
  { label: "The Fool & The World", slugs: ["the-fool", "the-world"] },
  { label: "Death & The Tower", slugs: ["death", "the-tower"] },
] as const;

function normalizeSlugs(raw: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of raw) {
    const t = s.trim();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
    if (out.length >= MAX_CARDS) break;
  }
  return out;
}

function sharedKeywords(
  cards: TarotCard[],
  orientations: Record<string, TarotOrientation>,
): string[] {
  if (cards.length < 2) return [];
  const lowerSets = cards.map((c) => {
    const ori = orientations[c.slug] ?? "upright";
    return new Set(c.meanings[ori].keywords.map((k) => k.toLowerCase()));
  });
  const [first, ...rest] = lowerSets;
  return [...first].filter((k) => rest.every((s) => s.has(k))).sort();
}

function sharedElement(cards: TarotCard[]): string | null {
  const els = cards.map((c) => c.knowledgeMetadata?.element?.trim()).filter(Boolean) as string[];
  if (els.length !== cards.length || els.length === 0) return null;
  const u = new Set(els.map((e) => e.toLowerCase()));
  return u.size === 1 ? els[0]! : null;
}

function crossDatasetNotes(cards: TarotCard[]): string[] {
  const notes: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < cards.length; i++) {
    for (let j = 0; j < cards.length; j++) {
      if (i === j) continue;
      const a = cards[i]!;
      const b = cards[j]!;
      const g = getResolvedRelationshipGroups(a);
      const push = (line: string) => {
        if (seen.has(line)) return;
        seen.add(line);
        notes.push(line);
      };
      if (g.similar.some((c) => c.slug === b.slug)) {
        push(`${a.name} → similar: ${b.name}`);
      }
      if (g.contrasting.some((c) => c.slug === b.slug)) {
        push(`${a.name} → contrasting: ${b.name}`);
      }
      if (g.previous.some((c) => c.slug === b.slug)) {
        push(`${a.name} → sequence before: ${b.name}`);
      }
      if (g.next.some((c) => c.slug === b.slug)) {
        push(`${a.name} → sequence after: ${b.name}`);
      }
    }
  }
  return notes;
}

export function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [pickerQuery, setPickerQuery] = useState("");
  const [orientations, setOrientations] = useState<Record<string, TarotOrientation>>({});

  const slugs = useMemo(() => normalizeSlugs(searchParams.getAll("c")), [searchParams]);

  const cards = useMemo(() => {
    const out: TarotCard[] = [];
    for (const slug of slugs) {
      const c = getCardBySlug(slug);
      if (c) out.push(c);
    }
    return out;
  }, [slugs]);

  const updateSlugs = (nextSlugs: string[]) => {
    const q = new URLSearchParams();
    for (const s of nextSlugs.slice(0, MAX_CARDS)) q.append("c", s);
    setSearchParams(q, { replace: true });
  };

  const addCard = (slug: string) => {
    if (slugs.includes(slug) || slugs.length >= MAX_CARDS) return;
    updateSlugs([...slugs, slug]);
    setPickerQuery("");
  };

  const removeCard = (slug: string) => {
    updateSlugs(slugs.filter((s) => s !== slug));
  };

  const toggleOrientation = (slug: string) => {
    setOrientations((prev) => ({
      ...prev,
      [slug]: prev[slug] === "reversed" ? "upright" : "reversed",
    }));
  };

  const pickerResults = useMemo(() => {
    const q = pickerQuery.trim();
    if (!q) return [];
    return filterCards(tarotCards, "all", q)
      .filter((c) => !slugs.includes(c.slug))
      .slice(0, 8);
  }, [pickerQuery, slugs]);

  const sharedKw = useMemo(() => sharedKeywords(cards, orientations), [cards, orientations]);
  const element = useMemo(() => sharedElement(cards), [cards]);
  const datasetLines = useMemo(() => crossDatasetNotes(cards), [cards]);

  useEffect(() => {
    document.title = cards.length >= 2 ? `Compare · ${cards.length} cards · Tarot` : "Compare · Tarot";
  }, [cards.length]);

  return (
    <article className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-8 sm:px-6 lg:px-8">
      {/* Header & Inline Card Picker */}
      <header className="mb-10 space-y-6 border-b border-line pb-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-label text-ochre/90">
              Side-by-Side Study · Up to {MAX_CARDS} Cards
            </p>
            <h1 className="font-display text-[clamp(1.85rem,4vw,2.75rem)] font-medium tracking-tight text-bone">
              Compare Cards
            </h1>
          </div>

          {cards.length > 0 ? (
            <button
              type="button"
              onClick={() => updateSlugs([])}
              className="border border-line bg-panel px-3 py-1.5 font-mono text-[10px] uppercase tracking-archive text-muted transition hover:border-line-strong hover:text-bone"
            >
              Clear all ({cards.length})
            </button>
          ) : null}
        </div>

        {/* Add card search box */}
        <div className="relative max-w-lg">
          <label className="flex items-center border border-line bg-panel px-3.5 py-2.5 focus-within:border-ochre/70">
            <span className="sr-only">Add a card to compare</span>
            <span className="mr-2.5 font-mono text-xs text-faint" aria-hidden>
              +
            </span>
            <input
              type="search"
              value={pickerQuery}
              disabled={cards.length >= MAX_CARDS}
              onChange={(e) => setPickerQuery(e.target.value)}
              placeholder={
                cards.length >= MAX_CARDS
                  ? `Maximum of ${MAX_CARDS} cards reached`
                  : "Add a card by name, suit, or keyword…"
              }
              className="min-w-0 flex-1 bg-transparent font-body text-sm text-bone outline-none placeholder:text-faint disabled:opacity-50"
            />
          </label>

          {pickerResults.length > 0 ? (
            <ul className="absolute left-0 right-0 top-full z-20 mt-1 max-h-72 overflow-y-auto border border-line-strong bg-panel shadow-[0_20px_50px_rgba(0,0,0,0.9)]">
              {pickerResults.map((c) => (
                <li key={c.slug} className="border-b border-line/50 last:border-b-0">
                  <button
                    type="button"
                    onClick={() => addCard(c.slug)}
                    className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-inset"
                  >
                    <div className="h-10 w-7 shrink-0 overflow-hidden border border-line/60 bg-void">
                      <TarotCardImage
                        src={tarotCardThumbnailPath(c.imagePath)}
                        highResSrc={c.imagePath}
                        alt=""
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-sm text-bone">{c.name}</p>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-faint">
                        {formatCardMetaShort(c)}
                      </p>
                    </div>
                    <span className="font-mono text-[10px] uppercase text-ochre">Add</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {/* Curated quick pairings when < 2 cards */}
        {cards.length < 2 ? (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-faint">
              Try a pair:
            </span>
            {CURATED_PAIRS.map((pair) => (
              <button
                key={pair.label}
                type="button"
                onClick={() => updateSlugs([...pair.slugs])}
                className="border border-line bg-panel px-2.5 py-1 font-mono text-[10px] text-muted transition hover:border-ochre/60 hover:text-bone"
              >
                {pair.label}
              </button>
            ))}
          </div>
        ) : null}
      </header>

      {cards.length === 0 ? (
        <div className="max-w-xl border border-line bg-panel p-8 text-sm leading-relaxed text-muted">
          <p className="font-display text-lg text-bone">Pick cards above to begin comparing</p>
          <p className="mt-2">
            Search for any card above, try one of the curated pairings, or select multiple cards
            from the{" "}
            <Link to="/" className="text-bone underline decoration-line underline-offset-4">
              Library
            </Link>
            .
          </p>
        </div>
      ) : (
        <>
          {/* Overlap summary */}
          {cards.length >= 2 && (sharedKw.length > 0 || element || datasetLines.length > 0) ? (
            <section
              className="mb-10 grid gap-6 border border-line bg-panel p-6 md:grid-cols-3"
              aria-label="Overlap"
            >
              {sharedKw.length > 0 ? (
                <div>
                  <h2 className="mb-2 font-mono text-[10px] uppercase tracking-label text-ochre/90">
                    Shared keywords
                  </h2>
                  <p className="text-sm leading-relaxed text-bone/90">{sharedKw.join(" · ")}</p>
                </div>
              ) : null}
              {element ? (
                <div>
                  <h2 className="mb-2 font-mono text-[10px] uppercase tracking-label text-ochre/90">
                    Shared element
                  </h2>
                  <p className="text-sm text-bone/90">{element}</p>
                </div>
              ) : null}
              {datasetLines.length > 0 ? (
                <div className="md:col-span-2">
                  <h2 className="mb-2 font-mono text-[10px] uppercase tracking-label text-ochre/90">
                    Recorded relationships
                  </h2>
                  <ul className="list-inside list-disc space-y-1 font-mono text-[11px] text-muted">
                    {datasetLines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          ) : null}

          {/* Card Columns */}
          <div className="grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr))]">
            {cards.map((card) => {
              const ori = orientations[card.slug] ?? "upright";
              const reversed = ori === "reversed";
              const meaning = card.meanings[ori];

              return (
                <section
                  key={card.slug}
                  className="flex flex-col border border-line bg-panel p-5"
                  aria-label={card.name}
                >
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      aria-pressed={reversed}
                      onClick={() => toggleOrientation(card.slug)}
                      className={[
                        "border px-2 py-1 font-mono text-[10px] uppercase tracking-wider transition",
                        reversed
                          ? "border-blood bg-blood/30 text-bone"
                          : "border-line bg-inset text-muted hover:text-bone",
                      ].join(" ")}
                    >
                      {reversed ? "Reversed" : "Upright"}
                    </button>

                    <button
                      type="button"
                      onClick={() => removeCard(card.slug)}
                      aria-label={`Remove ${card.name} from comparison`}
                      className="px-2 py-1 font-mono text-xs text-faint transition hover:text-bone"
                    >
                      ×
                    </button>
                  </div>

                  <Link
                    to={reversed ? `/cards/${card.slug}?orientation=reversed` : `/cards/${card.slug}`}
                    className="mb-5 block outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
                  >
                    <div className="mx-auto aspect-[2/3] max-w-[190px] overflow-hidden border border-line/70 bg-void">
                      <TarotCardImage
                        src={tarotCardThumbnailPath(card.imagePath)}
                        highResSrc={card.imagePath}
                        alt=""
                        className={[
                          "h-full w-full object-contain object-center transition-transform duration-500",
                          reversed ? "rotate-180" : "",
                        ].join(" ")}
                        loading="lazy"
                      />
                    </div>
                  </Link>

                  <h2 className="font-display text-xl font-medium leading-tight">
                    <Link
                      to={reversed ? `/cards/${card.slug}?orientation=reversed` : `/cards/${card.slug}`}
                      className="text-bone hover:text-bone-50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
                    >
                      {card.name}
                    </Link>
                  </h2>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-ochre/80">
                    {formatCardMetaShort(card)}
                  </p>
                  <p className="mt-1 font-mono text-[10px] leading-relaxed text-faint">
                    {formatReferenceMetaLine(card)}
                  </p>

                  {card.knowledgeMetadata?.astrology ? (
                    <p className="mt-2.5 font-mono text-[10px] text-muted">
                      {card.knowledgeMetadata.astrology}
                      {card.knowledgeMetadata.hebrewLetter
                        ? ` · ${card.knowledgeMetadata.hebrewLetter}`
                        : null}
                    </p>
                  ) : null}

                  <div className="mt-5 space-y-2.5 border-t border-line/70 pt-4">
                    <h3 className="font-mono text-[10px] uppercase tracking-label text-muted">
                      {ori}
                    </h3>
                    {meaning.keywords.length ? (
                      <p className="font-mono text-[11px] leading-relaxed text-bone/90">
                        {meaning.keywords.join(" · ")}
                      </p>
                    ) : null}
                    {meaning.summary ? (
                      <p className="font-body text-sm leading-relaxed text-muted">
                        {meaning.summary}
                      </p>
                    ) : null}
                  </div>

                  {card.interpretationPatterns.systemLinks.length ? (
                    <div className="mt-5 border-t border-line/50 pt-4">
                      <h3 className="mb-1.5 font-mono text-[10px] uppercase tracking-label text-faint">
                        System links
                      </h3>
                      <ul className="space-y-1 font-mono text-[11px] text-faint">
                        {card.interpretationPatterns.systemLinks.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </section>
              );
            })}
          </div>
        </>
      )}
    </article>
  );
}
