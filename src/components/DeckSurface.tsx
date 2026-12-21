import { Link } from "react-router-dom";
import { DeckCard } from "./DeckCard";
import { TarotCardImage } from "./TarotCardImage";
import {
  ELEMENT_THEMES,
  formatCardMetaShort,
  formatMajorRoman,
  getCardElement,
  type TarotCard,
} from "../lib/tarot";
import { tarotCardThumbnailPath } from "../lib/tarot/thumbnailPath";

export type DeckGroup = {
  /** Empty string skips the section heading. */
  label: string;
  cards: TarotCard[];
};

export type LibraryViewMode = "gallery" | "compact" | "list";

type DeckSurfaceProps = {
  groups: DeckGroup[];
  listSearch: string;
  reducedMotion: boolean;
  viewMode: LibraryViewMode;
  compareMode?: boolean;
  selectedSlugs?: string[];
  onToggleCompare?: (slug: string) => void;
};

export function DeckSurface({
  groups,
  listSearch,
  reducedMotion,
  viewMode,
  compareMode = false,
  selectedSlugs = [],
  onToggleCompare,
}: DeckSurfaceProps) {
  const selected = new Set(selectedSlugs);
  let globalIndex = 0;

  return (
    <div className="mx-auto w-full max-w-[1680px] px-4 pb-28 pt-8 sm:px-6 lg:px-8">
      <div className="space-y-14 sm:space-y-16">
        {groups.map((group) => (
          <section key={group.label || "deck"} aria-label={group.label || "Cards"}>
            {group.label ? (
              <div className="mb-6 flex items-baseline justify-between border-b border-line/70 pb-3 sm:mb-8">
                <h2 className="font-mono text-[11px] uppercase tracking-label text-ochre/90">
                  {group.label}
                </h2>
                <span className="font-mono text-[10px] tabular-nums text-faint">
                  {group.cards.length} {group.cards.length === 1 ? "card" : "cards"}
                </span>
              </div>
            ) : null}

            {viewMode === "gallery" || viewMode === "compact" ? (
              <div
                className={
                  viewMode === "compact"
                    ? "grid items-start gap-x-2.5 gap-y-5 [grid-template-columns:repeat(auto-fill,minmax(5.5rem,1fr))] sm:gap-x-3 sm:[grid-template-columns:repeat(auto-fill,minmax(6.5rem,1fr))] lg:[grid-template-columns:repeat(auto-fill,minmax(7.25rem,1fr))]"
                    : "grid items-start gap-x-3 gap-y-7 [grid-template-columns:repeat(auto-fill,minmax(7.25rem,1fr))] sm:gap-x-4 sm:gap-y-8 sm:[grid-template-columns:repeat(auto-fill,minmax(8.75rem,1fr))] md:[grid-template-columns:repeat(auto-fill,minmax(9.5rem,1fr))] lg:[grid-template-columns:repeat(auto-fill,minmax(10.5rem,1fr))]"
                }
              >
                {group.cards.map((card) => {
                  const i = globalIndex++;
                  return (
                    <DeckCard
                      key={card.id}
                      card={card}
                      index={i}
                      search={listSearch}
                      reducedMotionPref={reducedMotion}
                      compact={viewMode === "compact"}
                      compareMode={compareMode}
                      selected={selected.has(card.slug)}
                      onToggleCompare={onToggleCompare}
                    />
                  );
                })}
              </div>
            ) : (
              <ul className="obsidian-panel divide-y divide-line/60">
                {group.cards.map((card) => {
                  const isSel = selected.has(card.slug);
                  const to = {
                    pathname: `/cards/${card.slug}`,
                    search: listSearch ? `?${listSearch}` : "",
                  } as const;
                  const keywords = card.meanings.upright.keywords.slice(0, 4);
                  const el = getCardElement(card);
                  const elTheme = el ? ELEMENT_THEMES[el] : null;
                  const roman = card.arcana === "major" ? formatMajorRoman(card.number) : "";

                  const rowContent = (
                    <div className="flex items-center gap-4 px-4 py-3.5 transition-colors group-hover:bg-inset/75 sm:gap-5 sm:px-5">
                      <div className="h-16 w-11 shrink-0 overflow-hidden border border-line/70 bg-void">
                        <TarotCardImage
                          src={tarotCardThumbnailPath(card.imagePath)}
                          highResSrc={card.imagePath}
                          alt=""
                          className="h-full w-full object-contain object-center"
                          loading="lazy"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          {roman ? (
                            <span className="font-mono text-[10px] text-ochre/85">{roman}</span>
                          ) : null}
                          <span className="font-display text-base font-medium text-bone group-hover:text-bone-50">
                            {card.name}
                          </span>
                          <span className="font-mono text-[10px] uppercase tracking-wider text-faint">
                            {formatCardMetaShort(card)}
                          </span>
                          {elTheme ? (
                            <span className={`font-mono text-[10px] ${elTheme.textClass}`}>
                              {elTheme.sigil} {elTheme.label}
                            </span>
                          ) : null}
                        </div>
                        {keywords.length ? (
                          <p className="mt-1 truncate font-mono text-[11px] text-ochre/80">
                            {keywords.join(" · ")}
                          </p>
                        ) : null}
                        {card.meanings.upright.summary ? (
                          <p className="mt-1 line-clamp-1 font-body text-sm text-muted">
                            {card.meanings.upright.summary}
                          </p>
                        ) : null}
                      </div>

                      {compareMode ? (
                        <span
                          aria-hidden
                          className={[
                            "flex h-7 w-7 shrink-0 items-center justify-center border font-mono text-xs transition-colors",
                            isSel
                              ? "border-ochre bg-ochre text-void font-semibold"
                              : "border-line text-muted group-hover:border-line-strong",
                          ].join(" ")}
                        >
                          {isSel ? "✓" : "+"}
                        </span>
                      ) : (
                        <span className="hidden shrink-0 font-mono text-xs text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-bone sm:inline">
                          →
                        </span>
                      )}
                    </div>
                  );

                  return (
                    <li key={card.id}>
                      {compareMode ? (
                        <button
                          type="button"
                          aria-pressed={isSel}
                          onClick={() => onToggleCompare?.(card.slug)}
                          className={[
                            "group block w-full text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ochre/70",
                            isSel ? "bg-inset/80" : "",
                          ].join(" ")}
                        >
                          {rowContent}
                        </button>
                      ) : (
                        <Link
                          to={to}
                          className="group block focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ochre/70"
                        >
                          {rowContent}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
