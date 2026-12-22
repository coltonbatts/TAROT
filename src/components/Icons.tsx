import type { ReactNode, SVGProps } from "react";
import type { SpreadId } from "../lib/deck/spreads";
import type { TarotSuit } from "../lib/tarot";
import { CARD_H, SPREAD_LAYOUTS } from "../lib/ui/spreadLayout";

type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      {children}
    </svg>
  );
}

const SUIT_PATHS: Record<TarotSuit | "major" | "all", ReactNode> = {
  wands: (
    <>
      <path d="M9.6 28.4 19.8 6.2a2 2 0 0 1 3.7 1.7L13.3 30Z" />
      <path d="M17.2 12.4c-3.4.4-5.6-1-6.4-4.2 3.3-.4 5.5 1 6.4 4.2Z" />
      <path d="M18.6 19.6c2.4-2.4 5-2.7 7.6-.8-2.3 2.5-4.9 2.8-7.6.8Z" />
    </>
  ),
  cups: (
    <>
      <path d="M7 5h18c0 8-2.8 13-9 13S7 13 7 5Z" />
      <path d="M16 18v7M10 27.5c1-1.7 3-2.5 6-2.5s5 .8 6 2.5Z" />
      <path d="M8 9.5h16" />
    </>
  ),
  swords: (
    <>
      <path d="m16 2.5 2.3 3V20h-4.6V5.5Z" />
      <path d="M9 20h14M16 20v7" />
      <circle cx="16" cy="28.3" r="1.5" />
    </>
  ),
  pentacles: (
    <>
      <circle cx="16" cy="16" r="12.5" />
      <path d="m16 6.5 5.6 17.2L7 13.1h18L10.4 23.7Z" />
    </>
  ),
  major: (
    <path d="m16 2.5 2.6 7.2 6.9-3.2-3.2 6.9 7.2 2.6-7.2 2.6 3.2 6.9-6.9-3.2L16 29.5l-2.6-7.2-6.9 3.2 3.2-6.9L2.5 16l7.2-2.6-3.2-6.9 6.9 3.2Z" />
  ),
  all: (
    <>
      <rect x="11" y="6" width="10" height="17" rx="1.5" />
      <path d="M8.3 8.7 5.2 9.8a1.5 1.5 0 0 0-.9 1.9l4 11.3a1.5 1.5 0 0 0 1.9.9l1-.3M23.7 8.7l3.1 1.1a1.5 1.5 0 0 1 .9 1.9l-4 11.3a1.5 1.5 0 0 1-1.9.9l-1-.3" />
    </>
  ),
};

export function SuitIcon({ suit, ...props }: IconProps & { suit: keyof typeof SUIT_PATHS }) {
  return <Icon {...props}>{SUIT_PATHS[suit]}</Icon>;
}

export const SearchIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="14" cy="14" r="8.5" />
    <path d="m20.5 20.5 7 7" />
  </Icon>
);
export const SoundIcon = ({ on, ...p }: IconProps & { on: boolean }) => (
  <Icon {...p}>
    <path d="M5 12.5h4.5L16 7v18l-6.5-5.5H5Z" />
    {on ? <path d="M20.5 12a6 6 0 0 1 0 8M24 8.5a11 11 0 0 1 0 15" /> : <path d="m21 13 6 6m0-6-6 6" />}
  </Icon>
);
export const ArrowIcon = ({ back, ...p }: IconProps & { back?: boolean }) => (
  <Icon {...p}>{back ? <path d="M26 16H6m8-8-8 8 8 8" /> : <path d="M6 16h20m-8-8 8 8-8 8" />}</Icon>
);
export const TurnIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M11 6v20m0 0-5-5m5 5 5-5M21 26V6m0 0-5 5m5-5 5 5" />
  </Icon>
);
export const ZoomIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="14" cy="14" r="8.5" />
    <path d="m20.5 20.5 7 7M14 10.5v7M10.5 14h7" />
  </Icon>
);
export const OptionsIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 10h12m8 0h4M4 22h4m8 0h12" />
    <circle cx="20" cy="10" r="3.5" />
    <circle cx="12" cy="22" r="3.5" />
  </Icon>
);
export const CloseIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m8 8 16 16M24 8 8 24" />
  </Icon>
);

/** A small picture of a spread, drawn from the same layout the table uses. */
export function SpreadPicture({ id, className }: { id: SpreadId; className?: string }) {
  const { width, height, spots } = SPREAD_LAYOUTS[id];
  const pad = 0.12;
  return (
    <svg
      viewBox={`${-pad} ${-pad} ${width + pad * 2} ${height + pad * 2}`}
      className={className}
      aria-hidden
    >
      {spots.map((s, i) => (
        <rect
          key={i}
          x={s.x}
          y={s.y}
          width={1}
          height={CARD_H}
          rx={0.1}
          transform={s.turned ? `rotate(90 ${s.x + 0.5} ${s.y + CARD_H / 2})` : undefined}
          className="fill-panel stroke-current"
          strokeWidth={1.6}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}
