import type { ReactNode } from "react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CardArt } from "./CardArt";
import { CardStage } from "./CardStage";
import { getCardSymbols, SymbolCrop, type CardSymbol } from "./SymbolCrop";
import { soundscape } from "../lib/audio/soundscape";
import {
  getResolvedRelationshipGroups,
  type TarotCard,
  type TarotOrientation,
} from "../lib/tarot";
import type { FidelityMajorCard } from "../lib/tarot/fidelityTypes";
import { keywordsBeside } from "../lib/ui/words";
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
  children: ReactNode;
};

function StudyDisclosure({ title, children }: StudyDisclosureProps) {
  return (
    <details className="group border-b border-bone/20">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">
        {title}
        <span
          aria-hidden
          className="text-3xl font-light leading-none transition-transform duration-300 group-open:rotate-45"
        >
          +
        </span>
      </summary>
      <div className="pb-7 pt-1">{children}</div>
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
    <ul className="flex flex-wrap gap-4">
      {cards.map((r) => (
        <li key={r.slug} className="w-[84px] sm:w-[96px]">
          <Link
            to={{
              pathname: `/cards/${r.slug}`,
              search: backSearch ? `?${backSearch}` : "",
            }}
            className="group/link block"
          >
            <span className="block transition-transform duration-300 group-hover/link:-translate-y-1">
              <CardArt card={r} />
            </span>
            <span className="mt-2 block text-center text-sm font-medium leading-tight">{r.name}</span>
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
      className="inline-flex rounded-full border border-bone/30 p-1"
      role="group"
      aria-label="Which way up"
    >
      {(["upright", "reversed"] as const).map((o) => (
        <button
          key={o}
          type="button"
          aria-pressed={value === o}
          onClick={() => onChange(o)}
          className={`min-h-10 rounded-full px-5 text-[15px] font-semibold transition-colors ${
            value === o ? "bg-bone text-panel" : "hover:bg-bone/10"
          }`}
        >
          {o === "upright" ? "Upright" : "Reversed"}
        </button>
      ))}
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

  const stageRef = useRef<HTMLElement>(null);
  const [spotlight, setSpotlight] = useState<CardSymbol | null>(null);
  const cardSymbols = getCardSymbols(card.slug);
  useEffect(() => setSpotlight(null), [card.slug]);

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
  const keywords = keywordsBeside(activeMeaning.keywords, activeMeaning.summary, 4);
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


  function cycleOrientation() {
    setOrientation(activeOrientation === "upright" ? "reversed" : "upright");
  }

  return (
    <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] lg:gap-20">
      <aside ref={stageRef} className="flex scroll-mt-4 flex-col items-center lg:sticky lg:top-6">
        <CardStage
          src={tarotCardDetailPath(card.imagePath)}
          highResSrc={card.imagePath}
          alt={card.name}
          orientation={activeOrientation}
          loupeEnabled={loupeEnabled}
          onToggleLoupe={onToggleLoupe}
          onOrientationCycle={syncOrientationInUrl ? cycleOrientation : undefined}
          spotlight={spotlight}
        />
      </aside>

      <div className="min-w-0">
        <h1 className="font-display text-[clamp(2.75rem,6.5vw,5.25rem)] leading-[0.98]">{card.name}</h1>

        {keywords.length > 0 ? (
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-lg font-semibold" aria-label="Keywords">
            {keywords.map((kw) => (
              <li key={kw}>{kw}</li>
            ))}
          </ul>
        ) : null}
        {hasText(activeMeaning.summary) ? (
          <p className="mt-3 max-w-[34rem] text-xl leading-relaxed">{activeMeaning.summary}</p>
        ) : null}
        {syncOrientationInUrl ? (
          <div className="mt-6">
            <OrientationToggle value={activeOrientation} onChange={setOrientation} />
          </div>
        ) : null}

        {cardSymbols.length > 0 ? (
          <section aria-label="Look closer" className="mt-12">
            <h2 className="font-display text-3xl">Look closer</h2>
            <ul className="mt-5 grid grid-cols-3 gap-3 sm:gap-5">
              {cardSymbols.map((symbol) => (
                <li key={symbol.label}>
                  <button
                    type="button"
                    className="group block w-full text-left"
                    aria-label={`Show on the card: ${symbol.label}`}
                    onMouseEnter={() => setSpotlight(symbol)}
                    onMouseLeave={() => setSpotlight(null)}
                    onFocus={() => setSpotlight(symbol)}
                    onBlur={() => setSpotlight(null)}
                    onClick={() => {
                      setSpotlight(symbol);
                      if (window.matchMedia("(max-width: 1023px)").matches) {
                        stageRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
                      }
                    }}
                  >
                    <span className="block overflow-hidden rounded-2xl">
                      <span className="block transition-transform duration-500 group-hover:scale-105">
                        <SymbolCrop card={card} symbol={symbol} />
                      </span>
                    </span>
                    <span className="mt-2.5 block text-sm font-semibold leading-tight sm:text-base">
                      {symbol.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="mt-12 border-t border-bone/20">
          {hasText(activeMeaning.detailed) && detailedDiffersFromSummary ? (
            <StudyDisclosure title="Full meaning">
              <div className="max-w-prose space-y-4 text-lg leading-relaxed">
                {meaningParagraphs(activeMeaning.detailed).map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </StudyDisclosure>
          ) : null}
        {hasSymbolismSemantics && sem ? (
          <StudyDisclosure title="Symbolism">
            <div className="max-w-prose space-y-5 text-base leading-relaxed text-bone/85">
              {hasText(sem.interpretation) ? (
                <p className="text-base leading-relaxed text-bone/90">{sem.interpretation}</p>
              ) : null}
              {sem.imagery.length > 0 ? (
                <div>
                  <h3 className="mb-2 text-base font-semibold text-bone">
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
                  <h3 className="mb-2 text-base font-semibold text-bone">
                    Colors
                  </h3>
                  <p>{sym.colors.join(" · ")}</p>
                </div>
              ) : null}
              {sym && hasText(sym.direction) ? (
                <div>
                  <h3 className="mb-2 text-base font-semibold text-bone">
                    Direction
                  </h3>
                  <p className="whitespace-pre-line">{sym.direction}</p>
                </div>
              ) : null}
            </div>
          </StudyDisclosure>
        ) : hasSymbolismStructure && sym ? (
          <StudyDisclosure title="Symbolism">
            <div className="max-w-prose space-y-5 text-base leading-relaxed text-bone/85">
              {sym.objects.length > 0 ? (
                <div>
                  <h3 className="mb-2 text-base font-semibold text-bone">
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
                  <h3 className="mb-2 text-base font-semibold text-bone">
                    Colors
                  </h3>
                  <p>{sym.colors.join(" · ")}</p>
                </div>
              ) : null}
              {hasText(sym.direction) ? (
                <div>
                  <h3 className="mb-2 text-base font-semibold text-bone">
                    Direction
                  </h3>
                  <p className="whitespace-pre-line">{sym.direction}</p>
                </div>
              ) : null}
            </div>
          </StudyDisclosure>
        ) : hasSymbolismProse ? (
          <StudyDisclosure title="Symbolism">
            <p className="max-w-prose whitespace-pre-line text-base leading-relaxed text-bone/85">
              {card.symbolism}
            </p>
          </StudyDisclosure>
        ) : null}

              {hasCorrespondences && km ? (
                <StudyDisclosure
                  title="Correspondences"
                >
                  <dl className="grid max-w-prose grid-cols-1 gap-x-8 gap-y-3 text-base leading-relaxed text-bone/85 sm:grid-cols-2">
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
                  title="Number and suit"
                >
                  <div className="max-w-prose space-y-6 text-base leading-relaxed text-bone/85">
                    {hasText(card.archetype) ? (
                      <div>
                        <h3 className="mb-1.5 text-base font-semibold text-bone">
                          Archetype
                        </h3>
                        <p>{card.archetype}</p>
                      </div>
                    ) : null}
                    {hasText(card.numerology) ? (
                      <div>
                        <h3 className="mb-1.5 text-base font-semibold text-bone">
                          Numerology
                        </h3>
                        <p className="whitespace-pre-line text-sm text-bone/90">
                          {card.numerology}
                        </p>
                      </div>
                    ) : null}
                    {hasText(card.suitMeaning) || hasSuitPhilosophy ? (
                      <div>
                        <h3 className="mb-1.5 text-base font-semibold text-bone">
                          Suit logic
                        </h3>
                        <div className="space-y-4">
                          {hasText(card.suitMeaning) ? <p>{card.suitMeaning}</p> : null}
                          {hasSuitPhilosophy && card.suitPhilosophy ? (
                            <>
                              {hasText(card.suitPhilosophy.shadow) ? (
                                <div>
                                  <h4 className="mb-1.5 text-base font-semibold text-bone">
                                    Shadow
                                  </h4>
                                  <p>{card.suitPhilosophy.shadow}</p>
                                </div>
                              ) : null}
                              {card.suitPhilosophy.progression.length > 0 ? (
                                <div>
                                  <h4 className="mb-1.5 text-base font-semibold text-bone">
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
                <StudyDisclosure title="Background">
                  <p className="max-w-prose whitespace-pre-line text-base leading-relaxed text-bone/85">
                    {card.description}
                  </p>
                </StudyDisclosure>
              ) : null}

              {hasPatterns ? (
                <StudyDisclosure title="Ways to read it">
                  <div className="max-w-prose space-y-5 text-base leading-relaxed text-bone/85">
                    {hasText(card.interpretationPatterns.developmentalRole) ? (
                      <div>
                        <h3 className="mb-1.5 text-base font-semibold text-bone">
                          Development
                        </h3>
                        <p>{card.interpretationPatterns.developmentalRole}</p>
                      </div>
                    ) : null}
                    {card.interpretationPatterns.systemLinks.length > 0 ? (
                      <div>
                        <h3 className="mb-1.5 text-base font-semibold text-bone">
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
                        <h3 className="mb-1.5 text-base font-semibold text-bone">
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
                <StudyDisclosure title="Related cards">
                  <div className="max-w-prose space-y-5 text-base leading-relaxed text-bone/85">
                    {relationships.similar.length > 0 ? (
                      <div>
                        <h3 className="mb-2 text-base font-semibold text-bone">
                          Similar
                        </h3>
                        <CardLinkList cards={relationships.similar} backSearch={backSearch} />
                      </div>
                    ) : null}
                    {relationships.contrasting.length > 0 ? (
                      <div>
                        <h3 className="mb-2 text-base font-semibold text-bone">
                          Contrasting
                        </h3>
                        <CardLinkList cards={relationships.contrasting} backSearch={backSearch} />
                      </div>
                    ) : null}
                    {relationships.previous.length > 0 || relationships.next.length > 0 ? (
                      <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                          <h3 className="mb-2 text-base font-semibold text-bone">
                            Previous
                          </h3>
                          <CardLinkList cards={relationships.previous} backSearch={backSearch} />
                        </div>
                        <div>
                          <h3 className="mb-2 text-base font-semibold text-bone">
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
                  className="border border-dashed border-line px-4 py-3 text-sm text-faint"
                  aria-busy="true"
                >
                  Loading attributed sources…
                </p>
              ) : null}
              {fidelityMajor ? (
                <StudyDisclosure title="Sources">
                  <Suspense
                    fallback={
                      <p className="text-sm text-faint" aria-busy="true">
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
    </div>
  );
}
