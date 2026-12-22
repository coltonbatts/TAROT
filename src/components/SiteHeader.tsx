import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { soundscape } from "../lib/audio/soundscape";
import { SearchIcon, SoundIcon } from "./Icons";

const NAV_ITEMS = [
  {
    to: "/reading",
    label: "Read",
    match: ["/reading"],
    prefetch: () => void import("../pages/ReadingPage"),
  },
  {
    to: "/cards",
    label: "Cards",
    match: ["/cards"],
    prefetch: () => void import("../pages/LibraryPage"),
  },
  {
    to: "/learn",
    label: "Learn",
    match: ["/learn", "/atlas", "/compare", "/system"],
    prefetch: () => void import("../pages/LearnPage"),
  },
];

export function SiteHeader({ onOpenPalette }: { onOpenPalette: () => void }) {
  const { pathname } = useLocation();
  const [audioOn, setAudioOn] = useState(() => soundscape.isEnabled());
  useEffect(() => soundscape.subscribe(setAudioOn), []);

  return (
    <header className="relative z-40">
      <div className="mx-auto flex h-[72px] w-full max-w-[1400px] items-center justify-between gap-2 px-4 sm:px-8">
        <Link to="/" aria-label="Magpie’s Tarot, home" className="group flex shrink-0 items-center gap-2.5">
          <img
            src="/art/magpie-small.webp"
            alt=""
            width={48}
            height={35}
            className="transition-transform duration-500 group-hover:-rotate-6"
          />
          <span className="hidden font-display text-[17px] leading-none min-[400px]:block min-[640px]:whitespace-nowrap min-[640px]:text-[26px]">
            Magpie’s <br className="min-[640px]:hidden" />
            Tarot
          </span>
        </Link>

        <div className="flex items-center gap-0.5 sm:gap-2">
          <nav aria-label="Main" className="flex items-center">
            {NAV_ITEMS.map((item) => {
              const active = item.match.some((m) => pathname.startsWith(m));
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onMouseEnter={item.prefetch}
                  onFocus={item.prefetch}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center px-3 text-base font-semibold underline-offset-[8px] decoration-accent decoration-2 sm:px-4 ${
                    active ? "underline" : "hover:underline"
                  }`}
                >
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
          <button type="button" onClick={onOpenPalette} aria-label="Search" className="icon-btn">
            <SearchIcon />
          </button>
          <button
            type="button"
            onClick={() => soundscape.toggle()}
            aria-pressed={audioOn}
            aria-label="Card sounds"
            title={audioOn ? "Turn card sounds off" : "Turn card sounds on"}
            className="icon-btn hidden sm:inline-flex"
          >
            <SoundIcon on={audioOn} />
          </button>
        </div>
      </div>
    </header>
  );
}
