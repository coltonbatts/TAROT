import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { soundscape } from "../lib/audio/soundscape";
import { randomSeed, readingQuery, todaySeed } from "../lib/deck/reading";
import { SPREADS } from "../lib/deck/spreads";
import { runViewTransition } from "../lib/navigation/viewTransition";
import {
  ELEMENT_THEMES,
  filterCards,
  formatCardMetaShort,
  formatMajorRoman,
  getCardElement,
  tarotCards,
  type TarotCard,
} from "../lib/tarot";
import { tarotCardThumbnailPath } from "../lib/tarot/thumbnailPath";
import { TarotCardImage } from "./TarotCardImage";

type ActionItem = {
  id: string;
  section: "Navigation" | "Spreads" | "Cards" | "Tools";
  title: string;
  subtitle: string;
  badge?: string;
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

    const navActions: ActionItem[] = [
      {
        id: "nav-library",
        section: "Navigation",
        title: "The Complete Deck",
        subtitle: "Browse & filter all 78 Pamela Colman Smith cards",
        badge: "Library",
        onSelect: () => go("/"),
      },
      {
        id: "nav-reading",
        section: "Navigation",
        title: "Reading Table",
        subtitle: "Deterministic spreads with Elemental Dignity synthesis",
        badge: "Reading",
        onSelect: () => go(`/reading?${readingQuery(todaySeed(), "journey", false)}`),
      },
      {
        id: "nav-atlas",
        section: "Navigation",
        title: "Constellation & Tree of Life Atlas",
        subtitle: "Interactive 78-card relationship map & Kabbalistic Etz Chaim",
        badge: "Atlas",
        onSelect: () => go("/atlas"),
      },
      {
        id: "nav-compare",
        section: "Navigation",
        title: "Compare Studio",
        subtitle: "Side-by-side Elemental Dignity matrix & correspondences",
        badge: "Compare",
        onSelect: () => go("/compare"),
      },
      {
        id: "nav-study",
        section: "Navigation",
        title: "Golden Dawn Study Reference",
        subtitle: "Attributed sources, suits, pip grammar, reversals & paths",
        badge: "Study",
        onSelect: () => go("/system"),
      },
    ];

    const spreadActions: ActionItem[] = SPREADS.map((s) => ({
      id: `spread-${s.id}`,
      section: "Spreads",
      title: `Deal ${s.name}`,
      subtitle: `${s.positions.length} ${s.positions.length === 1 ? "card" : "cards"} · ${s.note}`,
      badge: `${s.positions.length} cards`,
      onSelect: () => go(`/reading?${readingQuery(randomSeed(), s.id, false)}`),
    }));

    const toolActions: ActionItem[] = [
      {
        id: "tool-daily",
        section: "Tools",
        title: "Today's Single Draw",
        subtitle: `Deterministic seed #${todaySeed()}`,
        badge: "Daily",
        onSelect: () => go(`/reading?${readingQuery(todaySeed(), "draw", false)}`),
      },
      {
        id: "tool-tree",
        section: "Tools",
        title: "Open Tree of Life (Etz Chaim)",
        subtitle: "10 Sephiroth & 22 Major Arcana paths",
        badge: "Kabbalah",
        onSelect: () => go("/atlas?mode=tree"),
      },
      {
        id: "tool-audio",
        section: "Tools",
        title: soundscape.isEnabled() ? "Mute Acoustic Soundscape" : "Enable Acoustic Soundscape",
        subtitle: "Procedural parchment flip & harmonic Major Arcana chimes",
        badge: soundscape.isEnabled() ? "On" : "Off",
        onSelect: () => {
          soundscape.toggle();
          onClose();
        },
      },
    ];

    const matchedCards = q
      ? filterCards(tarotCards, "all", q).slice(0, 12)
      : tarotCards.slice(0, 6);

    const cardActions: ActionItem[] = matchedCards.map((card) => {
      const el = getCardElement(card);
      const roman = card.arcana === "major" ? formatMajorRoman(card.number) : "";
      return {
        id: `card-${card.slug}`,
        section: "Cards",
        title: roman ? `${roman} · ${card.name}` : card.name,
        subtitle: [
          formatCardMetaShort(card),
          el ? ELEMENT_THEMES[el].label : null,
          card.meanings.upright.keywords.slice(0, 3).join(", "),
        ]
          .filter(Boolean)
          .join(" — "),
        badge: el ? ELEMENT_THEMES[el].sigil : "✦",
        card,
        onSelect: () => go(`/cards/${card.slug}`),
      };
    });

    if (!q) {
      return [...navActions, ...spreadActions.slice(0, 3), ...toolActions, ...cardActions];
    }

    const matchAction = (a: ActionItem) =>
      `${a.title} ${a.subtitle} ${a.badge ?? ""}`.toLowerCase().includes(q);

    return [
      ...cardActions,
      ...spreadActions.filter(matchAction),
      ...navActions.filter(matchAction),
      ...toolActions.filter(matchAction),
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
      className="fixed inset-0 z-50 flex items-start justify-center bg-void/75 px-4 pt-[12vh] backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="obsidian-panel animate-fade-up w-full max-w-2xl overflow-hidden border-line-strong">
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
          <span className="font-mono text-xs text-ochre" aria-hidden>
            ✦
          </span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any card, spread, element, astrology, or route…"
            className="min-w-0 flex-1 bg-transparent font-body text-base text-bone outline-none placeholder:text-faint"
          />
          <kbd className="border border-line bg-void px-1.5 py-0.5 font-mono text-[10px] text-faint">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <ul
          ref={listRef}
          className="max-h-[56vh] overflow-y-auto divide-y divide-line/40 p-1.5"
          role="listbox"
        >
          {items.length === 0 ? (
            <li className="px-4 py-10 text-center font-body text-sm text-muted">
              No matching cards or commands for &ldquo;{query}&rdquo;.
            </li>
          ) : (
            items.map((item, idx) => {
              const active = idx === activeIdx;
              const prevSection = idx > 0 ? items[idx - 1]?.section : null;
              const showHeader = prevSection !== item.section;

              return (
                <li key={item.id} className="border-none">
                  {showHeader ? (
                    <div className="px-3 pb-1 pt-2.5 font-mono text-[9px] uppercase tracking-label text-faint">
                      {item.section}
                    </div>
                  ) : null}
                  <button
                    type="button"
                    data-idx={idx}
                    role="option"
                    aria-selected={active}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={item.onSelect}
                    className={[
                      "flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors",
                      active
                        ? "bg-inset text-bone ring-1 ring-inset ring-ochre/45"
                        : "text-muted hover:bg-inset/50 hover:text-bone",
                    ].join(" ")}
                  >
                    {item.card ? (
                      <div className="h-10 w-7 shrink-0 overflow-hidden border border-line/70 bg-void">
                        <TarotCardImage
                          src={tarotCardThumbnailPath(item.card.imagePath)}
                          highResSrc={item.card.imagePath}
                          alt=""
                          className="h-full w-full object-contain"
                        />
                      </div>
                    ) : (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-line/70 bg-void font-mono text-[11px] text-ochre/90">
                        {item.section === "Spreads"
                          ? "◈"
                          : item.section === "Tools"
                            ? "◎"
                            : "→"}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-medium text-bone">
                        {item.title}
                      </p>
                      <p className="truncate font-mono text-[10px] text-faint">{item.subtitle}</p>
                    </div>
                    {item.badge ? (
                      <span className="shrink-0 border border-line/70 bg-void/80 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-muted">
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })
          )}
        </ul>

        {/* Footer hints */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-void/70 px-4 py-2 font-mono text-[10px] text-faint">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>ESC Close</span>
          </div>
          <span>78 cards · 5 spreads · Tree of Life</span>
        </div>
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

  const groups = [
    {
      title: "Global",
      rows: [
        ["⌘ K / Ctrl K", "Open Command Palette"],
        ["/", "Focus Library search"],
        ["?", "Toggle Keyboard Shortcuts"],
      ],
    },
    {
      title: "Card Detail Stage",
      rows: [
        ["← / →", "Previous / Next card in deck"],
        ["R", "Flip Upright ↔ Reversed"],
        ["Z", "Toggle 2.5× Archival Inspection Loupe"],
        ["C", "Open card in Compare Studio"],
      ],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-void/75 px-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="obsidian-panel animate-fade-up w-full max-w-md border-line-strong p-6">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h2 className="font-mono text-[10px] uppercase tracking-label text-ochre">
            Keyboard Shortcuts
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="font-mono text-xs text-muted hover:text-bone"
          >
            ESC
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {groups.map((g) => (
            <div key={g.title} className="space-y-2.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-faint">
                {g.title}
              </p>
              <dl className="space-y-2">
                {g.rows.map(([keys, desc]) => (
                  <div key={keys} className="flex items-center justify-between gap-4 text-sm">
                    <dt className="font-body text-bone/90">{desc}</dt>
                    <dd className="shrink-0 border border-line bg-void px-2 py-0.5 font-mono text-[10px] text-ochre">
                      {keys}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
