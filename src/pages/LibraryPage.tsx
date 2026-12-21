import { startTransition, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { DeckSurface, type LibraryViewMode } from "../components/DeckSurface";
import { FilterTabs } from "../components/FilterTabs";
import { TarotCardImage } from "../components/TarotCardImage";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { soundscape } from "../lib/audio/soundscape";
import { drawReading, readingQuery, todaySeed } from "../lib/deck/reading";
import {
  ALL_ELEMENTS,
  ELEMENT_THEMES,
  applyAmbientAura,
  filterCards,
  formatCardMetaShort,
  getCardElement,
  tarotCards,
  tarotCategories,
  type CanonicalElement,
  type TarotCard,
  type TarotCategory,
} from "../lib/tarot";
import { tarotCardThumbnailPath } from "../lib/tarot/thumbnailPath";

const MAX_COMPARE = 6;

type SortMode = "traditional" | "alpha" | "element";

function librarySearchString(searchParams: URLSearchParams) {
  const next = new URLSearchParams(searchParams);
  next.delete("orientation");
  next.delete("card");
  return next.toString();
}

function compareQuery(slugs: string[]) {
  const q = new URLSearchParams();
  for (const s of slugs) q.append("c", s);
  return q.toString();
}

const ELEMENT_ORDER: Record<string, number> = {
  fire: 0,
  water: 1,
  air: 2,
  earth: 3,
};

export function LibraryPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryParam = searchParams.get("q") ?? "";
  const activeCategory = (searchParams.get("category") ?? "all") as TarotCategory;
  const rawElement = searchParams.get("element");
  const activeElement: CanonicalElement | "all" =
    rawElement === "fire" ||
    rawElement === "water" ||
    rawElement === "air" ||
    rawElement === "earth"
      ? rawElement
      : "all";

  const [searchInput, setSearchInput] = useState(queryParam);
  const deferredQuery = useDeferredValue(searchInput);
  const reducedMotion = usePrefersReducedMotion();
  const [viewMode, setViewMode] = useState<LibraryViewMode>("gallery");
  const [sortMode, setSortMode] = useState<SortMode>("traditional");
  const [compareMode, setCompareMode] = useState(false);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [dailyRevealed, setDailyRevealed] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const dailySeed = useMemo(() => todaySeed(), []);
  const dailyDraw = useMemo(() => drawReading(dailySeed, "draw", false).drawn[0], [dailySeed]);

  useEffect(() => {
    setSearchInput(queryParam);
  }, [queryParam]);

  useEffect(() => {
    document.title = "Tarot — Library";
  }, []);

  useEffect(() => {
    applyAmbientAura(activeElement === "all" ? "default" : activeElement);
    return () => applyAmbientAura("default");
  }, [activeElement]);

  useEffect(() => {
    if (!compareMode) setSelectedSlugs([]);
  }, [compareMode]);

  // Press "/" anywhere outside an input to focus search; Escape clears it.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const tag = (event.target as HTMLElement | null)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredCards = useMemo(() => {
    const base = filterCards(tarotCards, activeCategory, deferredQuery, activeElement);
    if (deferredQuery.trim() || sortMode === "traditional") return base;
    if (sortMode === "alpha") {
      return [...base].sort((a, b) => a.name.localeCompare(b.name));
    }
    return [...base].sort((a, b) => {
      const ea = ELEMENT_ORDER[getCardElement(a) ?? "z"] ?? 9;
      const eb = ELEMENT_ORDER[getCardElement(b) ?? "z"] ?? 9;
      if (ea !== eb) return ea - eb;
      return a.name.localeCompare(b.name);
    });
  }, [activeCategory, activeElement, deferredQuery, sortMode]);

  const deckGroups = useMemo(() => {
    if (!filteredCards.length) return [];
    const searching = Boolean(deferredQuery.trim());
    if (searching || activeCategory !== "all" || activeElement !== "all" || sortMode !== "traditional") {
      return [{ label: "", cards: filteredCards }];
    }
    const majors = filteredCards.filter((c) => c.arcana === "major");
    const minors = filteredCards.filter((c) => c.arcana === "minor");
    const groups: { label: string; cards: TarotCard[] }[] = [];
    if (majors.length) groups.push({ label: "Major Arcana", cards: majors });
    if (minors.length) groups.push({ label: "Minor Arcana", cards: minors });
    return groups.length ? groups : [{ label: "", cards: filteredCards }];
  }, [filteredCards, deferredQuery, activeCategory, activeElement, sortMode]);

  const counts = useMemo(
    () =>
      tarotCategories.map((category) => ({
        ...category,
        count:
          category.id === "all"
            ? tarotCards.length
            : tarotCards.filter((card) =>
                category.id === "major"
                  ? card.arcana === "major"
                  : card.suit === category.id,
              ).length,
      })),
    [],
  );

  const listSearch = useMemo(() => librarySearchString(searchParams), [searchParams]);

  const onQueryChange = (value: string) => {
    setSearchInput(value);
    startTransition(() => {
      const next = new URLSearchParams(searchParams);
      if (value.trim()) next.set("q", value);
      else next.delete("q");
      setSearchParams(next, { replace: true });
    });
  };

  const onCategoryChange = (category: TarotCategory) => {
    startTransition(() => {
      const next = new URLSearchParams(searchParams);
      if (category === "all") next.delete("category");
      else next.set("category", category);
      if (searchInput.trim()) next.set("q", searchInput);
      else next.delete("q");
      setSearchParams(next, { replace: true });
    });
  };

  const onElementChange = (el: CanonicalElement | "all") => {
    soundscape.playTick();
    startTransition(() => {
      const next = new URLSearchParams(searchParams);
      if (el === "all") next.delete("element");
      else next.set("element", el);
      setSearchParams(next, { replace: true });
    });
  };

  const clearSearch = () => onQueryChange("");

  const toggleCompareSelect = (slug: string) => {
    setSelectedSlugs((prev) => {
      const set = new Set(prev);
      if (set.has(slug)) set.delete(slug);
      else if (set.size < MAX_COMPARE) set.add(slug);
      return [...set];
    });
  };

  const clearSelection = () => setSelectedSlugs([]);

  const goCompare = () => {
    if (selectedSlugs.length < 2) return;
    navigate(`/compare?${compareQuery(selectedSlugs)}`);
  };

  return (
    <div className="flex flex-1 flex-col">
      {/* Editorial Hero + Today's Archetype */}
      <section className="border-b border-line/60 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="mx-auto grid max-w-[1680px] grid-cols-1 items-end gap-8 xl:grid-cols-[minmax(0,1fr)_390px]">
          <div className="space-y-5">
            <div className="max-w-2xl space-y-2.5">
              <p className="font-mono text-[10px] uppercase tracking-label text-ochre/90">
                1920s Pamela Colman Smith Archive · 78 Cards · Golden Dawn System
              </p>
              <h1 className="font-display text-[clamp(2rem,4vw,3.1rem)] font-medium leading-[1.04] tracking-tight text-bone">
                The Complete Deck
              </h1>
              <p className="font-body text-sm leading-relaxed text-muted sm:text-base">
                Browse upright &amp; reversed meanings, elemental dignities, and attributed Golden
                Dawn correspondences — explore the constellation atlas, or step directly to the
                deterministic reading table.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/reading"
                className="inline-flex items-center gap-2 border border-ochre/65 bg-blood/25 px-4 py-2 font-mono text-[11px] uppercase tracking-archive text-bone transition-colors hover:border-ochre hover:bg-blood/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ochre"
              >
                <span>Deal a Reading</span>
                <span aria-hidden>→</span>
              </Link>
              <Link
                to="/atlas"
                className="obsidian-chip inline-flex items-center gap-2 px-4 py-2 font-mono text-[11px] uppercase tracking-archive text-bone/90 transition-colors hover:border-ochre/60 hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ochre"
              >
                <span className="text-ochre" aria-hidden>
                  ◈
                </span>
                <span>Constellation Atlas</span>
              </Link>
              <Link
                to="/system"
                className="inline-flex items-center border border-line bg-panel/70 px-4 py-2 font-mono text-[11px] uppercase tracking-archive text-muted transition-colors hover:border-line-strong hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
              >
                Study System
              </Link>
            </div>
          </div>

          {/* Today's Archetype Compact Card */}
          {dailyDraw ? (
            <div className="obsidian-panel flex items-center gap-4 p-4">
              <button
                type="button"
                onClick={() => {
                  soundscape.playCardFlip(dailyDraw.card.arcana === "major");
                  setDailyRevealed((v) => !v);
                }}
                aria-expanded={dailyRevealed}
                aria-label={
                  dailyRevealed
                    ? `Today's archetype: ${dailyDraw.card.name}`
                    : "Reveal today's archetype"
                }
                className="group relative h-24 w-16 shrink-0 overflow-hidden border border-ochre/45 bg-void transition hover:border-ochre"
              >
                <TarotCardImage
                  src={
                    dailyRevealed
                      ? tarotCardThumbnailPath(dailyDraw.card.imagePath)
                      : tarotCardThumbnailPath("/card-images/back.jpg")
                  }
                  highResSrc={dailyRevealed ? dailyDraw.card.imagePath : "/card-images/back.jpg"}
                  alt=""
                  className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                />
              </button>

              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-mono text-[9px] uppercase tracking-label text-ochre/90">
                  Today&apos;s Archetype · #{dailySeed}
                </p>
                {dailyRevealed ? (
                  <>
                    <p className="truncate font-display text-lg font-medium text-bone">
                      {dailyDraw.card.name}
                    </p>
                    <p className="line-clamp-2 font-body text-xs leading-relaxed text-muted">
                      {dailyDraw.reading}
                    </p>
                    <div className="flex items-center gap-3 pt-1">
                      <Link
                        to={`/cards/${dailyDraw.card.slug}`}
                        className="font-mono text-[10px] uppercase tracking-wider text-ochre hover:underline"
                      >
                        Read entry →
                      </Link>
                      <Link
                        to={`/reading?${readingQuery(dailySeed, "draw", false)}`}
                        className="font-mono text-[10px] uppercase tracking-wider text-faint hover:text-bone"
                      >
                        Open table
                      </Link>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="font-display text-base text-bone">Daily Deterministic Draw</p>
                    <p className="font-body text-xs text-muted">
                      One seeded card shared across the calendar day.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        soundscape.playCardFlip(dailyDraw.card.arcana === "major");
                        setDailyRevealed(true);
                      }}
                      className="pt-1 font-mono text-[10px] uppercase tracking-archive text-ochre transition hover:text-bone"
                    >
                      Reveal card →
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Sticky Toolbar */}
      <div className="sticky top-14 z-30 border-b border-line bg-void/85 backdrop-blur-xl sm:top-16">
        <div className="mx-auto flex max-w-[1680px] flex-col gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Search input */}
            <label className="relative flex min-w-0 flex-1 items-center border border-line bg-panel/90 px-3 py-2 focus-within:border-ochre/70 lg:max-w-md">
              <span className="sr-only">Search cards</span>
              <span className="mr-2.5 font-mono text-xs text-faint" aria-hidden>
                ⌕
              </span>
              <input
                ref={searchRef}
                type="search"
                value={searchInput}
                onChange={(event) => onQueryChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && searchInput) {
                    clearSearch();
                  }
                }}
                placeholder="Search multi-term: e.g. 'water renewal', 'saturn'…"
                className="min-w-0 flex-1 bg-transparent font-body text-sm text-bone outline-none placeholder:text-faint"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                  className="ml-2 flex h-6 w-6 shrink-0 items-center justify-center text-muted transition hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
                >
                  <span className="text-base leading-none" aria-hidden>
                    ×
                  </span>
                </button>
              ) : (
                <kbd
                  className="ml-2 hidden border border-line px-1.5 py-0.5 font-mono text-[10px] text-faint sm:inline-block"
                  aria-hidden
                >
                  /
                </kbd>
              )}
            </label>

            {/* Filter tabs */}
            <FilterTabs tabs={counts} active={activeCategory} onChange={onCategoryChange} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/50 pt-2.5">
            {/* Left: count + Elemental facet pills */}
            <div className="flex flex-wrap items-center gap-3">
              <p
                className="font-mono text-[10px] uppercase tabular-nums tracking-wider text-muted"
                aria-live="polite"
              >
                {filteredCards.length} / {tarotCards.length}
                {compareMode ? (
                  <span className="ml-2 text-ochre">· Pick up to {MAX_COMPARE}</span>
                ) : null}
              </p>

              <span className="hidden h-3 w-px bg-line sm:inline-block" aria-hidden />

              <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter by element">
                <button
                  type="button"
                  aria-pressed={activeElement === "all"}
                  onClick={() => onElementChange("all")}
                  className={[
                    "border px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider transition",
                    activeElement === "all"
                      ? "border-ochre/55 bg-inset text-bone"
                      : "border-transparent text-faint hover:text-bone",
                  ].join(" ")}
                >
                  Any Element
                </button>
                {ALL_ELEMENTS.map((el) => {
                  const theme = ELEMENT_THEMES[el];
                  const active = activeElement === el;
                  return (
                    <button
                      key={el}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onElementChange(active ? "all" : el)}
                      className={[
                        "border px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider transition",
                        active
                          ? `${theme.borderClass} bg-inset ${theme.textClass}`
                          : "border-transparent text-muted hover:border-line hover:text-bone",
                      ].join(" ")}
                    >
                      {theme.sigil} {theme.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Sort + View Mode + Compare */}
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 border border-line bg-panel px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-muted">
                <span className="sr-only">Sort cards</span>
                <span className="text-faint">Sort</span>
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="bg-transparent font-mono text-[10px] uppercase text-bone outline-none"
                >
                  <option value="traditional" className="bg-panel text-bone">
                    Traditional
                  </option>
                  <option value="alpha" className="bg-panel text-bone">
                    A–Z
                  </option>
                  <option value="element" className="bg-panel text-bone">
                    Element
                  </option>
                </select>
              </label>

              <div
                className="inline-flex border border-line bg-panel p-0.5"
                role="group"
                aria-label="Layout view"
              >
                {(
                  [
                    ["gallery", "Gallery"],
                    ["compact", "Grid"],
                    ["list", "List"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={viewMode === mode}
                    onClick={() => setViewMode(mode)}
                    className={[
                      "px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors",
                      viewMode === mode ? "bg-inset text-bone" : "text-muted hover:text-bone",
                    ].join(" ")}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                aria-pressed={compareMode}
                onClick={() => setCompareMode((v) => !v)}
                className={[
                  "border px-3 py-1.5 font-mono text-[10px] uppercase tracking-archive transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong",
                  compareMode
                    ? "border-ochre/70 bg-blood/30 text-bone"
                    : "border-line bg-panel text-muted hover:border-line-strong hover:text-bone",
                ].join(" ")}
              >
                {compareMode ? "Done" : "Compare"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Deck Surface */}
      <section aria-label="Cards" className="flex-1">
        {filteredCards.length ? (
          <DeckSurface
            groups={deckGroups}
            listSearch={listSearch}
            reducedMotion={reducedMotion}
            viewMode={viewMode}
            compareMode={compareMode}
            selectedSlugs={selectedSlugs}
            onToggleCompare={toggleCompareSelect}
          />
        ) : (
          <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-4 px-6 py-24 text-center">
            <p className="font-display text-xl text-bone">
              No cards match {searchInput ? `“${searchInput}”` : "the active filters"}
            </p>
            <p className="text-sm text-muted">
              Try searching by card name, suit, element, astrology, or a keyword like &ldquo;renewal&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                clearSearch();
                onCategoryChange("all");
                onElementChange("all");
              }}
              className="border border-line bg-panel px-4 py-2 font-mono text-[11px] uppercase tracking-archive text-bone transition hover:border-ochre/60"
            >
              Reset filters
            </button>
          </div>
        )}
      </section>

      {/* Compare floating tray */}
      {compareMode && selectedSlugs.length > 0 ? (
        <div
          className="obsidian-panel fixed bottom-4 left-1/2 z-40 w-[min(92vw,34rem)] -translate-x-1/2 border-ochre/55 px-4 py-3"
          role="region"
          aria-label="Compare selection"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-[11px] tabular-nums text-bone">
              {selectedSlugs.length} / {MAX_COMPARE} selected
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearSelection}
                className="border border-line px-3 py-1.5 font-mono text-[10px] uppercase tracking-archive text-muted hover:border-line-strong hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={goCompare}
                disabled={selectedSlugs.length < 2}
                className="border border-ochre/70 bg-blood/30 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-archive text-bone transition hover:bg-blood/45 disabled:opacity-35 disabled:hover:bg-blood/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ochre"
              >
                Open compare →
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
