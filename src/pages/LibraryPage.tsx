import { PageTitle } from "../components/PageTitle";
import { useDeferredValue, useEffect, useMemo, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CardArt } from "../components/CardArt";
import { SearchIcon, SuitIcon } from "../components/Icons";
import {
  ALL_ELEMENTS,
  filterCards,
  tarotCards,
  type CanonicalElement,
  type TarotCard,
  type TarotCategory,
} from "../lib/tarot";

type Group = Exclude<TarotCategory, "minor">;

const FILTERS: Array<{ id: Group; label: string; heading: string }> = [
  { id: "all", label: "All", heading: "" },
  { id: "major", label: "Major", heading: "Major Arcana" },
  { id: "wands", label: "Wands", heading: "Wands" },
  { id: "cups", label: "Cups", heading: "Cups" },
  { id: "swords", label: "Swords", heading: "Swords" },
  { id: "pentacles", label: "Pentacles", heading: "Pentacles" },
];

function CardWall({ cards, search }: { cards: TarotCard[]; search: string }) {
  return (
    <ul className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 sm:gap-x-5 sm:gap-y-8 md:grid-cols-5 lg:grid-cols-7">
      {cards.map((card) => (
        <li key={card.slug}>
          <Link to={{ pathname: `/cards/${card.slug}`, search }} className="group block">
            <span className="block transition-transform duration-300 ease-out group-hover:-translate-y-2 group-hover:rotate-1">
              <CardArt card={card} />
            </span>
            <span className="mt-2.5 block text-center text-sm font-medium leading-tight sm:text-[15px]">
              {card.name}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function LibraryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);

  const query = searchParams.get("q") ?? "";
  const deferredQuery = useDeferredValue(query);
  const rawCategory = searchParams.get("category") ?? "all";
  const category: TarotCategory =
    rawCategory === "minor" || FILTERS.some((f) => f.id === rawCategory)
      ? (rawCategory as TarotCategory)
      : "all";
  const rawElement = searchParams.get("element") as CanonicalElement | null;
  const element = rawElement && ALL_ELEMENTS.includes(rawElement) ? rawElement : "all";

  useEffect(() => {
    document.title = "Cards · Magpie’s Tarot";
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.key !== "/" || tag === "INPUT" || tag === "TEXTAREA") return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === "category") next.delete("element");
    setSearchParams(next, { replace: true });
  };

  const cards = useMemo(
    () => filterCards(tarotCards, category, deferredQuery, element),
    [category, deferredQuery, element],
  );
  const grouped = category === "all" && element === "all" && !deferredQuery.trim();
  const search = searchParams.toString();

  return (
    <>
    <PageTitle
      title={
        category === "minor"
          ? "Minor Arcana"
          : FILTERS.find((f) => f.id === category)?.heading || "The cards"
      }
    />
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 sm:px-8">

      <div className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Show"
          className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0"
        >
          {FILTERS.map((f) => {
            const active = category === f.id && element === "all";
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setParam("category", f.id === "all" ? "" : f.id)}
                className={`flex min-w-[74px] shrink-0 flex-col items-center gap-1 rounded-2xl px-2.5 py-2.5 text-sm font-semibold transition-colors ${
                  active ? "text-accent" : "text-muted hover:text-bone"
                }`}
              >
                <SuitIcon suit={f.id === "all" ? "all" : (f.id as "major")} width={28} height={28} />
                {f.label}
              </button>
            );
          })}
        </div>

        <label className="flex h-12 w-full items-center gap-3 rounded-full border border-line-strong bg-panel px-5 focus-within:border-bone lg:max-w-[320px]">
          <SearchIcon width={20} height={20} className="shrink-0" />
          <span className="sr-only">Search cards</span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setParam("q", e.target.value)}
            placeholder="Try “love” or “moon”"
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-faint focus-visible:outline-none"
          />
        </label>
      </div>

      <div aria-live="polite" className="sr-only">
        {cards.length} cards
      </div>

      {grouped ? (
        FILTERS.slice(1).map((f) => (
          <section key={f.id} aria-label={f.heading} className="mt-16">
            <h2 className="mb-7 flex items-center gap-3 font-display text-2xl sm:text-4xl">
              <SuitIcon suit={f.id as "major"} width={28} height={28} />
              {f.heading}
            </h2>
            <CardWall cards={filterCards(tarotCards, f.id, "")} search={search} />
          </section>
        ))
      ) : cards.length ? (
        <div className="mt-10">
          <CardWall cards={cards} search={search} />
        </div>
      ) : (
        <div className="mt-20 flex flex-col items-center gap-5 text-center">
          <img src="/art/magpie.webp" alt="" className="w-48" />
          <p className="text-lg">No cards match “{query}”.</p>
          <button type="button" className="btn" onClick={() => setSearchParams({}, { replace: true })}>
            Show all cards
          </button>
        </div>
      )}
    </div>
    </>
  );
}
