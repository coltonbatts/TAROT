import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import { CardArt, FlipCard } from "../components/CardArt";
import { CardMeaning } from "../components/CardMeaning";
import { CardPicker } from "../components/CardPicker";
import { OrientationToggle } from "../components/OrientationToggle";
import { soundscape } from "../lib/audio/soundscape";
import { getSpread } from "../lib/deck/spreads";
import { getCardBySlug, type TarotCard, type TarotOrientation } from "../lib/tarot";
import { dailyCard, useToday } from "../lib/ui/daily";
import { addToJournal, loadJournal, persistJournal, savedToday } from "../lib/ui/journal";
import { formatOwnCards, parseOwnCards } from "../lib/ui/ownCards";
import { useWash } from "../lib/ui/useWash";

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
  const [searchParams, setSearchParams] = useSearchParams();
  const { search } = useLocation();
  const day = useToday();
  // `?mine=the-star:r` shows a card drawn from the visitor's own deck instead of today's.
  const own = parseOwnCards(searchParams.get("mine") ?? "", 1)[0] ?? null;
  const mine = formatOwnCards([own]);
  const daily = useMemo(() => dailyCard(day), [day]);
  const card = own?.card ?? daily;
  const orientation: TarotOrientation = own?.orientation ?? "upright";
  const [picking, setPicking] = useState(false);
  const [saved, setSaved] = useState<{ mine: string; ok: boolean } | null>(null);
  const saveState = saved?.mine === mine ? saved : null;
  // Remember which day was turned, so a new day always starts face down.
  const [openDay, setOpenDay] = useState(() => (turnedOn(day) ? day : null));
  const open = own !== null || openDay === day;
  useWash(open ? card.slug : null);

  useEffect(() => {
    document.title = "Magpie’s Tarot";
  }, []);

  // The library used to live here. Keep its saved searches and filters working.
  if (["q", "category", "element"].some((key) => searchParams.has(key))) {
    return <Navigate to={{ pathname: "/cards", search }} replace />;
  }

  const showOwn = (next: TarotCard, way: TarotOrientation) => {
    const params = { mine: formatOwnCards([{ card: next, orientation: way }]) };
    setSearchParams(params, { replace: own !== null });
  };

  const pick = (next: TarotCard) => {
    soundscape.playCardFlip(next.arcana === "major");
    showOwn(next, "upright");
    setPicking(false);
    window.scrollTo({ top: 0 });
  };

  const save = () => {
    if (!own) return;
    const entry = {
      id: `own-${Date.now()}`,
      savedAt: savedToday(),
      seed: 0,
      spreadId: "draw" as const,
      spreadName: getSpread("draw").name,
      reversed: false,
      question: "",
      cards: [`${own.card.name}${own.orientation === "reversed" ? " (rev)" : ""}`],
      mine,
    };
    setSaved({ mine, ok: persistJournal(addToJournal(entry, loadJournal())) });
  };

  const flip = () => {
    if (own) {
      setPicking(true);
      return;
    }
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
          {own ? "Your card" : "Your card for today"}
        </h1>

        <div
          className={`mt-6 flex w-full max-w-5xl flex-col items-center md:mt-7 md:flex-row md:justify-center ${
            open ? "gap-7 md:items-start md:gap-12 lg:gap-16" : ""
          }`}
        >
          <div
            className={`shrink-0 transition-[width] duration-700 ${
              open
                ? "w-[min(44vw,220px)] md:sticky md:top-6"
                : "w-[min(58vw,calc((100dvh-440px)*0.585),300px)] min-w-[180px]"
            } md:w-[min(calc((100dvh-385px)*0.585),320px)] md:min-w-[230px]`}
          >
            <FlipCard
              key={own ? own.card.slug : day}
              card={card}
              open={open}
              onFlip={flip}
              reversed={orientation === "reversed"}
              large
              label={
                own
                  ? `${card.name}. Change card`
                  : open
                    ? `${card.name}. Turn face down`
                    : "Turn over your card for today"
              }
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
                <div className="px-1 pb-1 md:w-[min(480px,48vw)]">
                  <h2 className="text-center font-display text-[clamp(2.5rem,5.5vw,4.25rem)] leading-[1.02] md:text-left">
                    {card.name}
                  </h2>
                  {own ? (
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 md:justify-start">
                      <OrientationToggle
                        value={orientation}
                        onChange={(way) => {
                          soundscape.playTick();
                          showOwn(own.card, way);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setPicking(true)}
                        className="min-h-10 font-semibold underline decoration-2 underline-offset-4"
                      >
                        Change card
                      </button>
                    </div>
                  ) : (
                    <div className="mt-4 text-center md:text-left">
                      <button
                        type="button"
                        onClick={() => setPicking(true)}
                        className="btn btn-ink"
                      >
                        Use my own card
                      </button>
                    </div>
                  )}
                  <div className="mt-5">
                    <CardMeaning card={card} orientation={orientation} />
                  </div>
                  <div className="mt-7 flex flex-wrap gap-3">
                    {own ? (
                      <>
                        {saveState?.ok ? (
                          <Link to="/reading?spread=draw&mine=#saved" className="btn btn-ink">
                            Saved. See all
                          </Link>
                        ) : (
                          <button type="button" onClick={save} className="btn btn-ink">
                            Save reading
                          </button>
                        )}
                        <Link to="/" className="btn">
                          Back to today’s card
                        </Link>
                      </>
                    ) : null}
                    <Link
                      to={`/cards/${card.slug}${orientation === "reversed" ? "?orientation=reversed" : ""}`}
                      className="btn"
                    >
                      Explore this card
                    </Link>
                  </div>
                  {saveState && !saveState.ok ? (
                    <p role="alert" className="mt-3">
                      This browser wouldn’t save it. Private browsing can cause that.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {!open ? (
          <div className="mt-5 flex flex-col items-center gap-3">
            <p className="text-lg font-medium">Tap the card to turn it over</p>
            <button type="button" onClick={() => setPicking(true)} className="btn btn-ink">
              Use my own card
            </button>
          </div>
        ) : null}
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

      {picking ? (
        <CardPicker
          label="From your own deck"
          used={[]}
          onPick={pick}
          onClose={() => setPicking(false)}
        />
      ) : null}
    </div>
  );
}
