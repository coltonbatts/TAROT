import { Link, NavLink, useLocation } from "react-router-dom";

const NAV_ITEMS = [
  { to: "/", label: "Library", end: true },
  { to: "/reading", label: "Reading", end: false },
  { to: "/compare", label: "Compare", end: false },
  { to: "/system", label: "Study", end: false },
] as const;

export function SiteHeader() {
  const { pathname } = useLocation();
  const isCardDetail = pathname.startsWith("/cards/");

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-void/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-[1680px] items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group inline-flex items-center gap-2.5 outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
        >
          <span
            className="text-xs text-ochre/85 transition-transform duration-500 group-hover:rotate-45"
            aria-hidden
          >
            ✦
          </span>
          <span className="font-wordmark text-sm font-medium uppercase tracking-[0.4em] text-bone sm:text-base">
            Tarot
          </span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => {
                const active = isActive || (item.to === "/" && isCardDetail);
                return [
                  "relative px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-archive transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong sm:px-3",
                  active
                    ? "text-bone after:absolute after:inset-x-2.5 after:-bottom-[17px] after:h-[2px] after:bg-ochre sm:after:-bottom-[21px] sm:after:inset-x-3"
                    : "text-muted hover:text-bone",
                ].join(" ");
              }}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
