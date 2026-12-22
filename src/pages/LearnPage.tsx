import { useEffect } from "react";
import { Link } from "react-router-dom";
import { CardArt } from "../components/CardArt";
import { ArrowIcon, SuitIcon } from "../components/Icons";
import { LearnNav } from "../components/LearnNav";
import { getCardBySlug, tarotCards, type TarotCard, type TarotSuit } from "../lib/tarot";

const pick = (slugs: string[]) =>
  slugs.map((s) => getCardBySlug(s)).filter((c): c is TarotCard => Boolean(c));

const MAJORS = tarotCards.filter((c) => c.arcana === "major");
const MAJOR_FAN = pick(["the-fool", "the-star", "the-sun", "the-moon", "the-world"]);
const MINOR_FAN = pick([
  "ace-of-cups",
  "six-of-swords",
  "nine-of-pentacles",
  "knight-of-wands",
  "ten-of-cups",
]);

const SUITS: Array<{ suit: TarotSuit; name: string; element: string; about: string; art: string; color: string }> = [
  { suit: "wands", name: "Wands", element: "Fire", about: "Energy, passion, getting started", art: "ace-of-wands", color: "#f0b594" },
  { suit: "cups", name: "Cups", element: "Water", about: "Love, feelings, friendship", art: "ace-of-cups", color: "#a9cdd6" },
  { suit: "swords", name: "Swords", element: "Air", about: "Thoughts, words, hard choices", art: "ace-of-swords", color: "#cdd3d2" },
  { suit: "pentacles", name: "Pentacles", element: "Earth", about: "Work, money, home, health", art: "ace-of-pentacles", color: "#c9d39c" },
];

const NUMBERS: Array<[slug: string, word: string]> = [
  ["ace-of-cups", "Beginning"],
  ["two-of-cups", "Pairing"],
  ["three-of-cups", "Growth"],
  ["four-of-cups", "Pause"],
  ["five-of-cups", "Setback"],
  ["six-of-cups", "Kindness"],
  ["seven-of-cups", "Options"],
  ["eight-of-cups", "Moving on"],
  ["nine-of-cups", "Nearly there"],
  ["ten-of-cups", "Completion"],
];

const PEOPLE: Array<[slug: string, name: string, word: string]> = [
  ["page-of-wands", "Page", "The learner"],
  ["knight-of-wands", "Knight", "The doer"],
  ["queen-of-wands", "Queen", "The nurturer"],
  ["king-of-wands", "King", "The leader"],
];

const MORE = [
  { to: "/atlas", name: "Atlas", about: "See how all 78 cards connect", art: ["the-star", "the-moon", "the-sun"] },
  { to: "/compare", name: "Compare", about: "Put cards side by side", art: ["the-empress", "the-emperor"] },
  { to: "/system", name: "Study", about: "Sources, symbols and history", art: ["the-hermit"] },
];

function Fan({ cards }: { cards: TarotCard[] }) {
  return (
    <div className="relative h-[240px] sm:h-[285px]" aria-hidden>
      {cards.map((c, i) => {
        const turn = i - (cards.length - 1) / 2;
        return (
          <span
            key={c.slug}
            className="absolute left-1/2 top-5 block w-[104px] sm:w-[124px]"
            style={{
              transform: `translateX(-50%) rotate(${turn * 10}deg)`,
              transformOrigin: "50% 420px",
            }}
          >
            <CardArt card={c} />
          </span>
        );
      })}
    </div>
  );
}

const H2 = "font-display text-[clamp(1.9rem,4vw,3rem)] leading-[1.05]";

export function LearnPage() {
  useEffect(() => {
    document.title = "Learn · Magpie’s Tarot";
  }, []);

  return (
    <>
      <LearnNav />
      <div className="mx-auto w-full max-w-[1400px] space-y-20 px-4 pb-24 pt-8 sm:space-y-28 sm:px-8">
        <section>
          <h1 className="font-display text-[clamp(2.25rem,5vw,3.75rem)] leading-none">
            78 cards, two families
          </h1>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {[
              { to: "/cards?category=major", n: 22, name: "Major Arcana", about: "Life’s big turning points", cards: MAJOR_FAN },
              { to: "/cards?category=minor", n: 56, name: "Minor Arcana", about: "Everyday life", cards: MINOR_FAN },
            ].map((f) => (
              <Link
                key={f.name}
                to={f.to}
                className="group block overflow-hidden rounded-[28px] px-6 pb-7 pt-4 text-center"
                style={{ backgroundColor: f.name === "Major Arcana" ? "#e8b93c" : "#a9cdd6" }}
              >
                <div className="transition-transform duration-500 group-hover:-translate-y-2">
                  <Fan cards={f.cards} />
                </div>
                <h2 className="relative font-display text-3xl sm:text-4xl">
                  {f.n} {f.name}
                </h2>
                <p className="mt-1.5 text-lg">{f.about}</p>
              </Link>
            ))}
          </div>
        </section>

        <section>
          <h2 className={H2}>Four suits</h2>
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {SUITS.map((s) => {
              const card = getCardBySlug(s.art);
              return card ? (
                <li key={s.suit}>
                  <Link
                    to={`/cards?category=${s.suit}`}
                    className="group flex h-full flex-col items-center rounded-[28px] px-4 pb-6 pt-7 text-center"
                    style={{ backgroundColor: s.color }}
                  >
                    <span className="block w-[70%] max-w-[180px] transition-transform duration-500 group-hover:-translate-y-2">
                      <CardArt card={card} />
                    </span>
                    <span className="mt-6 flex items-center gap-2 font-display text-2xl sm:text-3xl">
                      <SuitIcon suit={s.suit} width={28} height={28} />
                      {s.name}
                    </span>
                    <span className="mt-1 font-semibold">{s.element}</span>
                    <span className="mt-1 leading-snug">{s.about}</span>
                  </Link>
                </li>
              ) : null;
            })}
          </ul>
        </section>

        <section>
          <h2 className={H2}>The Fool’s journey</h2>
          <p className="mt-2 text-lg">The Major Arcana tell one story, from first step to homecoming.</p>
          <ol
            tabIndex={0}
            aria-label="The 22 Major Arcana in order"
            className="-mx-4 mt-6 flex snap-x gap-4 overflow-x-auto px-4 pb-8 pt-3 sm:-mx-8 sm:gap-5 sm:px-8"
          >
            {MAJORS.map((c) => (
              <li key={c.slug} className="w-[128px] shrink-0 snap-start scroll-ml-8 sm:w-[156px]">
                <Link to={`/cards/${c.slug}`} className="group block">
                  <span className="block transition-transform duration-300 group-hover:-translate-y-2">
                    <CardArt card={c} />
                  </span>
                  <span className="mt-3 block text-center font-medium leading-tight">{c.name}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className={H2}>Numbers build a story too</h2>
          <ol className="mt-8 grid grid-cols-5 gap-x-2.5 gap-y-6 sm:gap-x-4 lg:grid-cols-10">
            {NUMBERS.map(([slug, word], i) => {
              const card = getCardBySlug(slug);
              return card ? (
                <li key={slug} className="text-center">
                  <CardArt card={card} />
                  <span className="mt-2.5 block font-display text-2xl leading-none">{i + 1}</span>
                  <span className="mt-1 block text-[13px] font-medium leading-tight sm:text-[15px]">
                    {word}
                  </span>
                </li>
              ) : null;
            })}
          </ol>
        </section>

        <div className="grid gap-20 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
          <section>
            <h2 className={H2}>Then come the people</h2>
            <ul className="mt-8 grid grid-cols-4 gap-3 sm:gap-5">
              {PEOPLE.map(([slug, name, word]) => {
                const card = getCardBySlug(slug);
                return card ? (
                  <li key={slug} className="text-center">
                    <CardArt card={card} />
                    <span className="mt-3 block font-display text-xl leading-none sm:text-2xl">{name}</span>
                    <span className="mt-1.5 block text-sm font-medium leading-tight sm:text-base">
                      {word}
                    </span>
                  </li>
                ) : null;
              })}
            </ul>
          </section>

          <section>
            <h2 className={H2}>Upside down?</h2>
            <div className="mt-8 grid max-w-[420px] grid-cols-2 gap-5">
              {(["Out in the open", "Blocked, or held inside"] as const).map((word, i) => {
                const sun = getCardBySlug("the-sun");
                return sun ? (
                  <div key={word} className="text-center">
                    <CardArt card={sun} reversed={i === 1} />
                    <p className="mt-3 font-medium leading-tight">{word}</p>
                  </div>
                ) : null;
              })}
            </div>
          </section>
        </div>

        <section>
          <h2 className={H2}>Go further</h2>
          <ul className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {MORE.map((m) => (
              <li key={m.to}>
                <Link
                  to={m.to}
                  className="group flex h-full items-center gap-5 overflow-hidden rounded-[28px] border border-line bg-panel px-6 pt-6"
                >
                  <span className="flex-1 pb-6">
                    <span className="flex items-center gap-2 font-display text-3xl">
                      {m.name}
                      <ArrowIcon className="transition-transform duration-300 group-hover:translate-x-1.5" />
                    </span>
                    <span className="mt-1.5 block leading-snug text-muted">{m.about}</span>
                  </span>
                  <span className="-mb-14 flex self-end" aria-hidden>
                    {pick(m.art).map((c, i) => (
                      <span key={c.slug} className={`block w-[92px] ${i ? "-ml-12" : ""}`}>
                        <CardArt card={c} />
                      </span>
                    ))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <footer className="flex flex-col items-center gap-4 border-t border-line pt-10 text-center text-[15px] text-muted">
          <img src="/art/magpie.webp" alt="" className="w-36" loading="lazy" />
          <p className="max-w-lg">
            Card art by Pamela Colman Smith. Magpie watercolor by John Bewick,{" "}
            <a
              className="underline underline-offset-4"
              href="https://commons.wikimedia.org/wiki/File:John_Bewick_-_A_Magpie_-_B1977.14.4920_-_Yale_Center_for_British_Art.jpg"
            >
              Yale Center for British Art
            </a>
            , public domain.
          </p>
        </footer>
      </div>
    </>
  );
}
