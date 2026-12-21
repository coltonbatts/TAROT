import type { ReactNode } from "react";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CardStage } from "./CardStage";
import { soundscape } from "../lib/audio/soundscape";
import {
  ELEMENT_THEMES,
  formatArcanaHeading,
  formatMajorRoman,
  formatReferenceMetaLine,
  getCardElement,
  getResolvedRelationshipGroups,
  type TarotCard,
  type TarotOrientation,
} from "../lib/tarot";
import type { FidelityMajorCard } from "../lib/tarot/fidelityTypes";
import { tarotCardDetailPath } from "../lib/tarot/thumbnailPath";

const AttributedMajorDetailLazy = lazy(() =>
  import("./AttributedMajorDetail").then((m) => ({ default: m.AttributedMajorDetail })),
);

function hasText(value: string | undefined | null): boolean {
  return Boolean(value && value.trim());
}

/** Split dataset `detailed` text on blank lines into paragraphs for reading. */
function meaningParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim().replace(/\n/g, " "))
    .filter(Boolean);
}

type StudyDisclosureProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  defaultOpen?: boolean;
};

function StudyDisclosure({ title, subtitle, children, defaultOpen = false }: StudyDisclosureProps) {
  return (
    <details
      open={defaultOpen}
      className="obsidian-panel group text-left motion-safe:transition-colors motion-safe:duration-200 hover:border-line-strong"
    >
      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 space-y-1">
          <span className="block font-mono text-[10px] uppercase tracking-label text-muted motion-safe:transition-colors motion-safe:duration-200 group-hover:text-bone/85 group-open:text-ochre">
            {title}
          </span>
          {subtitle ? (
            <span className="block font-body text-sm leading-snug text-bone/65">{subtitle}</span>
          ) : null}
        </span>
        <span
          className="mt-0.5 shrink-0 font-mono text-[11px] text-faint motion-safe:transition-transform motion-safe:duration-200 group-open:rotate-180 group-open:text-bone"
          aria-hidden
        >
          ↓
        </span>
      </summary>
      <div className="border-t border-line/80 bg-void/40 px-5 pb-6 pt-4">{children}</div>
    </details>
  );
}

type CardLinkListProps = {
  cards: TarotCard[];
  backSearch?: string;
};

function CardLinkList({ cards, backSearch }: CardLinkListProps) {
  if (!cards.length) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {cards.map((r) => (
        <li key={r.slug}>
          <Link
            to={{
              pathname: `/cards/${r.slug}`,
              search: backSearch ? `?${backSearch}` : "",
            }}
            className="inline-flex border border-line bg-inset px-2.5 py-1 font-mono text-xs text-bone/90 transition hover:border-ochre/60 hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
          >
            {r.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}

const ORIENTATION_PARAM = "orientation";

type OrientationToggleProps = {
  value: TarotOrientation;
  onChange: (next: TarotOrientation) => void;
};

function OrientationToggle({ value, onChange }: OrientationToggleProps) {
  return (
    <div
      className="inline-flex w-full border border-line bg-void p-1 sm:w-auto"
      role="group"
      aria-label="Reading orientation"
    >
      {(["upright", "reversed"] as const).map((o) => {
        const isActive = value === o;
        const label = o === "upright" ? "Upright" : "Reversed";
        return (
          <button
            key={o}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(o)}
            className={[
              "min-w-0 flex-1 px-4 py-2 font-mono text-[10px] uppercase tracking-label transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ochre sm:min-w-[6.5rem]",
              isActive
                ? "bg-blood/35 text-bone shadow-[inset_0_0_0_1px_rgba(231,226,217,0.16)]"
                : "text-muted hover:text-bone",
            ].join(" ")}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

type CardReferenceBodyProps = {
  card: TarotCard;
  /** Library query string (no leading `?`) to preserve when linking to related cards. */
  backSearch?: string;
  /** When true, upright/reversed follows `?orientation=` (card detail page). */
  syncOrientationInUrl?: boolean;
  /** Fixed orientation when not syncing to URL (e.g. embedded previews). */
  orientation?: TarotOrientation;
  loupeEnabled?: boolean;
  onToggleLoupe?: () => void;
};

export function CardReferenceBody({
  card,
  backSearch,
  syncOrientationInUrl = false,
  orientation: orientationProp,
  loupeEnabled = false,
  onToggleLoupe,
}: CardReferenceBodyProps) {
  const [searchParams, setSearchParams] = useSearchParams();

  const activeOrientation: TarotOrientation = useMemo(() => {
    if (!syncOrientationInUrl) return orientationProp ?? "upright";
    return searchParams.get(ORIENTATION_PARAM) === "reversed" ? "reversed" : "upright";
  }, [syncOrientationInUrl, orientationProp, searchParams]);

  function setOrientation(next: TarotOrientation) {
    if (!syncOrientationInUrl) return;
    if (next !== activeOrientation) {
      soundscape.playCardFlip(card.arcana === "major");
    }
    const nextParams = new URLSearchParams(searchParams);
    if (next === "reversed") nextParams.set(ORIENTATION_PARAM, "reversed");
    else nextParams.delete(ORIENTATION_PARAM);
    setSearchParams(nextParams, { replace: true });
  }

  const [fidelityMajor, setFidelityMajor] = useState<FidelityMajorCard | null>(null);
  const [fidelityLoading, setFidelityLoading] = useState(false);

  useEffect(() => {
    if (card.arcana !== "major") {
      setFidelityMajor(null);
      setFidelityLoading(false);
      return;
    }
    setFidelityLoading(true);
    let cancelled = false;
    void import("../lib/tarot/attributedMajors").then((mod) => {
      if (cancelled) return;
      setFidelityMajor(mod.getFidelityMajorForCard(card));
      setFidelityLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [card]);

  const relationships = getResolvedRelationshipGroups(card);
  const sym = card.symbolismDetail;
  const hasSymbolismStructure =
    sym &&
    (sym.objects.length > 0 || sym.colors.length > 0 || hasText(sym.direction));
  const hasSymbolismProse = hasText(card.symbolism) && !hasSymbolismStructure;
  const hasSuitPhilosophy = Boolean(
    card.suitPhilosophy &&
      (hasText(card.suitPhilosophy.element) ||
        hasText(card.suitPhilosophy.domain) ||
        hasText(card.suitPhilosophy.shadow) ||
        hasText(card.suitPhilosophy.logic) ||
        card.suitPhilosophy.progression.length > 0),
  );
  const hasPatterns =
    hasText(card.interpretationPatterns.developmentalRole) ||
    card.interpretationPatterns.systemLinks.length > 0 ||
    card.interpretationPatterns.reversalModes.length > 0;
  const hasRelationshipGroups =
    relationships.similar.length > 0 ||
    relationships.contrasting.length > 0 ||
    relationships.previous.length > 0 ||
    relationships.next.length > 0;

  const activeMeaning = card.meanings[activeOrientation];
  const km = card.knowledgeMetadata;
  const hasCorrespondences = Boolean(
    km &&
      (hasText(km.element) ||
        hasText(km.astrology) ||
        hasText(km.hebrewLetter) ||
        hasText(km.qabalisticPath) ||
        hasText(km.chakra) ||
        hasText(km.elementalComposite)),
  );
  const sem = card.symbolismSemantics;
  const hasSymbolismSemantics = Boolean(
    sem && (hasText(sem.interpretation) || sem.imagery.length > 0),
  );
  const detailedDiffersFromSummary =
    hasText(activeMeaning.detailed) &&
    activeMeaning.detailed.trim() !== activeMeaning.summary.trim();

  const hasGrammarSection =
    hasText(card.archetype) ||
    hasText(card.numerology) ||
    hasText(card.suitMeaning) ||
    hasSuitPhilosophy;

  const grammarSubtitleParts: string[] = [];
  if (hasText(card.archetype)) grammarSubtitleParts.push("Archetype");
  if (hasText(card.numerology)) grammarSubtitleParts.push("Numerology");
  if (hasText(card.suitMeaning) || hasSuitPhilosophy) grammarSubtitleParts.push("Suit");

  const hasStudyDisclosures =
    hasCorrespondences ||
    hasGrammarSection ||
    hasText(card.description) ||
    hasPatterns ||
    hasRelationshipGroups ||
    fidelityMajor ||
    (card.arcana === "major" && fidelityLoading);

  function cycleOrientation() {
    setOrientation(activeOrientation === "upright" ? "reversed" : "upright");
  }

  return (
    <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(300px,420px)_minmax(0,1fr)] lg:gap-16">
      {/* Left column: Sticky Card Stage */}
      <aside className="flex flex-col items-center lg:sticky lg:top-24">
        <CardStage
          src={tarotCardDetailPath(card.imagePath)}
          highResSrc={card.imagePath}
          alt={card.name}
          orientation={activeOrientation}
          metaLine={formatReferenceMetaLine(card)}
          className="max-w-[min(380px,86vw)] lg:max-w-[390px]"
          loupeEnabled={loupeEnabled}
          onToggleLoupe={onToggleLoupe}
          onOrientationCycle={syncOrientationInUrl ? cycleOrientation : undefined}
        />
      </aside>

      {/* Right column: Editorial Reading & Study */}
      <div className="min-w-0 space-y-10">
        {/* Card Heading */}
        <header className="space-y-3 border-b border-line pb-8">
          <p className="font-mono text-[11px] uppercase tracking-label text-ochre/90">
            {card.arcana === "major" && card.number != null
              ? `${formatArcanaHeading(card)} · ${formatMajorRoman(card.number)}`
              : formatArcanaHeading(card)}
          </p>
          <h1 className="font-display text-[clamp(2.25rem,5vw,3.75rem)] font-medium leading-[0.98] tracking-tight text-balance text-bone">
            {card.name}
          </h1>
          {hasCorrespondences && km ? (
            <div className="flex flex-wrap gap-2 pt-2">
              {(() => {
                const el = getCardElement(card);
                const elTheme = el ? ELEMENT_THEMES[el] : null;
                return elTheme ? (
                  <span
                    className={`border bg-panel/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${elTheme.borderClass} ${elTheme.textClass}`}
                  >
                    {elTheme.sigil} {km.element || elTheme.label}
                  </span>
                ) : null;
              })()}
              {[km.astrology, km.hebrewLetter].filter(hasText).map((tag) => (
                <span
                  key={tag}
                  className="obsidian-chip px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-muted"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </header>

        {/* Primary Reading Panel */}
        <section className="obsidian-panel p-5 sm:p-7" aria-label="Card reading">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-label text-ochre/90">
                Reading · {activeOrientation}
              </p>
              <p className="font-body text-sm leading-relaxed text-muted">
                {activeOrientation === "upright"
                  ? "Direct axis — conscious emphasis and outward flow."
                  : "Inverted axis — shadow emphasis and internal pressure."}
              </p>
            </div>
            {syncOrientationInUrl ? (
              <OrientationToggle value={activeOrientation} onChange={setOrientation} />
            ) : null}
          </div>

          <div className="mt-7 space-y-6 border-t border-line/80 pt-7">
            {activeMeaning.keywords.length > 0 ? (
              <ul className="flex flex-wrap gap-2" aria-label="Keywords">
                {activeMeaning.keywords.map((kw) => (
                  <li
                    key={kw}
                    className="border border-line/80 bg-inset px-2.5 py-1 font-mono text-[11px] text-bone/90"
                  >
                    {kw}
                  </li>
                ))}
              </ul>
            ) : null}

            {hasText(activeMeaning.summary) ? (
              <p className="max-w-prose font-body text-[1.125rem] leading-[1.7] text-bone">
                {activeMeaning.summary}
              </p>
            ) : null}

            {detailedDiffersFromSummary ? (
              <details className="group max-w-prose border border-line bg-void/60" open>
                <summary className="cursor-pointer list-none px-4 py-3 font-mono text-[10px] uppercase tracking-label text-muted transition-colors hover:text-bone group-open:border-b group-open:border-line group-open:text-ochre [&::-webkit-details-marker]:hidden">
                  <span className="inline-flex items-center gap-2">
                    Deeper reading
                    <span className="text-faint transition-transform duration-200 group-open:rotate-180">
                      ↓
                    </span>
                  </span>
                </summary>
                <div className="space-y-4 px-4 pb-5 pt-4">
                  {meaningParagraphs(activeMeaning.detailed).map((para, i) => (
                    <p key={i} className="font-body text-[0.96875rem] leading-[1.8] text-bone/85">
                      {para}
                    </p>
                  ))}
                </div>
              </details>
            ) : hasText(activeMeaning.detailed) ? (
              <div className="max-w-prose space-y-4">
                {meaningParagraphs(activeMeaning.detailed).map((para, i) => (
                  <p key={i} className="font-body text-[0.96875rem] leading-[1.8] text-bone/85">
                    {para}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        {/* Symbolism */}
        {hasSymbolismSemantics && sem ? (
          <section
            className="border-l-2 border-ochre/45 pl-5 sm:pl-7"
            aria-labelledby="symbolism-heading"
          >
            <h2
              id="symbolism-heading"
              className="mb-5 font-mono text-[10px] uppercase tracking-label text-ochre/90"
            >
              Symbolism
            </h2>
            <div className="max-w-prose space-y-5 text-sm leading-relaxed text-muted">
              {hasText(sem.interpretation) ? (
                <p className="text-base leading-relaxed text-bone/90">{sem.interpretation}</p>
              ) : null}
              {sem.imagery.length > 0 ? (
                <div>
                  <h3 className="mb-2 font-mono text-[10px] uppercase tracking-label text-muted">
                    Imagery
                  </h3>
                  <ul className="list-inside list-disc space-y-1.5 marker:text-ochre/60">
                    {sem.imagery.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {sym && sym.colors.length > 0 ? (
                <div>
                  <h3 className="mb-2 font-mono text-[10px] uppercase tracking-label text-muted">
                    Colors
                  </h3>
                  <p>{sym.colors.join(" · ")}</p>
                </div>
              ) : null}
              {sym && hasText(sym.direction) ? (
                <div>
                  <h3 className="mb-2 font-mono text-[10px] uppercase tracking-label text-muted">
                    Direction
                  </h3>
                  <p className="whitespace-pre-line">{sym.direction}</p>
                </div>
              ) : null}
            </div>
          </section>
        ) : hasSymbolismStructure && sym ? (
          <section
            className="border-l-2 border-ochre/45 pl-5 sm:pl-7"
            aria-labelledby="symbolism-heading"
          >
            <h2
              id="symbolism-heading"
              className="mb-5 font-mono text-[10px] uppercase tracking-label text-ochre/90"
            >
              Symbolism
            </h2>
            <div className="max-w-prose space-y-5 text-sm leading-relaxed text-muted">
              {sym.objects.length > 0 ? (
                <div>
                  <h3 className="mb-2 font-mono text-[10px] uppercase tracking-label text-muted">
                    Imagery
                  </h3>
                  <ul className="list-inside list-disc space-y-1.5 marker:text-ochre/60">
                    {sym.objects.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {sym.colors.length > 0 ? (
                <div>
                  <h3 className="mb-2 font-mono text-[10px] uppercase tracking-label text-muted">
                    Colors
                  </h3>
                  <p>{sym.colors.join(" · ")}</p>
                </div>
              ) : null}
              {hasText(sym.direction) ? (
                <div>
                  <h3 className="mb-2 font-mono text-[10px] uppercase tracking-label text-muted">
                    Direction
                  </h3>
                  <p className="whitespace-pre-line">{sym.direction}</p>
                </div>
              ) : null}
            </div>
          </section>
        ) : hasSymbolismProse ? (
          <section
            className="border-l-2 border-ochre/45 pl-5 sm:pl-7"
            aria-labelledby="symbolism-heading"
          >
            <h2
              id="symbolism-heading"
              className="mb-5 font-mono text-[10px] uppercase tracking-label text-ochre/90"
            >
              Symbolism
            </h2>
            <p className="max-w-prose whitespace-pre-line text-sm leading-relaxed text-muted">
              {card.symbolism}
            </p>
          </section>
        ) : null}

        {/* Study Disclosures */}
        {hasStudyDisclosures ? (
          <div className="space-y-3">
            <h2 className="font-mono text-[10px] uppercase tracking-label text-faint">
              Study &amp; Attribution
            </h2>
            <div className="flex flex-col gap-3">
              {hasCorrespondences && km ? (
                <StudyDisclosure
                  title="Correspondences"
                  subtitle="Elements, astrology, letters, paths"
                  defaultOpen
                >
                  <dl className="grid max-w-prose grid-cols-1 gap-x-8 gap-y-3 font-mono text-xs leading-relaxed text-muted sm:grid-cols-2">
                    {hasText(km.element) ? (
                      <>
                        <dt className="text-faint">Element</dt>
                        <dd className="text-bone/90">{km.element}</dd>
                      </>
                    ) : null}
                    {hasText(km.astrology) ? (
                      <>
                        <dt className="text-faint">Astrology</dt>
                        <dd className="text-bone/90">{km.astrology}</dd>
                      </>
                    ) : null}
                    {hasText(km.hebrewLetter) ? (
                      <>
                        <dt className="text-faint">Hebrew letter</dt>
                        <dd className="text-bone/90">{km.hebrewLetter}</dd>
                      </>
                    ) : null}
                    {hasText(km.qabalisticPath) ? (
                      <>
                        <dt className="text-faint">Path</dt>
                        <dd className="text-bone/90">{km.qabalisticPath}</dd>
                      </>
                    ) : null}
                    {hasText(km.chakra) ? (
                      <>
                        <dt className="text-faint">Chakra</dt>
                        <dd className="text-bone/90">{km.chakra}</dd>
                      </>
                    ) : null}
                    {hasText(km.elementalComposite) ? (
                      <>
                        <dt className="text-faint">Court composite</dt>
                        <dd className="text-bone/90">{km.elementalComposite}</dd>
                      </>
                    ) : null}
                  </dl>
                </StudyDisclosure>
              ) : null}

              {hasGrammarSection ? (
                <StudyDisclosure
                  title="Grammar of the card"
                  subtitle={grammarSubtitleParts.join(" · ")}
                >
                  <div className="max-w-prose space-y-6 text-sm leading-relaxed text-muted">
                    {hasText(card.archetype) ? (
                      <div>
                        <h3 className="mb-1.5 font-mono text-[10px] uppercase tracking-label text-muted">
                          Archetype
                        </h3>
                        <p>{card.archetype}</p>
                      </div>
                    ) : null}
                    {hasText(card.numerology) ? (
                      <div>
                        <h3 className="mb-1.5 font-mono text-[10px] uppercase tracking-label text-muted">
                          Numerology
                        </h3>
                        <p className="whitespace-pre-line font-mono text-sm text-bone/90">
                          {card.numerology}
                        </p>
                      </div>
                    ) : null}
                    {hasText(card.suitMeaning) || hasSuitPhilosophy ? (
                      <div>
                        <h3 className="mb-1.5 font-mono text-[10px] uppercase tracking-label text-muted">
                          Suit logic
                        </h3>
                        <div className="space-y-4">
                          {hasText(card.suitMeaning) ? <p>{card.suitMeaning}</p> : null}
                          {hasSuitPhilosophy && card.suitPhilosophy ? (
                            <>
                              {hasText(card.suitPhilosophy.shadow) ? (
                                <div>
                                  <h4 className="mb-1.5 font-mono text-[10px] uppercase tracking-label text-faint">
                                    Shadow
                                  </h4>
                                  <p>{card.suitPhilosophy.shadow}</p>
                                </div>
                              ) : null}
                              {card.suitPhilosophy.progression.length > 0 ? (
                                <div>
                                  <h4 className="mb-1.5 font-mono text-[10px] uppercase tracking-label text-faint">
                                    Progression
                                  </h4>
                                  <ul className="list-inside list-disc space-y-1 marker:text-faint">
                                    {card.suitPhilosophy.progression.map((item) => (
                                      <li key={item}>{item}</li>
                                    ))}
                                  </ul>
                                </div>
                              ) : null}
                            </>
                          ) : null}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </StudyDisclosure>
              ) : null}

              {hasText(card.description) ? (
                <StudyDisclosure title="Notes" subtitle="Editorial and historical context">
                  <p className="max-w-prose whitespace-pre-line text-sm leading-relaxed text-muted">
                    {card.description}
                  </p>
                </StudyDisclosure>
              ) : null}

              {hasPatterns ? (
                <StudyDisclosure title="Interpretation patterns" subtitle="Systems and reversals">
                  <div className="max-w-prose space-y-5 text-sm leading-relaxed text-muted">
                    {hasText(card.interpretationPatterns.developmentalRole) ? (
                      <div>
                        <h3 className="mb-1.5 font-mono text-[10px] uppercase tracking-label text-muted">
                          Development
                        </h3>
                        <p>{card.interpretationPatterns.developmentalRole}</p>
                      </div>
                    ) : null}
                    {card.interpretationPatterns.systemLinks.length > 0 ? (
                      <div>
                        <h3 className="mb-1.5 font-mono text-[10px] uppercase tracking-label text-muted">
                          System links
                        </h3>
                        <ul className="list-inside list-disc space-y-1 marker:text-faint">
                          {card.interpretationPatterns.systemLinks.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {card.interpretationPatterns.reversalModes.length > 0 ? (
                      <div>
                        <h3 className="mb-1.5 font-mono text-[10px] uppercase tracking-label text-muted">
                          Reversal modes
                        </h3>
                        <ul className="list-inside list-disc space-y-1 marker:text-faint">
                          {card.interpretationPatterns.reversalModes.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                </StudyDisclosure>
              ) : null}

              {hasRelationshipGroups ? (
                <StudyDisclosure title="Relationships" subtitle="Similar, contrasting, sequence">
                  <div className="max-w-prose space-y-5 text-sm leading-relaxed text-muted">
                    {relationships.similar.length > 0 ? (
                      <div>
                        <h3 className="mb-2 font-mono text-[10px] uppercase tracking-label text-muted">
                          Similar
                        </h3>
                        <CardLinkList cards={relationships.similar} backSearch={backSearch} />
                      </div>
                    ) : null}
                    {relationships.contrasting.length > 0 ? (
                      <div>
                        <h3 className="mb-2 font-mono text-[10px] uppercase tracking-label text-muted">
                          Contrasting
                        </h3>
                        <CardLinkList cards={relationships.contrasting} backSearch={backSearch} />
                      </div>
                    ) : null}
                    {relationships.previous.length > 0 || relationships.next.length > 0 ? (
                      <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                          <h3 className="mb-2 font-mono text-[10px] uppercase tracking-label text-muted">
                            Previous
                          </h3>
                          <CardLinkList cards={relationships.previous} backSearch={backSearch} />
                        </div>
                        <div>
                          <h3 className="mb-2 font-mono text-[10px] uppercase tracking-label text-muted">
                            Next
                          </h3>
                          <CardLinkList cards={relationships.next} backSearch={backSearch} />
                        </div>
                      </div>
                    ) : null}
                  </div>
                </StudyDisclosure>
              ) : null}

              {card.arcana === "major" && fidelityLoading ? (
                <p
                  className="border border-dashed border-line px-4 py-3 font-mono text-[10px] text-faint"
                  aria-busy="true"
                >
                  Loading attributed sources…
                </p>
              ) : null}
              {fidelityMajor ? (
                <StudyDisclosure title="Sources" subtitle="Attributed major arcana">
                  <Suspense
                    fallback={
                      <p className="font-mono text-[10px] text-faint" aria-busy="true">
                        …
                      </p>
                    }
                  >
                    <AttributedMajorDetailLazy fidelity={fidelityMajor} backSearch={backSearch} />
                  </Suspense>
                </StudyDisclosure>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
