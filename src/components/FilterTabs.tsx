import type { TarotCategory } from "../lib/tarot";

type Tab = {
  id: TarotCategory;
  label: string;
  count: number;
};

type FilterTabsProps = {
  tabs: Tab[];
  active: TarotCategory;
  onChange: (tab: TarotCategory) => void;
};

export function FilterTabs({ tabs, active, onChange }: FilterTabsProps) {
  return (
    <div
      role="group"
      aria-label="Filter deck"
      className="flex flex-wrap items-center gap-1"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === active;

        return (
          <button
            key={tab.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(tab.id)}
            className={[
              "border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-archive transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong sm:px-3",
              isActive
                ? "border-ochre/60 bg-inset text-bone"
                : "border-transparent text-muted hover:border-line hover:bg-panel hover:text-bone",
            ].join(" ")}
          >
            <span>{tab.label}</span>
            <span className="ml-1.5 text-faint tabular-nums">{tab.count}</span>
          </button>
        );
      })}
    </div>
  );
}
