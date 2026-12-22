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
      <section className="grid flex-1 md:min-h-[calc(100dvh-72px)] md:grid-cols-2">
        <div>
          <div className="flex items-center justify-center px-5 py-10 md:sticky md:top-0 md:h-[calc(100dvh-72px)] md:max-h-[1000px] md:py-8">
            <div
              className={`transition-[width] duration-700 ${
                open ? "w-[min(54vw,260px)]" : "w-[min(60vw,calc((100dvh-400px)*0.585))] min-w-[190px]"
              } md:w-[min(32vw,calc((100dvh-250px)*0.585),420px)]`}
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
          </div>
        </div>

        <div
          className={`flex flex-col px-5 py-9 sm:px-10 md:py-14 lg:px-16 xl:px-24 ${
            open ? "" : "items-start justify-center"
          }`}
        >
          <h1
            className={
              open
                ? "text-lg font-semibold"
                : "font-display text-[clamp(2.75rem,5vw,5rem)] leading-none tracking-[-0.02em]"
            }
          >
            {own ? "Your card" : "Your card for today"}
          </h1>

          <div aria-live="polite">
              {open ? (
                <div className="animate-fade-up">
                  <h2 className="mt-3 font-display text-[clamp(2.75rem,4.8vw,4.75rem)] leading-none tracking-[-0.02em]">
                    {card.name}
                  </h2>
                  {own ? (
                    <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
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
                    <div className="mt-6">
                      <button
                        type="button"
                        onClick={() => setPicking(true)}
                        className="btn btn-ink"
                      >
                        Use my own card
                      </button>
                    </div>
                  )}
                  <div className="mt-8">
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

          {!open ? (
            <div className="mt-9 flex flex-wrap gap-3">
              <button type="button" onClick={flip} className="btn btn-accent">
                Turn it over
              </button>
              <button type="button" onClick={() => setPicking(true)} className="btn">
                Use my own card
              </button>
            </div>
          ) : null}
        </div>
      </section>

      <Link
        to="/cards"
        aria-label="See all 78 cards"
        className="group relative mt-10 block h-[130px] w-full shrink-0 overflow-hidden md:mt-16 md:h-[180px]"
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
