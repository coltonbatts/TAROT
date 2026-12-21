import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { TarotCardImage } from "../components/TarotCardImage";
import { soundscape } from "../lib/audio/soundscape";
import {
  ELEMENT_THEMES,
  evaluateElementalDignity,
  filterCards,
  formatCardMetaShort,
  formatReferenceMetaLine,
  getCardBySlug,
  getCardElement,
  getResolvedRelationshipGroups,
  tarotCards,
  type ElementalDignityResult,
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
  { label: "The Four Aces", slugs: ["ace-of-wands", "ace-of-cups", "ace-of-swords", "ace-of-pentacles"] },
] as const;

type CompareSpec = { slug: string; orientation: TarotOrientation };

function parseCompareSpecs(raw: string[]): CompareSpec[] {
  const seen = new Set<string>();
  const out: CompareSpec[] = [];
  for (const item of raw) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const isRev = trimmed.endsWith(":r");
    const slug = isRev ? trimmed.slice(0, -2) : trimmed;
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    out.push({ slug, orientation: isRev ? "reversed" : "upright" });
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
      if (g.similar.some((c) => c.slug === b.slug)) push(`${a.name} → similar: ${b.name}`);
      if (g.contrasting.some((c) => c.slug === b.slug)) push(`${a.name} → contrasting: ${b.name}`);
      if (g.previous.some((c) => c.slug === b.slug)) push(`${a.name} → sequence before: ${b.name}`);
      if (g.next.some((c) => c.slug === b.slug)) push(`${a.name} → sequence after: ${b.name}`);
    }
  }
  return notes;
}

export function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [pickerQuery, setPickerQuery] = useState("");

  const specs = useMemo(() => parseCompareSpecs(searchParams.getAll("c")), [searchParams]);
  const slugs = useMemo(() => specs.map((s) => s.slug), [specs]);

  const orientations = useMemo(() => {
    const map: Record<string, TarotOrientation> = {};
    for (const s of specs) map[s.slug] = s.orientation;
    return map;
  }, [specs]);

  const cards = useMemo(() => {
    const out: TarotCard[] = [];
    for (const s of specs) {
      const c = getCardBySlug(s.slug);
      if (c) out.push(c);
    }
    return out;
  }, [specs]);

  const updateSpecs = (nextSpecs: CompareSpec[]) => {
    const q = new URLSearchParams();
    for (const s of nextSpecs.slice(0, MAX_CARDS)) {
      q.append("c", s.orientation === "reversed" ? `${s.slug}:r` : s.slug);
    }
    setSearchParams(q, { replace: true });
  };

  const addCard = (slug: string) => {
    if (slugs.includes(slug) || slugs.length >= MAX_CARDS) return;
    soundscape.playTick();
    updateSpecs([...specs, { slug, orientation: "upright" }]);
    setPickerQuery("");
  };

  const removeCard = (slug: string) => {
    soundscape.playTick();
    updateSpecs(specs.filter((s) => s.slug !== slug));
  };

  const toggleOrientation = (slug: string) => {
    soundscape.playCardFlip(false);
    updateSpecs(
      specs.map((s) =>
        s.slug === slug
          ? { ...s, orientation: s.orientation === "reversed" ? "upright" : "reversed" }
          : s,
      ),
    );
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

  const dignityPairs = useMemo(() => {
    const out: Array<{ a: TarotCard; b: TarotCard; dignity: ElementalDignityResult }> = [];
    for (let i = 0; i < cards.length; i++) {
      for (let j = i + 1; j < cards.length; j++) {
        const a = cards[i]!;
        const b = cards[j]!;
        const d = evaluateElementalDignity(a, b);
        if (d) out.push({ a, b, dignity: d });
      }
    }
    return out;
  }, [cards]);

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
              Side-by-Side Study · Elemental Dignity Matrix · Up to {MAX_CARDS} Cards
            </p>
            <h1 className="font-display text-[clamp(1.85rem,4vw,2.75rem)] font-medium tracking-tight text-bone">
              Compare Studio
            </h1>
          </div>

          {cards.length > 0 ? (
            <button
              type="button"
              onClick={() => updateSpecs([])}
              className="border border-line bg-panel px-3 py-1.5 font-mono text-[10px] uppercase tracking-archive text-muted transition hover:border-line-strong hover:text-bone"
            >
              Clear all ({cards.length})
            </button>
          ) : null}
        </div>

        {/* Add card search box */}
        <div className="relative max-w-lg">
          <label className="flex items-center border border-line bg-panel/90 px-3.5 py-2.5 focus-within:border-ochre/70">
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
                  : "Add a card by name, suit, element, or keyword…"
              }
              className="min-w-0 flex-1 bg-transparent font-body text-sm text-bone outline-none placeholder:text-faint disabled:opacity-50"
            />
          </label>

          {pickerResults.length > 0 ? (
            <ul className="obsidian-panel absolute left-0 right-0 top-full z-20 mt-1 max-h-72 overflow-y-auto border-line-strong">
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
              Curated studies:
            </span>
            {CURATED_PAIRS.map((pair) => (
              <button
                key={pair.label}
                type="button"
                onClick={() =>
                  updateSpecs(pair.slugs.map((slug) => ({ slug, orientation: "upright" })))
                }
                className="obsidian-chip px-2.5 py-1 font-mono text-[10px] text-muted transition hover:border-ochre/60 hover:text-bone"
              >
                {pair.label}
              </button>
            ))}
          </div>
        ) : null}
      </header>

      {cards.length === 0 ? (
        <div className="obsidian-panel max-w-xl p-8 text-sm leading-relaxed text-muted">
          <p className="font-display text-lg text-bone">Pick cards above to begin comparing</p>
          <p className="mt-2">
            Search for any card above, load one of the curated studies, or select multiple cards
            from the{" "}
            <Link to="/" className="text-bone underline decoration-line underline-offset-4">
              Library
            </Link>{" "}
            or{" "}
            <Link to="/atlas" className="text-bone underline decoration-line underline-offset-4">
              Constellation Atlas
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Overlap & Elemental Dignity Matrix */}
          {cards.length >= 2 ? (
            <section className="obsidian-panel space-y-6 p-6" aria-label="Comparison synthesis">
              {(sharedKw.length > 0 || element || datasetLines.length > 0) ? (
                <div className="grid gap-6 md:grid-cols-3">
                  {sharedKw.length > 0 ? (
                    <div>
                      <h2 className="mb-2 font-mono text-[10px] uppercase tracking-label text-ochre/90">
                        Shared keywords
                      </h2>
                      <p className="text-sm leading-relaxed text-bone/90">
                        {sharedKw.join(" · ")}
                      </p>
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
                </div>
              ) : null}

              {dignityPairs.length > 0 ? (
                <div className="border-t border-line/60 pt-5">
                  <h2 className="mb-3 font-mono text-[10px] uppercase tracking-label text-ochre/90">
                    Golden Dawn Elemental Dignity Matrix
                  </h2>
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {dignityPairs.map(({ a, b, dignity }) => {
                      const badge =
                        dignity.relation === "friendly" || dignity.relation === "reinforced"
                          ? "border-ochre/50 bg-ochre/10 text-ochre"
                          : dignity.relation === "weakening"
                            ? "border-blood/70 bg-blood/20 text-bone"
                            : "border-line bg-void text-muted";
                      return (
                        <div
                          key={`${a.slug}-${b.slug}`}
                          className="border border-line/70 bg-void/65 p-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-[11px] text-bone">
                              {a.name} × {b.name}
                            </span>
                            <span
                              className={`border px-1.5 py-0.5 font-mono text-[9px] uppercase ${badge}`}
                            >
                              {dignity.label}
                            </span>
                          </div>
                          <p className="mt-1.5 font-body text-xs leading-relaxed text-muted">
                            {dignity.summary}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </section>
          ) : null}

          {/* Card Columns */}
          <div
            className={[
              "grid gap-5",
              cards.length === 4
                ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4"
                : "[grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr))]",
            ].join(" ")}
          >
            {cards.map((card) => {
              const ori = orientations[card.slug] ?? "upright";
              const reversed = ori === "reversed";
              const meaning = card.meanings[ori];
              const el = getCardElement(card);
              const elTheme = el ? ELEMENT_THEMES[el] : null;

              return (
                <section
                  key={card.slug}
                  className="obsidian-panel flex flex-col p-5"
                  aria-label={card.name}
                >
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      aria-pressed={reversed}
                      onClick={() => toggleOrientation(card.slug)}
                      className={[
                        "border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition",
                        reversed
                          ? "border-blood bg-blood/30 text-bone"
                          : "border-line bg-inset text-muted hover:text-bone",
                      ].join(" ")}
                    >
                      {reversed ? "Reversed" : "Upright"}
                    </button>

                    <div className="flex items-center gap-2">
                      <Link
                        to={`/atlas?card=${encodeURIComponent(card.slug)}`}
                        title="Locate in Constellation Atlas"
                        className="font-mono text-[10px] text-faint transition hover:text-ochre"
                      >
                        ◈ Atlas
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeCard(card.slug)}
                        aria-label={`Remove ${card.name} from comparison`}
                        className="px-1.5 py-1 font-mono text-xs text-faint transition hover:text-bone"
                      >
                        ×
                      </button>
                    </div>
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
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-ochre/85">
                      {formatCardMetaShort(card)}
                    </span>
                    {elTheme ? (
                      <span className={`font-mono text-[10px] ${elTheme.textClass}`}>
                        {elTheme.sigil} {elTheme.label}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 font-mono text-[10px] leading-relaxed text-faint">
                    {formatReferenceMetaLine(card)}
                  </p>

                  {card.knowledgeMetadata?.astrology ? (
                    <p className="mt-2 font-mono text-[10px] text-muted">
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

          {/* Correspondence Matrix Table when 2+ cards */}
          {cards.length >= 2 ? (
            <section className="obsidian-panel overflow-x-auto" aria-label="Correspondence comparison table">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-line bg-inset/70 font-mono text-[10px] uppercase tracking-label text-muted">
                    <th className="px-4 py-3 font-normal">Attribute</th>
                    {cards.map((c) => (
                      <th key={c.slug} className="px-4 py-3 font-normal text-bone">
                        {c.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/40 font-mono text-[11px] text-muted">
                  <tr>
                    <td className="px-4 py-3 text-faint">Element</td>
                    {cards.map((c) => {
                      const el = getCardElement(c);
                      const label =
                        c.knowledgeMetadata?.element ||
                        (el ? `${ELEMENT_THEMES[el].sigil} ${ELEMENT_THEMES[el].label}` : "—");
                      return (
                        <td key={c.slug} className="px-4 py-3 text-bone/90">
                          {label}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-faint">Astrology</td>
                    {cards.map((c) => (
                      <td key={c.slug} className="px-4 py-3">
                        {c.knowledgeMetadata?.astrology || "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-faint">Hebrew Letter</td>
                    {cards.map((c) => (
                      <td key={c.slug} className="px-4 py-3">
                        {c.knowledgeMetadata?.hebrewLetter || "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-faint">Qabalistic Path</td>
                    {cards.map((c) => (
                      <td key={c.slug} className="px-4 py-3">
                        {c.knowledgeMetadata?.qabalisticPath || "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-faint">Numerology</td>
                    {cards.map((c) => (
                      <td key={c.slug} className="px-4 py-3">
                        {c.numerology || "—"}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </section>
          ) : null}
        </div>
      )}
    </article>
  );
}
