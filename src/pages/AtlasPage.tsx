import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { TarotCardImage } from "../components/TarotCardImage";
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
    document.title = mode === "tree" ? "Tree of Life · Atlas · Tarot" : "Constellation · Atlas · Tarot";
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
    <div className="mx-auto w-full max-w-[1600px] px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="mb-8 flex flex-col gap-5 border-b border-line pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-2">
          <p className="font-mono text-[10px] uppercase tracking-label text-ochre/90">
            Interactive Symbolic Cartography · 78 Nodes
          </p>
          <h1 className="font-display text-[clamp(1.85rem,4vw,2.75rem)] font-medium leading-tight tracking-tight text-bone">
            {mode === "constellation" ? "Archetypal Constellation" : "Kabbalistic Tree of Life"}
          </h1>
          <p className="font-body text-sm leading-relaxed text-muted sm:text-base">
            {mode === "constellation"
              ? "Explore the complete 78-card relationship web. Hover or select any node to illuminate similar, contrasting, and sequential currents across Major and Minor Arcana."
              : "The Golden Dawn Etz Chaim — click any of the 22 Major Arcana paths or the 10 Sephiroth to inspect their Hebrew letters, planetary paths, and corresponding Minor pip quartets."}
          </p>
        </div>

        <div
          className="inline-flex self-start border border-line bg-panel p-1 lg:self-auto"
          role="group"
          aria-label="Atlas visualization mode"
        >
          <button
            type="button"
            aria-pressed={mode === "constellation"}
            onClick={() => setMode("constellation")}
            className={[
              "px-4 py-2 font-mono text-[10px] uppercase tracking-archive transition-colors",
              mode === "constellation"
                ? "bg-inset text-bone ring-1 ring-inset ring-ochre/50"
                : "text-muted hover:text-bone",
            ].join(" ")}
          >
            Constellation (78)
          </button>
          <button
            type="button"
            aria-pressed={mode === "tree"}
            onClick={() => setMode("tree")}
            className={[
              "px-4 py-2 font-mono text-[10px] uppercase tracking-archive transition-colors",
              mode === "tree"
                ? "bg-inset text-bone ring-1 ring-inset ring-ochre/50"
                : "text-muted hover:text-bone",
            ].join(" ")}
          >
            Tree of Life (Etz Chaim)
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_390px]">
        {/* Left: Interactive Spatial Visualization */}
        <section className="obsidian-panel relative overflow-hidden p-4 sm:p-6">
          {mode === "constellation" ? (
            <>
              {/* Filter strip */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line/60 pb-4">
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Highlight element">
                  {(["all", "major", ...ALL_ELEMENTS] as const).map((f) => {
                    const active = elementFilter === f;
                    const label =
                      f === "all"
                        ? "All 78"
                        : f === "major"
                          ? "Major 22"
                          : `${ELEMENT_THEMES[f].sigil} ${ELEMENT_THEMES[f].label}`;
                    return (
                      <button
                        key={f}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setElementFilter(f)}
                        className={[
                          "border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition",
                          active
                            ? "border-ochre/65 bg-inset text-bone"
                            : "border-line/70 bg-void/60 text-muted hover:border-line-strong hover:text-bone",
                        ].join(" ")}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="flex flex-wrap items-center gap-4 font-mono text-[10px] text-faint">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 bg-ochre" /> Similar
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 bg-blood" /> Contrasting
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 bg-bone/50" /> Sequence
                  </span>
                </div>
              </div>

              {/* Orbital SVG */}
              <div className="mx-auto aspect-square w-full max-w-[740px]">
                <svg
                  viewBox="0 0 800 800"
                  className="h-full w-full select-none"
                  role="img"
                  aria-label="Interactive 78-card Tarot constellation relationship map"
                >
                  <defs>
                    <radialGradient id="atlasCenterGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="rgba(191,164,113,0.14)" />
                      <stop offset="65%" stopColor="rgba(191,164,113,0.02)" />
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
                    stroke="rgba(191,164,113,0.22)"
                    strokeWidth="1"
                  />
                  <circle
                    cx={CX}
                    cy={CY}
                    r={278}
                    fill="none"
                    stroke="rgba(233,228,219,0.09)"
                    strokeDasharray="3 6"
                    strokeWidth="1"
                  />
                  <circle
                    cx={CX}
                    cy={CY}
                    r={348}
                    fill="none"
                    stroke="rgba(233,228,219,0.07)"
                    strokeWidth="1"
                  />

                  {/* Quadrant labels */}
                  <text
                    x={682}
                    y={130}
                    textAnchor="middle"
                    className="fill-ember/80 font-mono text-[10px] uppercase tracking-[0.22em]"
                  >
                    🜂 Wands · Fire
                  </text>
                  <text
                    x={682}
                    y={684}
                    textAnchor="middle"
                    className="fill-abyss/80 font-mono text-[10px] uppercase tracking-[0.22em]"
                  >
                    🜄 Cups · Water
                  </text>
                  <text
                    x={118}
                    y={684}
                    textAnchor="middle"
                    className="fill-gale/80 font-mono text-[10px] uppercase tracking-[0.22em]"
                  >
                    🜁 Swords · Air
                  </text>
                  <text
                    x={118}
                    y={130}
                    textAnchor="middle"
                    className="fill-moss/80 font-mono text-[10px] uppercase tracking-[0.22em]"
                  >
                    🜃 Pentacles · Earth
                  </text>

                  {/* Active relationship splines */}
                  {focusRelations.edges.map(({ target, kind }) => {
                    const stroke =
                      kind === "similar"
                        ? "rgba(191, 164, 113, 0.85)"
                        : kind === "contrasting"
                          ? "rgba(196, 72, 72, 0.85)"
                          : "rgba(233, 228, 219, 0.48)";
                    // Curve softly toward center
                    const qx = (focusNode.x + target.x) * 0.35 + CX * 0.3;
                    const qy = (focusNode.y + target.y) * 0.35 + CY * 0.3;
                    return (
                      <path
                        key={`${focusNode.card.slug}-${target.card.slug}-${kind}`}
                        d={`M ${focusNode.x} ${focusNode.y} Q ${qx} ${qy} ${target.x} ${target.y}`}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={kind === "sequence" ? 1.25 : 1.75}
                        strokeDasharray={kind === "contrasting" ? "5 4" : undefined}
                      />
                    );
                  })}

                  {/* Center label showing focused card */}
                  <g className="pointer-events-none">
                    <text
                      x={CX}
                      y={CY - 12}
                      textAnchor="middle"
                      className="fill-ochre/85 font-mono text-[9px] uppercase tracking-[0.26em]"
                    >
                      {focusNode.card.arcana === "major"
                        ? `Major ${formatMajorRoman(focusNode.card.number)}`
                        : formatCardMetaShort(focusNode.card)}
                    </text>
                    <text
                      x={CX}
                      y={CY + 12}
                      textAnchor="middle"
                      className="fill-bone font-display text-[20px] font-medium"
                    >
                      {focusNode.card.name}
                    </text>
                    <text
                      x={CX}
                      y={CY + 34}
                      textAnchor="middle"
                      className="fill-muted font-mono text-[10px]"
                    >
                      {focusRelations.edges.length} recorded links
                    </text>
                  </g>

                  {/* 78 Nodes */}
                  {nodes.map((node) => {
                    const isFocused = node.card.slug === focusNode.card.slug;
                    const isSelected = node.card.slug === selectedSlug;
                    const isConnected = focusRelations.connectedSlugs.has(node.card.slug);

                    const matchesFilter =
                      elementFilter === "all" ||
                      (elementFilter === "major"
                        ? node.card.arcana === "major"
                        : node.element === elementFilter);

                    const accent = node.element
                      ? ELEMENT_THEMES[node.element].accent
                      : "#bfa471";

                    const opacity = !matchesFilter
                      ? 0.14
                      : isFocused || isConnected
                        ? 1
                        : 0.45;

                    const radius = isFocused
                      ? 9
                      : isSelected
                        ? 7.5
                        : node.card.arcana === "major"
                          ? 6
                          : 4.8;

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
                        {isFocused || isSelected ? (
                          <circle
                            r={radius + 6}
                            fill="none"
                            stroke={accent}
                            strokeOpacity={0.55}
                            strokeWidth="1.2"
                          />
                        ) : null}
                        <circle
                          r={radius}
                          fill={isFocused ? "#f7f3eb" : node.card.arcana === "major" ? "#14141a" : accent}
                          stroke={accent}
                          strokeWidth={node.card.arcana === "major" ? 1.8 : 1}
                        />
                        {isFocused || (isConnected && node.card.slug !== focusNode.card.slug) ? (
                          <text
                            y={-radius - 7}
                            textAnchor="middle"
                            className="pointer-events-none fill-bone font-mono text-[9.5px]"
                            style={{ textShadow: "0 1px 6px rgba(0,0,0,0.95)" }}
                          >
                            {node.card.name}
                          </text>
                        ) : null}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </>
          ) : (
            /* MODE 2: Interactive Kabbalistic Tree of Life (Etz Chaim) */
            <div className="mx-auto w-full max-w-[640px] py-2">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-3 font-mono text-[10px] uppercase tracking-wider text-faint">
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
                <line x1="135" y1="120" x2="135" y2="475" stroke="rgba(233,228,219,0.06)" strokeDasharray="3 5" />
                <line x1="300" y1="45" x2="300" y2="680" stroke="rgba(191,164,113,0.1)" strokeDasharray="3 5" />
                <line x1="465" y1="120" x2="465" y2="475" stroke="rgba(233,228,219,0.06)" strokeDasharray="3 5" />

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
                            ? "#bfa471"
                            : isConnectedToSeph
                              ? "rgba(191,164,113,0.65)"
                              : "rgba(233,228,219,0.18)"
                        }
                        strokeWidth={isActive ? 3.2 : isConnectedToSeph ? 2 : 1.3}
                      />
                      {/* Path numeral badge */}
                      <circle
                        cx={midX}
                        cy={midY}
                        r={isActive ? 12 : 9.5}
                        fill={isActive ? "#bfa471" : "#0c0c10"}
                        stroke={isActive ? "#f7f3eb" : "rgba(233,228,219,0.22)"}
                        strokeWidth="1"
                      />
                      <text
                        x={midX}
                        y={midY + 3.2}
                        textAnchor="middle"
                        className={[
                          "pointer-events-none font-mono text-[8.5px]",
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
                          r={34}
                          fill="none"
                          stroke="#bfa471"
                          strokeOpacity={active ? 0.75 : 0.4}
                          strokeWidth="1.2"
                        />
                      ) : null}
                      <circle
                        r={27}
                        fill={active ? "#1a1712" : "#0c0c10"}
                        stroke={active || linkedByPath ? "#bfa471" : "rgba(233,228,219,0.34)"}
                        strokeWidth={active ? 2 : 1.3}
                      />
                      <text
                        y={-4}
                        textAnchor="middle"
                        className="pointer-events-none fill-ochre font-mono text-[10px] font-medium"
                      >
                        {seph.num}
                      </text>
                      <text
                        y={10}
                        textAnchor="middle"
                        className="pointer-events-none fill-bone font-display text-[11px]"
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
        <aside className="obsidian-panel space-y-6 p-6 xl:sticky xl:top-24">
          {mode === "tree" && selectedSephirah != null ? (
            /* Sephirah Inspector (shows the 4 Minor pip cards of that number) */
            (() => {
              const seph = sephirahMap.get(selectedSephirah)!;
              const compareFour = new URLSearchParams();
              for (const c of sephirahCards) compareFour.append("c", c.slug);

              return (
                <div className="space-y-5">
                  <div className="border-b border-line pb-4">
                    <p className="font-mono text-[10px] uppercase tracking-label text-ochre">
                      Sephirah {seph.num} · Pillar of {seph.pillar}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-medium text-bone">
                      {seph.name}{" "}
                      <span className="font-body text-base italic text-muted">({seph.title})</span>
                    </h2>
                    <p className="mt-2 font-body text-sm text-muted">{seph.theme}</p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="font-mono text-[10px] uppercase tracking-label text-faint">
                        Corresponding Minor Quartet
                      </p>
                      <Link
                        to={`/compare?${compareFour.toString()}`}
                        className="font-mono text-[10px] uppercase tracking-wider text-ochre hover:underline"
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
                              className="flex items-center gap-3 border border-line/70 bg-void/60 p-2.5 transition hover:border-ochre/60 hover:bg-inset"
                            >
                              <div className="h-12 w-8 shrink-0 overflow-hidden border border-line/60 bg-void">
                                <TarotCardImage
                                  src={tarotCardThumbnailPath(c.imagePath)}
                                  highResSrc={c.imagePath}
                                  alt=""
                                  className="h-full w-full object-contain"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="font-display text-sm text-bone">{c.name}</p>
                                <p className="truncate font-mono text-[10px] text-muted">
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
                    <Link
                      to={`/cards/${card.slug}`}
                      className="h-32 w-[86px] shrink-0 overflow-hidden border border-line-strong bg-void transition hover:border-ochre"
                    >
                      <TarotCardImage
                        src={tarotCardThumbnailPath(card.imagePath)}
                        highResSrc={card.imagePath}
                        alt={card.name}
                        className="h-full w-full object-contain"
                      />
                    </Link>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="font-mono text-[10px] uppercase tracking-label text-ochre">
                        {card.arcana === "major"
                          ? `Major ${formatMajorRoman(card.number)}`
                          : formatCardMetaShort(card)}
                      </p>
                      <h2 className="font-display text-2xl font-medium leading-tight text-bone">
                        {card.name}
                      </h2>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {el ? (
                          <span
                            className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${ELEMENT_THEMES[el].borderClass} ${ELEMENT_THEMES[el].textClass}`}
                          >
                            {ELEMENT_THEMES[el].sigil} {ELEMENT_THEMES[el].label}
                          </span>
                        ) : null}
                        {card.knowledgeMetadata?.astrology ? (
                          <span className="border border-line bg-void px-2 py-0.5 font-mono text-[10px] text-muted">
                            {card.knowledgeMetadata.astrology}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {activePath && mode === "tree" ? (
                    <div className="border border-ochre/35 bg-inset/60 p-3.5 font-mono text-[11px]">
                      <p className="text-[9px] uppercase tracking-label text-ochre">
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

                  <p className="font-body text-sm leading-relaxed text-bone/85">
                    {card.meanings.upright.summary}
                  </p>

                  {/* Relationships */}
                  <div className="space-y-3 border-t border-line/70 pt-4">
                    <p className="font-mono text-[10px] uppercase tracking-label text-faint">
                      Connected Currents
                    </p>

                    {groups.similar.length > 0 ? (
                      <div>
                        <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-wider text-ochre">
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
                              className="border border-line bg-void/70 px-2 py-1 font-mono text-[10px] text-bone/90 transition hover:border-ochre"
                            >
                              {c.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {groups.contrasting.length > 0 ? (
                      <div>
                        <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-wider text-ember">
                          Contrasting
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
                              className="border border-blood/50 bg-blood/15 px-2 py-1 font-mono text-[10px] text-bone/90 transition hover:border-blood"
                            >
                              {c.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {dignitySample && firstRelated ? (
                      <div className="border border-line/70 bg-void/60 p-3">
                        <p className="font-mono text-[9px] uppercase tracking-label text-faint">
                          Elemental Dignity · vs {firstRelated.name}
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-ochre">
                          {dignitySample.label}
                        </p>
                        <p className="mt-0.5 font-body text-xs text-muted">
                          {dignitySample.summary}
                        </p>
                      </div>
                    ) : null}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2 border-t border-line/70 pt-4">
                    <Link
                      to={`/cards/${card.slug}`}
                      className="flex-1 border border-ochre/65 bg-blood/25 px-3.5 py-2 text-center font-mono text-[10px] uppercase tracking-archive text-bone transition hover:border-ochre hover:bg-blood/40"
                    >
                      Open Entry →
                    </Link>
                    <Link
                      to={compareRelativesHref}
                      className="border border-line bg-inset px-3 py-2 font-mono text-[10px] uppercase tracking-archive text-muted transition hover:border-line-strong hover:text-bone"
                    >
                      Compare web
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
