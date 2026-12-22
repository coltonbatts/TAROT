import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import { CardArt, FlipCard } from "../components/CardArt";
import { soundscape } from "../lib/audio/soundscape";
import { getCardBySlug, type TarotCard } from "../lib/tarot";
import { dailyCard, useToday } from "../lib/ui/daily";
import { useWash } from "../lib/ui/useWash";
import { keywordsBeside } from "../lib/ui/words";

const DAILY_KEY = "magpie.daily.v1";

/** Colorful cards for the fan along the bottom edge. */
const FAN = [
  "the-magician",
  "queen-of-swords",
  "the-empress",
  "ten-of-cups",
  "the-star",
  "knight-of-wands",
  "the-sun",
  "ace-of-cups",
  "the-moon",
  "nine-of-pentacles",
  "the-world",
  "two-of-swords",
  "strength",
]
  .map((slug) => getCardBySlug(slug))
  .filter((c): c is TarotCard => Boolean(c));

function turnedOn(day: number): boolean {
  try {
    return window.localStorage.getItem(DAILY_KEY) === String(day);
  } catch {
    return false;
  }
}

export function HomePage() {
  const [searchParams] = useSearchParams();
  const { search } = useLocation();
  const day = useToday();
  const card = useMemo(() => dailyCard(day), [day]);
  const { keywords, summary: reading } = card.meanings.upright;
  const words = keywordsBeside(keywords, reading);
  // Remember which day was turned, so a new day always starts face down.
  const [openDay, setOpenDay] = useState(() => (turnedOn(day) ? day : null));
  const open = openDay === day;
  useWash(open ? card.slug : null);

  useEffect(() => {
    document.title = "Magpie Tarot";
  }, []);

  // The library used to live here. Keep its saved searches and filters working.
  if (["q", "category", "element"].some((key) => searchParams.has(key))) {
    return <Navigate to={{ pathname: "/cards", search }} replace />;
  }

  const flip = () => {
    soundscape.playCardFlip(card.arcana === "major");
    const next = !open;
    setOpenDay(next ? day : null);
    try {
      if (next) window.localStorage.setItem(DAILY_KEY, String(day));
      else window.localStorage.removeItem(DAILY_KEY);
    } catch {
      /* private browsing: the card still turns, it just isn't remembered */
    }
  };

  return (
    <div className="flex flex-1 flex-col overflow-x-clip">
      <section className="flex flex-1 flex-col items-center justify-center px-5 pb-8 pt-5">
        <h1
          className={`text-center font-display leading-[1.05] transition-all duration-700 ${
            open ? "text-2xl" : "text-[clamp(2.25rem,5vw,3.75rem)]"
          }`}
        >
          Your card for today
        </h1>

        <div
          className={`mt-6 flex w-full max-w-5xl flex-col items-center md:mt-7 md:flex-row md:justify-center ${
            open ? "gap-7 md:gap-16" : ""
          }`}
        >
          <div className="w-[min(58vw,calc((100dvh-400px)*0.585),300px)] min-w-[190px] shrink-0 md:w-[min(calc((100dvh-385px)*0.585),320px)] md:min-w-[230px]">
            <FlipCard
              key={day}
              card={card}
              open={open}
              onFlip={flip}
              large
              label={open ? `${card.name}. Turn face down` : "Turn over your card for today"}
              className="transition-transform duration-500 hover:-translate-y-1.5"
            />
          </div>

          <div
            aria-live="polite"
            className={`grid transition-[grid-template-columns,grid-template-rows,opacity] duration-700 ${
              open
                ? "grid-rows-[1fr] opacity-100 md:grid-cols-[1fr]"
                : "grid-rows-[0fr] opacity-0 md:grid-cols-[0fr]"
            }`}
          >
            <div className="min-h-0 min-w-0 overflow-hidden">
              {open ? (
                <div className="text-center md:w-[400px] md:text-left">
                  <h2 className="font-display text-[clamp(2.5rem,5.5vw,4.25rem)] leading-[1.02]">
                    {card.name}
                  </h2>
                  <p className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-1 text-lg font-semibold md:justify-start">
                    {words.map((k) => (
                      <span key={k}>{k}</span>
                    ))}
                  </p>
                  <p className="mt-3 text-lg leading-relaxed">{reading}</p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3 py-1 md:-mx-1 md:px-1 md:justify-start">
                    <Link to={`/cards/${card.slug}`} className="btn btn-ink">
                      See the full card
                    </Link>
                    <Link to="/reading" className="btn">
                      Do a reading
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {!open ? <p className="mt-6 text-lg font-medium">Tap the card to turn it over</p> : null}
      </section>

      <Link
        to="/cards"
        aria-label="See all 78 cards"
        className="group relative block h-[120px] w-full shrink-0 overflow-hidden md:h-[150px]"
      >
        {FAN.map((c, i) => {
          const turn = i - (FAN.length - 1) / 2;
          return (
            <span
              key={c.slug}
              className="absolute left-1/2 top-7 block w-[104px] md:w-[136px]"
              style={{
                transform: `translateX(-50%) rotate(${turn * 3.1}deg)`,
                transformOrigin: "50% 2150px",
              }}
            >
              <span
                className="block transition-transform duration-500 group-hover:-translate-y-3"
                style={{ transitionDelay: `${Math.abs(turn) * 22}ms` }}
              >
                <CardArt card={c} />
              </span>
            </span>
          );
        })}
      </Link>
    </div>
  );
}
