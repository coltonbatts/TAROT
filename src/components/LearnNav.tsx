import { NavLink } from "react-router-dom";

const ITEMS = [
  { to: "/learn", label: "Basics" },
  { to: "/atlas", label: "Atlas" },
  { to: "/compare", label: "Compare" },
  { to: "/system", label: "Study" },
];

export function LearnNav() {
  return (
    <nav aria-label="Learn" className="mx-auto w-full max-w-[1400px] px-4 pt-1 sm:px-8">
      <ul className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
        {ITEMS.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                `inline-flex min-h-11 items-center rounded-full px-4 text-[15px] font-semibold transition-colors ${
                  isActive ? "bg-bone text-panel" : "hover:bg-bone/10"
                }`
              }
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
