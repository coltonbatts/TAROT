import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { soundscape } from "../lib/audio/soundscape";
import { randomSeed, readingQuery, todaySeed } from "../lib/deck/reading";
import { SPREADS } from "../lib/deck/spreads";
import { runViewTransition } from "../lib/navigation/viewTransition";
import { filterCards, tarotCards, type TarotCard } from "../lib/tarot";
import { tidyKeywords } from "../lib/ui/words";
import { CardArt } from "./CardArt";
import { ArrowIcon, CloseIcon, SearchIcon } from "./Icons";

type ActionItem = {
  id: string;
  title: string;
  /** Extra words that should find this item. */
  words: string;
  note?: string;
  card?: TarotCard;
  onSelect: () => void;
};

type CommandPaletteProps = {
  open: boolean;
  onClose: () => void;
};

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const go = (to: string) => {
    soundscape.playTick();
    onClose();
    runViewTransition(() => navigate(to));
  };

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIdx(0);
      window.requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const items = useMemo<ActionItem[]>(() => {
    const q = query.trim().toLowerCase();

    const action = (id: string, title: string, words: string, to: string): ActionItem => ({
      id,
      title,
      words,
      onSelect: () => go(to),
    });
    const pages = [
      action("today", "Today’s card", "daily home", "/"),
      action("read", "Do a reading", "spread deal", `/reading?${readingQuery(todaySeed(), "journey", false)}`),
      action("own", "Use my own cards", "enter drew draw deck physical reading", "/reading?spread=draw&mine="),
      action("cards", "All cards", "library deck browse", "/cards"),
      action("learn", "Learn the basics", "help beginner how", "/learn"),
      action("atlas", "Atlas", "map connections constellation", "/atlas"),
      action("tree", "Tree of Life", "kabbalah etz chaim sephiroth", "/atlas?mode=tree"),
      action("compare", "Compare cards", "side by side", "/compare"),
      action("study", "Study", "golden dawn sources reversals", "/system"),
    ];
    const spreads = SPREADS.map((s) =>
      action(
        `spread-${s.id}`,
        `Deal ${s.name}`,
        `spread reading ${s.positions.length}`,
        `/reading?${readingQuery(randomSeed(), s.id, false)}`,
      ),
    );
    const sound: ActionItem = {
      id: "sound",
      title: soundscape.isEnabled() ? "Turn card sounds off" : "Turn card sounds on",
      words: "audio mute",
      onSelect: () => {
        soundscape.toggle();
        onClose();
      },
    };

    if (!q) return [...pages, ...spreads, sound];

    const cards: ActionItem[] = filterCards(tarotCards, "all", q)
      .slice(0, 12)
      .map((card) => ({
        id: `card-${card.slug}`,
        title: card.name,
        words: "",
        note: tidyKeywords(card.meanings.upright.keywords).join(", "),
        card,
        onSelect: () => go(`/cards/${card.slug}`),
      }));
    return [
      ...cards,
      ...[...pages, ...spreads, sound].filter((a) =>
        `${a.title} ${a.words}`.toLowerCase().includes(q),
      ),
    ];
  }, [query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => (items.length ? (i + 1) % items.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        items[activeIdx]?.onSelect();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, items, activeIdx, onClose]);

  useEffect(() => {
    const activeEl = listRef.current?.querySelector(`[data-idx="${activeIdx}"]`);
    if (activeEl instanceof HTMLElement) {
      activeEl.scrollIntoView({ block: "nearest" });
    }
  }, [activeIdx]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-[10vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Search"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="obsidian-panel w-full max-w-xl overflow-hidden shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line py-2 pl-5 pr-2">
          <SearchIcon className="shrink-0" />
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={items[activeIdx] ? `search-${items[activeIdx].id}` : undefined}
            aria-label="Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a card or a page"
            className="h-12 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-faint focus-visible:outline-none"
          />
          <button type="button" onClick={onClose} aria-label="Close search" className="icon-btn">
            <CloseIcon />
          </button>
        </div>
        <ul ref={listRef} id="search-results" role="listbox" className="max-h-[60vh] overflow-y-auto p-2">
          {items.length === 0 ? (
            <li className="px-4 py-10 text-center text-muted">Nothing found for “{query}”.</li>
          ) : (
            items.map((item, idx) => (
              <li
                key={item.id}
                id={`search-${item.id}`}
                data-idx={idx}
                role="option"
                aria-selected={idx === activeIdx}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={item.onSelect}
                className={`flex min-h-12 cursor-pointer items-center gap-4 rounded-xl px-3 py-2 ${
                  idx === activeIdx ? "bg-inset" : ""
                }`}
              >
                {item.card ? (
                  <span className="block w-10 shrink-0">
                    <CardArt card={item.card} />
                  </span>
                ) : null}
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-medium leading-tight">{item.title}</span>
                  {item.note ? <span className="block truncate text-sm text-muted">{item.note}</span> : null}
                </span>
                {idx === activeIdx ? <ArrowIcon width={20} height={20} /> : null}
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const rows = [
    ["⌘ K", "Search"],
    ["/", "Search the cards page"],
    ["← →", "Previous or next card"],
    ["R", "Turn a card upside down"],
    ["Z", "Zoom in on a card"],
    ["C", "Compare a card"],
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="obsidian-panel w-full max-w-md p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl">Keyboard shortcuts</h2>
          <button type="button" autoFocus onClick={onClose} aria-label="Close" className="icon-btn">
            <CloseIcon />
          </button>
        </div>
        <dl className="mt-4 space-y-3">
          {rows.map(([keys, what]) => (
            <div key={keys} className="flex items-center justify-between gap-4">
              <dt>{what}</dt>
              <dd className="rounded-lg bg-inset px-2.5 py-1 font-semibold">{keys}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
