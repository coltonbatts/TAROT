import { useEffect, useMemo, useRef, useState } from "react";
import { filterCards, tarotCards, type TarotCard, type TarotCategory } from "../lib/tarot";
import { CardArt } from "./CardArt";
import { CloseIcon, SearchIcon, SuitIcon } from "./Icons";

const GROUPS = [
  { id: "all", label: "All" },
  { id: "major", label: "Major" },
  { id: "wands", label: "Wands" },
  { id: "cups", label: "Cups" },
  { id: "swords", label: "Swords" },
  { id: "pentacles", label: "Pentacles" },
] as const satisfies ReadonlyArray<{ id: TarotCategory; label: string }>;

type CardPickerProps = {
  /** The position being filled, e.g. "Departure". */
  label: string;
  /** Cards already on the table, which can't be drawn twice. */
  used: string[];
  onPick: (card: TarotCard) => void;
  onClose: () => void;
};

/** Find the card you are holding. Mounted only while open. */
export function CardPicker({ label, used, onPick, onClose }: CardPickerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<TarotCategory>("all");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const before = document.activeElement;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    // Ready to type with a keyboard; on a phone, don't cover the cards with one.
    if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      if (before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, []);

  const cards = useMemo(() => filterCards(tarotCards, group, query), [group, query]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={`Which card did you draw? ${label}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-panel p-0 text-bone backdrop:bg-black/55 sm:m-auto sm:h-[86dvh] sm:w-[min(920px,92vw)] sm:rounded-[20px]"
    >
      <div className="flex h-full flex-col">
        <div className="shrink-0 border-b border-line px-4 pb-3 pt-4 sm:px-7 sm:pt-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl leading-tight sm:text-3xl">
                Which card did you draw?
              </h2>
              <p className="mt-0.5 text-muted">{label}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="icon-btn -mr-2 -mt-1"
            >
              <CloseIcon />
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const first = cards.find((c) => !used.includes(c.slug));
              if (query.trim() && first) onPick(first);
            }}
          >
            <label className="mt-3 flex h-12 items-center gap-3 rounded-full border border-line-strong bg-void px-5 focus-within:border-bone">
              <SearchIcon width={20} height={20} className="shrink-0" />
              <span className="sr-only">Search cards</span>
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type its name"
                className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-faint focus-visible:outline-none"
              />
            </label>
          </form>
          <div role="group" aria-label="Show" className="mt-3 grid grid-cols-6 gap-1">
            {GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={group === g.id}
                onClick={() => setGroup(g.id)}
                className={`flex min-w-0 flex-col items-center gap-1 rounded-2xl py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  group === g.id ? "bg-bone text-panel" : "hover:bg-bone/10"
                }`}
              >
                <SuitIcon suit={g.id} />
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-7">
          {cards.length ? (
            <ul className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-5 sm:gap-x-4 md:grid-cols-6">
              {cards.map((card) => {
                const taken = used.includes(card.slug);
                return (
                  <li key={card.slug}>
                    <button
                      type="button"
                      disabled={taken}
                      onClick={() => onPick(card)}
                      className="group block w-full rounded-lg disabled:cursor-not-allowed"
                    >
                      <span
                        className={`block transition-transform duration-200 ${
                          taken ? "opacity-30" : "group-hover:-translate-y-1"
                        }`}
                      >
                        <CardArt card={card} />
                      </span>
                      <span className="mt-2 block text-center text-sm font-medium leading-tight">
                        {card.name}
                        {taken ? <span className="block text-muted">Already used</span> : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-16 text-center text-lg text-muted">No card found for “{query}”.</p>
          )}
        </div>
      </div>
    </dialog>
  );
}
