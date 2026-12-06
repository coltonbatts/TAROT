import { startTransition, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { DeckSurface, type LibraryViewMode } from "../components/DeckSurface";
import { FilterTabs } from "../components/FilterTabs";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import {
  filterCards,
  tarotCards,
  tarotCategories,
  type TarotCard,
  type TarotCategory,
} from "../lib/tarot";

const MAX_COMPARE = 6;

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

export function LibraryPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryParam = searchParams.get("q") ?? "";
  const activeCategory = (searchParams.get("category") ?? "all") as TarotCategory;
  const [searchInput, setSearchInput] = useState(queryParam);
  const deferredQuery = useDeferredValue(searchInput);
  const reducedMotion = usePrefersReducedMotion();
  const [viewMode, setViewMode] = useState<LibraryViewMode>("gallery");
  const [compareMode, setCompareMode] = useState(false);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSearchInput(queryParam);
  }, [queryParam]);

  useEffect(() => {
    document.title = "Tarot — Library";
  }, []);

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

  const filteredCards = useMemo(
    () => filterCards(tarotCards, activeCategory, deferredQuery),
    [activeCategory, deferredQuery],
  );

  const deckGroups = useMemo(() => {
    if (!filteredCards.length) return [];
    const searching = Boolean(deferredQuery.trim());
    if (searching || activeCategory !== "all") {
      return [{ label: "", cards: filteredCards }];
    }
    const majors = filteredCards.filter((c) => c.arcana === "major");
    const minors = filteredCards.filter((c) => c.arcana === "minor");
    const groups: { label: string; cards: TarotCard[] }[] = [];
    if (majors.length) groups.push({ label: "Major Arcana", cards: majors });
    if (minors.length) groups.push({ label: "Minor Arcana", cards: minors });
    return groups.length ? groups : [{ label: "", cards: filteredCards }];
  }, [filteredCards, deferredQuery, activeCategory]);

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
      if (value.trim()) {
        next.set("q", value);
      } else {
        next.delete("q");
      }
      setSearchParams(next, { replace: true });
    });
  };

  const onCategoryChange = (category: TarotCategory) => {
    startTransition(() => {
      const next = new URLSearchParams(searchParams);
      if (category === "all") {
        next.delete("category");
      } else {
        next.set("category", category);
      }

      if (searchInput.trim()) {
        next.set("q", searchInput);
      } else {
        next.delete("q");
      }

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
      {/* Editorial Intro */}
      <section className="border-b border-line/60 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="mx-auto flex max-w-[1680px] flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-label text-ochre/90">
              1920s Pamela Colman Smith Archive · 78 Cards
            </p>
            <h1 className="font-display text-[clamp(1.75rem,3.6vw,2.75rem)] font-medium leading-[1.08] tracking-tight text-bone">
              The Complete Deck
            </h1>
            <p className="font-body text-sm leading-relaxed text-muted sm:text-base">
              Browse upright &amp; reversed meanings, symbolism, and attributed Golden Dawn
              correspondences — or step straight to the reading table.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/reading"
              className="inline-flex items-center gap-2 border border-ochre/60 bg-blood/25 px-4 py-2 font-mono text-[11px] uppercase tracking-archive text-bone transition-colors hover:border-ochre hover:bg-blood/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ochre"
            >
              <span>Deal a Reading</span>
              <span aria-hidden>→</span>
            </Link>
            <Link
              to="/system"
              className="inline-flex items-center border border-line bg-panel px-4 py-2 font-mono text-[11px] uppercase tracking-archive text-muted transition-colors hover:border-line-strong hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
            >
              Study System
            </Link>
          </div>
        </div>
      </section>

      {/* Sticky Toolbar */}
      <div className="sticky top-14 z-30 border-b border-line bg-void/90 backdrop-blur-md sm:top-16">
        <div className="mx-auto flex max-w-[1680px] flex-col gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Search input */}
            <label className="relative flex min-w-0 flex-1 items-center border border-line bg-panel px-3 py-2 focus-within:border-ochre/70 lg:max-w-md">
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
                placeholder="Search name, keyword, element, symbol…"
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
            <p
              className="font-mono text-[10px] uppercase tabular-nums tracking-wider text-muted"
              aria-live="polite"
            >
              Showing {filteredCards.length} of {tarotCards.length}
              {compareMode ? (
                <span className="ml-2 text-ochre">
                  · Select up to {MAX_COMPARE} cards to compare
                </span>
              ) : null}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex border border-line bg-panel p-0.5"
                role="group"
                aria-label="Layout view"
              >
                <button
                  type="button"
                  aria-pressed={viewMode === "gallery"}
                  onClick={() => setViewMode("gallery")}
                  className={[
                    "px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors",
                    viewMode === "gallery"
                      ? "bg-inset text-bone"
                      : "text-muted hover:text-bone",
                  ].join(" ")}
                >
                  Gallery
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === "list"}
                  onClick={() => setViewMode("list")}
                  className={[
                    "px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors",
                    viewMode === "list"
                      ? "bg-inset text-bone"
                      : "text-muted hover:text-bone",
                  ].join(" ")}
                >
                  List
                </button>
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
                {compareMode ? "Done selecting" : "Select to compare"}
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
            <p className="font-display text-xl text-bone">No cards match &ldquo;{searchInput}&rdquo;</p>
            <p className="text-sm text-muted">
              Try searching by card name, suit, element, astrology, or a keyword like &ldquo;renewal&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                clearSearch();
                onCategoryChange("all");
              }}
              className="border border-line bg-panel px-4 py-2 font-mono text-[11px] uppercase tracking-archive text-bone transition hover:border-line-strong"
            >
              Reset filters
            </button>
          </div>
        )}
      </section>

      {/* Compare floating tray */}
      {compareMode && selectedSlugs.length > 0 ? (
        <div
          className="fixed bottom-4 left-1/2 z-40 w-[min(92vw,34rem)] -translate-x-1/2 border border-ochre/50 bg-panel/95 px-4 py-3 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-md"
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
