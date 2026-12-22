import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CardArt } from "../components/CardArt";
import { soundscape } from "../lib/audio/soundscape";
import {
  ALL_ELEMENTS,
  ELEMENT_THEMES,
  applyAmbientAura,
  evaluateElementalDignity,
  formatCardMetaShort,
  formatMajorRoman,
  getCardElement,
  getMajorArcanaCardByNumber,
  getResolvedRelationshipGroups,
  tarotCards,
  type CanonicalElement,
  type TarotCard,
} from "../lib/tarot";
import { tarotCardThumbnailPath } from "../lib/tarot/thumbnailPath";

type AtlasMode = "constellation" | "tree";

type Sephirah = {
  num: number;
  name: string;
  title: string;
  pillar: "Mercy" | "Mildness" | "Severity";
  x: number;
  y: number;
  theme: string;
};

const SEPHIROTH: Sephirah[] = [
  { num: 1, name: "Kether", title: "Crown", pillar: "Mildness", x: 300, y: 58, theme: "Pure spark, unity, Aces" },
  { num: 2, name: "Chokmah", title: "Wisdom", pillar: "Mercy", x: 465, y: 145, theme: "Dynamic impulse, polarity, Twos" },
  { num: 3, name: "Binah", title: "Understanding", pillar: "Severity", x: 135, y: 145, theme: "Form, structure, gestation, Threes" },
  { num: 4, name: "Chesed", title: "Mercy", pillar: "Mercy", x: 465, y: 275, theme: "Stability, order, architecture, Fours" },
  { num: 5, name: "Geburah", title: "Severity", pillar: "Severity", x: 135, y: 275, theme: "Friction, testing, pruning, Fives" },
  { num: 6, name: "Tiphareth", title: "Beauty", pillar: "Mildness", x: 300, y: 358, theme: "Harmony, solar center, Sixes" },
  { num: 7, name: "Netzach", title: "Victory", pillar: "Mercy", x: 465, y: 448, theme: "Desire, persistence, endurance, Sevens" },
  { num: 8, name: "Hod", title: "Splendor", pillar: "Severity", x: 135, y: 448, theme: "Intellect, velocity, craft, Eights" },
  { num: 9, name: "Yesod", title: "Foundation", pillar: "Mildness", x: 300, y: 538, theme: "Threshold, reflection, Nines" },
  { num: 10, name: "Malkuth", title: "Kingdom", pillar: "Mildness", x: 300, y: 658, theme: "Manifestation, finality, Tens" },
];

type TreePath = {
  majorNum: number;
  from: number;
  to: number;
  letter: string;
  astrology: string;
};

const TREE_PATHS: TreePath[] = [
  { majorNum: 0, from: 1, to: 2, letter: "Aleph", astrology: "Air" },
  { majorNum: 1, from: 1, to: 3, letter: "Beth", astrology: "Mercury" },
  { majorNum: 2, from: 1, to: 6, letter: "Gimel", astrology: "Moon" },
  { majorNum: 3, from: 2, to: 3, letter: "Daleth", astrology: "Venus" },
  { majorNum: 4, from: 2, to: 6, letter: "Heh", astrology: "Aries" },
  { majorNum: 5, from: 2, to: 4, letter: "Vav", astrology: "Taurus" },
  { majorNum: 6, from: 3, to: 6, letter: "Zayin", astrology: "Gemini" },
  { majorNum: 7, from: 3, to: 5, letter: "Cheth", astrology: "Cancer" },
  { majorNum: 8, from: 4, to: 5, letter: "Teth", astrology: "Leo" },
  { majorNum: 9, from: 4, to: 6, letter: "Yod", astrology: "Virgo" },
  { majorNum: 10, from: 4, to: 7, letter: "Kaph", astrology: "Jupiter" },
  { majorNum: 11, from: 5, to: 6, letter: "Lamed", astrology: "Libra" },
  { majorNum: 12, from: 5, to: 8, letter: "Mem", astrology: "Water" },
  { majorNum: 13, from: 6, to: 7, letter: "Nun", astrology: "Scorpio" },
  { majorNum: 14, from: 6, to: 9, letter: "Samekh", astrology: "Sagittarius" },
  { majorNum: 15, from: 6, to: 8, letter: "Ayin", astrology: "Capricorn" },
  { majorNum: 16, from: 7, to: 8, letter: "Peh", astrology: "Mars" },
  { majorNum: 17, from: 7, to: 9, letter: "Tzaddi", astrology: "Aquarius" },
  { majorNum: 18, from: 7, to: 10, letter: "Qoph", astrology: "Pisces" },
  { majorNum: 19, from: 8, to: 9, letter: "Resh", astrology: "Sun" },
  { majorNum: 20, from: 8, to: 10, letter: "Shin", astrology: "Fire" },
  { majorNum: 21, from: 9, to: 10, letter: "Tav", astrology: "Saturn" },
];

type NodePos = {
  card: TarotCard;
  x: number;
  y: number;
  element: CanonicalElement | null;
};

const CX = 400;
const CY = 400;

function computeConstellationNodes(): NodePos[] {
  const nodes: NodePos[] = [];
  const majors = tarotCards.filter((c) => c.arcana === "major");

  // Inner sanctuary circle: 22 Major Arcana
  majors.forEach((card, i) => {
    const angle = -Math.PI / 2 + (i / majors.length) * Math.PI * 2;
    const r = 175;
    nodes.push({
      card,
      x: CX + Math.cos(angle) * r,
      y: CY + Math.sin(angle) * r,
      element: getCardElement(card),
    });
  });

  // 4 outer elemental quadrants (14 cards each in 2 concentric sub-arcs: Pips 1-10, Courts 11-14)
  const suitAngles: Record<string, { start: number; end: number }> = {
    wands: { start: -Math.PI * 0.44, end: -Math.PI * 0.06 },
    cups: { start: Math.PI * 0.06, end: Math.PI * 0.44 },
    swords: { start: Math.PI * 0.56, end: Math.PI * 0.94 },
    pentacles: { start: Math.PI * 1.06, end: Math.PI * 1.44 },
  };

  for (const suit of ["wands", "cups", "swords", "pentacles"] as const) {
    const suitCards = tarotCards.filter((c) => c.suit === suit);
    const pips = suitCards.filter((c) => (c.number ?? 0) <= 10);
    const courts = suitCards.filter((c) => (c.number ?? 0) > 10);
    const { start, end } = suitAngles[suit]!;

    pips.forEach((card, idx) => {
      const t = pips.length > 1 ? idx / (pips.length - 1) : 0.5;
      const angle = start + (end - start) * t;
      const r = 278;
      nodes.push({
        card,
        x: CX + Math.cos(angle) * r,
        y: CY + Math.sin(angle) * r,
        element: getCardElement(card),
      });
    });

    courts.forEach((card, idx) => {
      const t = courts.length > 1 ? (idx + 0.5) / courts.length : 0.5;
      const angle = start + (end - start) * t;
      const r = 348;
      nodes.push({
        card,
        x: CX + Math.cos(angle) * r,
        y: CY + Math.sin(angle) * r,
        element: getCardElement(card),
      });
    });
  }

  return nodes;
}

const SUIT_OF: Record<CanonicalElement, string> = {
  fire: "Wands",
  water: "Cups",
  air: "Swords",
  earth: "Pentacles",
};

export function AtlasPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const mode: AtlasMode = searchParams.get("mode") === "tree" ? "tree" : "constellation";

  const [selectedSlug, setSelectedSlug] = useState<string>(
    () => searchParams.get("card") || "the-star",
  );
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [elementFilter, setElementFilter] = useState<CanonicalElement | "all" | "major">("all");
  const [selectedSephirah, setSelectedSephirah] = useState<number | null>(null);

  const nodes = useMemo(() => computeConstellationNodes(), []);
  const nodeBySlug = useMemo(() => new Map(nodes.map((n) => [n.card.slug, n])), [nodes]);

  const focusSlug = hoveredSlug ?? selectedSlug;
  const focusNode = nodeBySlug.get(focusSlug) ?? nodes[0]!;
  const selectedNode = nodeBySlug.get(selectedSlug) ?? nodes[0]!;

  useEffect(() => {
    document.title = mode === "tree" ? "Tree of Life · Atlas · Magpie’s Tarot" : "Constellation · Atlas · Magpie’s Tarot";
  }, [mode]);

  useEffect(() => {
    const el = getCardElement(selectedNode.card);
    applyAmbientAura(el ?? "default");
    return () => applyAmbientAura("default");
  }, [selectedNode]);

  const setMode = (next: AtlasMode) => {
    soundscape.playTick();
    const p = new URLSearchParams(searchParams);
    if (next === "tree") p.set("mode", "tree");
    else p.delete("mode");
    setSearchParams(p, { replace: true });
  };

  const focusRelations = useMemo(() => {
    const g = getResolvedRelationshipGroups(focusNode.card);
    const edges: Array<{ target: NodePos; kind: "similar" | "contrasting" | "sequence" }> = [];
    const connectedSlugs = new Set<string>([focusNode.card.slug]);

    const add = (list: TarotCard[], kind: "similar" | "contrasting" | "sequence") => {
      for (const c of list) {
        const target = nodeBySlug.get(c.slug);
        if (target) {
          edges.push({ target, kind });
          connectedSlugs.add(c.slug);
        }
      }
    };
    add(g.similar, "similar");
    add(g.contrasting, "contrasting");
    add([...g.previous, ...g.next], "sequence");

    return { edges, connectedSlugs, groups: g };
  }, [focusNode, nodeBySlug]);

  // Draw connected cards above the rest, and the focused one on top of everything.
  const layer = (n: NodePos) =>
    n.card.slug === focusNode.card.slug
      ? 2
      : focusRelations.connectedSlugs.has(n.card.slug)
        ? 1
        : 0;

  const sephirahMap = useMemo(() => new Map(SEPHIROTH.map((s) => [s.num, s])), []);

  const sephirahCards = useMemo(() => {
    if (selectedSephirah == null) return [];
    return tarotCards.filter((c) => c.arcana === "minor" && c.number === selectedSephirah);
  }, [selectedSephirah]);

  const activePath = useMemo(() => {
    if (selectedNode.card.arcana !== "major" || selectedNode.card.number == null) return null;
    return TREE_PATHS.find((p) => p.majorNum === selectedNode.card.number) ?? null;
  }, [selectedNode]);

  const compareRelativesHref = useMemo(() => {
    const g = getResolvedRelationshipGroups(selectedNode.card);
    const slugs = [
      selectedNode.card.slug,
      ...g.similar.slice(0, 2).map((c) => c.slug),
      ...g.contrasting.slice(0, 2).map((c) => c.slug),
    ].slice(0, 5);
    const q = new URLSearchParams();
    for (const s of slugs) q.append("c", s);
    return `/compare?${q.toString()}`;
  }, [selectedNode]);

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-8 sm:px-8">
      <header className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-[clamp(2.25rem,5vw,3.75rem)] leading-none">
            {mode === "constellation" ? "How the cards connect" : "Tree of Life"}
          </h1>
          <p className="mt-3 text-lg">
            {mode === "constellation"
              ? "Tap a card to see its friends and opposites."
              : "Tap a path for its Major card, or a circle for its four Minor cards."}
          </p>
        </div>
        <div
          className="inline-flex self-start rounded-full border border-bone/30 p-1 lg:self-auto"
          role="group"
          aria-label="Map"
        >
          {(
            [
              ["constellation", "Card map"],
              ["tree", "Tree of Life"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
              className={`min-h-10 rounded-full px-5 text-[15px] font-semibold transition-colors ${
                mode === id ? "bg-bone text-panel" : "hover:bg-bone/10"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_390px]">
        {/* Left: Interactive Spatial Visualization */}
        <section className="obsidian-panel relative overflow-hidden p-4 sm:p-6">
          {mode === "constellation" ? (
            <>
              {/* Filter strip */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Highlight">
                  {(["all", "major", ...ALL_ELEMENTS] as const).map((f) => {
                    const active = elementFilter === f;
                    const label =
                      f === "all"
                        ? "All"
                        : f === "major"
                          ? "Major"
                          : SUIT_OF[f];
                    return (
                      <button
                        key={f}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setElementFilter(f)}
                        className={[
                          "border px-4 min-h-10 font-semibold  text-[15px]   transition",
                          active
                            ? "border-bone bg-bone text-panel"
                            : "border-line bg-void/60 text-muted hover:border-line-strong hover:text-bone",
                        ].join(" ")}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="flex flex-wrap items-center gap-4 text-[15px] text-faint">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 bg-ochre" /> Similar
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 bg-blood" /> Opposite
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 bg-bone/50" /> Sequence
                  </span>
                </div>
              </div>

              {/* Orbital SVG */}
              <div className="-mx-4 overflow-x-auto sm:mx-0">
              <div className="mx-auto aspect-square w-full min-w-[680px] max-w-[740px]">
                <svg
                  viewBox="0 0 800 800"
                  className="h-full w-full select-none"
                  role="img"
                  aria-label="Interactive 78-card Tarot constellation relationship map"
                >
                  <defs>
                    <radialGradient id="atlasCenterGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="rgba(232,185,60,0.35)" />
                      <stop offset="65%" stopColor="rgba(232,185,60,0.06)" />
                      <stop offset="100%" stopColor="transparent" />
                    </radialGradient>
                  </defs>

                  <circle cx={CX} cy={CY} r={370} fill="url(#atlasCenterGlow)" />

                  {/* Orbital guide rings */}
                  <circle
                    cx={CX}
                    cy={CY}
                    r={175}
                    fill="none"
                    stroke="rgba(23,24,28,0.12)"
                    strokeWidth="1"
                  />
                  <circle
                    cx={CX}
                    cy={CY}
                    r={278}
                    fill="none"
                    stroke="rgba(23,24,28,0.1)"
                    strokeDasharray="3 6"
                    strokeWidth="1"
                  />
                  <circle
                    cx={CX}
                    cy={CY}
                    r={348}
                    fill="none"
                    stroke="rgba(23,24,28,0.1)"
                    strokeWidth="1"
                  />

                  {/* Quadrant labels */}
                  <text
                    x={682}
                    y={130}
                    textAnchor="middle"
                    className="fill-ember text-[17px] font-semibold"
                  >
                    Wands
                  </text>
                  <text
                    x={682}
                    y={684}
                    textAnchor="middle"
                    className="fill-abyss text-[17px] font-semibold"
                  >
                    Cups
                  </text>
                  <text
                    x={118}
                    y={684}
                    textAnchor="middle"
                    className="fill-gale text-[17px] font-semibold"
                  >
                    Swords
                  </text>
                  <text
                    x={118}
                    y={130}
                    textAnchor="middle"
                    className="fill-moss text-[17px] font-semibold"
                  >
                    Pentacles
                  </text>

                  {/* Active relationship splines */}
                  {focusRelations.edges.map(({ target, kind }) => {
                    const stroke =
                      kind === "similar"
                        ? "#1b5877"
                        : kind === "contrasting"
                          ? "#b5341f"
                          : "rgba(23,24,28,0.45)";
                    // Curve softly toward center
                    const qx = (focusNode.x + target.x) * 0.35 + CX * 0.3;
                    const qy = (focusNode.y + target.y) * 0.35 + CY * 0.3;
                    return (
                      <path
                        key={`${focusNode.card.slug}-${target.card.slug}-${kind}`}
                        d={`M ${focusNode.x} ${focusNode.y} Q ${qx} ${qy} ${target.x} ${target.y}`}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={kind === "sequence" ? 1.75 : 2.5}
                        strokeDasharray={kind === "contrasting" ? "5 4" : undefined}
                      />
                    );
                  })}

                  {/* Center label showing focused card */}
                  <g className="pointer-events-none">
                    <text
                      x={CX}
                      y={CY + 12}
                      textAnchor="middle"
                      className="fill-bone font-display text-[24px]"
                      style={{ paintOrder: "stroke", stroke: "#fffaf0", strokeWidth: 8, strokeLinejoin: "round" }}
                    >
                      {focusNode.card.name}
                    </text>
                    <text
                      x={CX}
                      y={CY + 34}
                      textAnchor="middle"
                      className="fill-muted text-[15px]"
                    >
                      {focusRelations.edges.length} connections
                    </text>
                  </g>

                  {/* 78 Nodes */}
                  {[...nodes].sort((a, b) => layer(a) - layer(b)).map((node) => {
                    const isFocused = node.card.slug === focusNode.card.slug;
                    const isSelected = node.card.slug === selectedSlug;
                    const isConnected = focusRelations.connectedSlugs.has(node.card.slug);

                    const matchesFilter =
                      elementFilter === "all" ||
                      (elementFilter === "major"
                        ? node.card.arcana === "major"
                        : node.element === elementFilter);

                    const opacity = !matchesFilter
                      ? 0.12
                      : isFocused || isConnected
                        ? 1
                        : 0.82;

                    const w = isFocused ? 58 : node.card.arcana === "major" ? 38 : 27;
                    const h = w / 0.585;

                    return (
                      <g
                        key={node.card.slug}
                        transform={`translate(${node.x}, ${node.y})`}
                        style={{ opacity, transition: "opacity 180ms ease" }}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredSlug(node.card.slug)}
                        onMouseLeave={() => setHoveredSlug(null)}
                        onClick={() => {
                          soundscape.playTick();
                          setSelectedSlug(node.card.slug);
                        }}
                        role="button"
                        tabIndex={0}
                        aria-label={node.card.name}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedSlug(node.card.slug);
                          }
                        }}
                      >
                        <rect
                          x={-w / 2 - 2}
                          y={-h / 2 - 2}
                          width={w + 4}
                          height={h + 4}
                          rx={w * 0.09}
                          fill={isFocused || isSelected || isConnected ? "#17181c" : "transparent"}
                        />
                        <image
                          href={tarotCardThumbnailPath(node.card.imagePath)}
                          x={-w / 2}
                          y={-h / 2}
                          width={w}
                          height={h}
                        />
                      </g>
                    );
                  })}
                </svg>
              </div>
              </div>
            </>
          ) : (
            /* MODE 2: Interactive Kabbalistic Tree of Life (Etz Chaim) */
            <div className="mx-auto w-full max-w-[640px] py-2">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-[15px] text-faint">
                <span>Pillar of Severity</span>
                <span className="text-ochre/85">Pillar of Mildness</span>
                <span>Pillar of Mercy</span>
              </div>

              <svg
                viewBox="0 0 600 720"
                className="mx-auto h-auto w-full max-h-[700px] select-none"
                role="img"
                aria-label="Interactive Kabbalistic Tree of Life showing 10 Sephiroth and 22 Major Arcana paths"
              >
                {/* Pillar vertical guides */}
                <line x1="135" y1="120" x2="135" y2="475" stroke="rgba(23,24,28,0.12)" strokeDasharray="3 5" />
                <line x1="300" y1="45" x2="300" y2="680" stroke="rgba(23,24,28,0.12)" strokeDasharray="3 5" />
                <line x1="465" y1="120" x2="465" y2="475" stroke="rgba(23,24,28,0.12)" strokeDasharray="3 5" />

                {/* 22 Major Arcana Paths */}
                {TREE_PATHS.map((path) => {
                  const sA = sephirahMap.get(path.from)!;
                  const sB = sephirahMap.get(path.to)!;
                  const card = getMajorArcanaCardByNumber(path.majorNum);
                  const isActive =
                    selectedSephirah == null &&
                    card &&
                    card.slug === selectedNode.card.slug;
                  const isConnectedToSeph =
                    selectedSephirah != null &&
                    (path.from === selectedSephirah || path.to === selectedSephirah);

                  const midX = (sA.x + sB.x) / 2;
                  const midY = (sA.y + sB.y) / 2;

                  return (
                    <g
                      key={path.majorNum}
                      className="cursor-pointer"
                      onClick={() => {
                        if (!card) return;
                        soundscape.playTick();
                        setSelectedSephirah(null);
                        setSelectedSlug(card.slug);
                      }}
                    >
                      {/* Wide invisible hit target */}
                      <line
                        x1={sA.x}
                        y1={sA.y}
                        x2={sB.x}
                        y2={sB.y}
                        stroke="transparent"
                        strokeWidth="16"
                      />
                      <line
                        x1={sA.x}
                        y1={sA.y}
                        x2={sB.x}
                        y2={sB.y}
                        stroke={
                          isActive
                            ? "#1b5877"
                            : isConnectedToSeph
                              ? "#1b5877"
                              : "rgba(23,24,28,0.25)"
                        }
                        strokeWidth={isActive ? 3.2 : isConnectedToSeph ? 2 : 1.3}
                      />
                      {/* Path numeral badge */}
                      <circle
                        cx={midX}
                        cy={midY}
                        r={isActive ? 15 : 12.5}
                        fill={isActive ? "#1b5877" : "#fffaf0"}
                        stroke={isActive ? "#1b5877" : "rgba(23,24,28,0.35)"}
                        strokeWidth="1"
                      />
                      <text
                        x={midX}
                        y={midY + 4}
                        textAnchor="middle"
                        className={[
                          "pointer-events-none  text-[11px]",
                          isActive ? "fill-void font-semibold" : "fill-muted",
                        ].join(" ")}
                      >
                        {formatMajorRoman(path.majorNum)}
                      </text>
                    </g>
                  );
                })}

                {/* 10 Sephiroth */}
                {SEPHIROTH.map((seph) => {
                  const active = selectedSephirah === seph.num;
                  const linkedByPath =
                    activePath != null &&
                    (activePath.from === seph.num || activePath.to === seph.num);

                  return (
                    <g
                      key={seph.num}
                      transform={`translate(${seph.x}, ${seph.y})`}
                      className="cursor-pointer"
                      onClick={() => {
                        soundscape.playTick();
                        setSelectedSephirah(seph.num);
                      }}
                    >
                      {active || linkedByPath ? (
                        <circle
                          r={44}
                          fill="none"
                          stroke="#1b5877"
                          strokeOpacity={active ? 0.75 : 0.4}
                          strokeWidth="1.2"
                        />
                      ) : null}
                      <circle
                        r={37}
                        fill={active ? "#e8b93c" : "#fffaf0"}
                        stroke={active || linkedByPath ? "#1b5877" : "rgba(23,24,28,0.5)"}
                        strokeWidth={active ? 2 : 1.3}
                      />
                      <text
                        y={-5}
                        textAnchor="middle"
                        className="pointer-events-none fill-ochre text-[15px] font-medium"
                      >
                        {seph.num}
                      </text>
                      <text
                        y={13}
                        textAnchor="middle"
                        className="pointer-events-none fill-bone font-body text-[13px] font-semibold"
                      >
                        {seph.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </section>

        {/* Right: Obsidian Live Inspector Panel */}
        <aside className="obsidian-panel space-y-6 p-6 xl:sticky xl:top-6">
          {mode === "tree" && selectedSephirah != null ? (
            /* Sephirah Inspector (shows the 4 Minor pip cards of that number) */
            (() => {
              const seph = sephirahMap.get(selectedSephirah)!;
              const compareFour = new URLSearchParams();
              for (const c of sephirahCards) compareFour.append("c", c.slug);

              return (
                <div className="space-y-5">
                  <div className="border-b border-line pb-4">
                    <p className="text-[15px] text-ochre">
                      Sephirah {seph.num} · Pillar of {seph.pillar}
                    </p>
                    <h2 className="mt-1 font-display text-2xl text-bone">
                      {seph.name}{" "}
                      <span className="font-body text-base italic text-muted">({seph.title})</span>
                    </h2>
                    <p className="mt-2 font-body text-[15px] text-muted">{seph.theme}</p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-[15px] text-faint">
                        The four cards of this number
                      </p>
                      <Link
                        to={`/compare?${compareFour.toString()}`}
                        className="text-[15px] text-ochre hover:underline"
                      >
                        Compare all 4 →
                      </Link>
                    </div>
                    <ul className="space-y-2">
                      {sephirahCards.map((c) => {
                        const el = getCardElement(c);
                        return (
                          <li key={c.slug}>
                            <Link
                              to={`/cards/${c.slug}`}
                              className="flex items-center gap-3 border border-line bg-void/60 p-2.5 transition hover:border-ochre/60 hover:bg-inset"
                            >
                              <div className="w-9 shrink-0">
                                <CardArt card={c} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="font-display text-[15px] text-bone">{c.name}</p>
                                <p className="truncate text-[15px] text-muted">
                                  {el ? `${ELEMENT_THEMES[el].sigil} ${ELEMENT_THEMES[el].label}` : ""} ·{" "}
                                  {c.meanings.upright.keywords.slice(0, 3).join(", ")}
                                </p>
                              </div>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              );
            })()
          ) : (
            /* Card Inspector */
            (() => {
              const card = selectedNode.card;
              const el = getCardElement(card);
              const groups = getResolvedRelationshipGroups(card);
              const firstRelated = groups.similar[0] ?? groups.contrasting[0];
              const dignitySample = firstRelated
                ? evaluateElementalDignity(card, firstRelated)
                : null;

              return (
                <div className="space-y-5">
                  <div className="flex gap-4 border-b border-line pb-5">
                    <Link to={`/cards/${card.slug}`} className="block w-[96px] shrink-0">
                      <CardArt card={card} alt={card.name} />
                    </Link>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="text-[15px] text-ochre">
                        {card.arcana === "major"
                          ? `Major ${formatMajorRoman(card.number)}`
                          : formatCardMetaShort(card)}
                      </p>
                      <h2 className="font-display text-2xl leading-tight text-bone">
                        {card.name}
                      </h2>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {el ? (
                          <span
                            className={`border px-2 py-0.5 text-[15px] ${ELEMENT_THEMES[el].borderClass} ${ELEMENT_THEMES[el].textClass}`}
                          >
                            {ELEMENT_THEMES[el].sigil} {ELEMENT_THEMES[el].label}
                          </span>
                        ) : null}
                        {card.knowledgeMetadata?.astrology ? (
                          <span className="border border-line bg-void px-2 py-0.5 text-[15px] text-muted">
                            {card.knowledgeMetadata.astrology}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {activePath && mode === "tree" ? (
                    <div className="border border-ochre/35 bg-inset/60 p-3.5 text-[15px]">
                      <p className="text-[15px] text-ochre">
                        Golden Dawn Path
                      </p>
                      <p className="mt-1 text-bone">
                        {sephirahMap.get(activePath.from)?.name} ↔{" "}
                        {sephirahMap.get(activePath.to)?.name}
                      </p>
                      <p className="mt-0.5 text-muted">
                        Hebrew: {activePath.letter} · {activePath.astrology}
                      </p>
                    </div>
                  ) : null}

                  <p className="font-body text-[15px] leading-relaxed text-bone/85">
                    {card.meanings.upright.summary}
                  </p>

                  {/* Relationships */}
                  <div className="space-y-3 border-t border-line pt-4">
                    <p className="text-[15px] text-faint">
                      Connected cards
                    </p>

                    {groups.similar.length > 0 ? (
                      <div>
                        <span className="mb-1.5 block text-[15px] text-ochre">
                          Similar
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {groups.similar.map((c) => (
                            <button
                              key={c.slug}
                              type="button"
                              onClick={() => {
                                soundscape.playTick();
                                setSelectedSlug(c.slug);
                              }}
                              className="border border-line bg-void px-3 py-1.5 text-[15px] text-bone/90 transition hover:border-ochre"
                            >
                              {c.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {groups.contrasting.length > 0 ? (
                      <div>
                        <span className="mb-1.5 block text-[15px] text-ember">
                          Opposite
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {groups.contrasting.map((c) => (
                            <button
                              key={c.slug}
                              type="button"
                              onClick={() => {
                                soundscape.playTick();
                                setSelectedSlug(c.slug);
                              }}
                              className="border border-line bg-void px-3 py-1.5 text-[15px] text-bone/90 transition hover:border-bone"
                            >
                              {c.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {dignitySample && firstRelated ? (
                      <div className="border border-line bg-void/60 p-3">
                        <p className="text-[15px] text-faint">
                          Elemental Dignity · vs {firstRelated.name}
                        </p>
                        <p className="mt-1 text-[15px] text-ochre">
                          {dignitySample.label}
                        </p>
                        <p className="mt-0.5 font-body text-[15px] text-muted">
                          {dignitySample.summary}
                        </p>
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-line pt-5">
                    <Link to={`/cards/${card.slug}`} className="btn btn-ink">
                      See the full card
                    </Link>
                    <Link to={compareRelativesHref} className="btn">
                      Compare
                    </Link>
                  </div>
                </div>
              );
            })()
          )}
        </aside>
      </div>
    </div>
  );
}
