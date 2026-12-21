import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { soundscape } from "../lib/audio/soundscape";

const NAV_ITEMS = [
  { to: "/", label: "Library", end: true, prefetch: null },
  {
    to: "/reading",
    label: "Reading",
    end: false,
    prefetch: () => void import("../pages/ReadingPage"),
  },
  {
    to: "/atlas",
    label: "Atlas",
    end: false,
    prefetch: () => void import("../pages/AtlasPage"),
  },
  {
    to: "/compare",
    label: "Compare",
    end: false,
    prefetch: () => void import("../pages/ComparePage"),
  },
  {
    to: "/system",
    label: "Study",
    end: false,
    prefetch: () => void import("../pages/FidelitySystemPage"),
  },
] as const;

type SiteHeaderProps = {
  onOpenPalette: () => void;
  onOpenShortcuts: () => void;
};

export function SiteHeader({ onOpenPalette, onOpenShortcuts }: SiteHeaderProps) {
  const { pathname } = useLocation();
  const isCardDetail = pathname.startsWith("/cards/");
  const [audioOn, setAudioOn] = useState(() => soundscape.isEnabled());

  useEffect(() => soundscape.subscribe(setAudioOn), []);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-void/80 shadow-[0_12px_32px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl">
      <div className="mx-auto flex h-14 w-full max-w-[1680px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group inline-flex shrink-0 items-center gap-2.5 outline-none focus-visible:ring-1 focus-visible:ring-ochre"
        >
          <span
            className="text-xs text-ochre/90 transition-transform duration-500 group-hover:rotate-45"
            aria-hidden
          >
            ✦
          </span>
          <span className="font-wordmark text-sm font-medium uppercase tracking-[0.4em] text-bone sm:text-base">
            Tarot
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="flex items-center gap-0.5 overflow-x-auto sm:gap-1.5"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onMouseEnter={() => item.prefetch?.()}
              onFocus={() => item.prefetch?.()}
              className={({ isActive }) => {
                const active = isActive || (item.to === "/" && isCardDetail);
                return [
                  "relative shrink-0 px-2 py-1.5 font-mono text-[10px] uppercase tracking-archive transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong sm:px-3 sm:text-[11px]",
                  active
                    ? "text-bone after:absolute after:inset-x-2 after:-bottom-[17px] after:h-[2px] after:bg-ochre sm:after:-bottom-[21px] sm:after:inset-x-3"
                    : "text-muted hover:text-bone",
                ].join(" ");
              }}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenPalette}
            aria-label="Open command palette"
            className="obsidian-chip inline-flex items-center gap-2 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-muted transition hover:border-ochre/60 hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ochre"
          >
            <span className="hidden md:inline">Search</span>
            <kbd className="font-mono text-[10px] text-ochre/90">⌘K</kbd>
          </button>

          <button
            type="button"
            onClick={() => soundscape.toggle()}
            aria-pressed={audioOn}
            title={audioOn ? "Mute acoustic soundscape" : "Enable tactile card soundscape"}
            aria-label={audioOn ? "Mute soundscape" : "Enable soundscape"}
            className={[
              "hidden h-8 w-8 items-center justify-center border font-mono text-xs transition sm:inline-flex focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ochre",
              audioOn
                ? "border-ochre/60 bg-inset text-ochre"
                : "border-line bg-panel/70 text-faint hover:border-line-strong hover:text-bone",
            ].join(" ")}
          >
            {audioOn ? "♪" : "✕"}
          </button>

          <button
            type="button"
            onClick={onOpenShortcuts}
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
            className="hidden h-8 w-8 items-center justify-center border border-line bg-panel/70 font-mono text-[11px] text-faint transition hover:border-line-strong hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ochre lg:inline-flex"
          >
            ?
          </button>
        </div>
      </div>
    </header>
  );
}
