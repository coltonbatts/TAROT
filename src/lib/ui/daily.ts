import { useEffect, useState } from "react";
import { seededShuffle } from "../deck/shuffle";
import { tarotCards, type TarotCard } from "../tarot";

/** Whole days since 1970 on the visitor's own calendar, so it steps at their midnight. */
export function dayNumber(date = new Date()): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

/** Spread neighbouring rounds far apart, so one shuffle never resembles the next. */
const roundSeed = (round: number) => Math.imul(round, 0x9e3779b1) >>> 0;

/**
 * The card for a day. The whole deck is shuffled once and dealt one card a day,
 * so every card comes up once in 78 days before the deck is shuffled again.
 */
export function dailyCard(day: number): TarotCard {
  const size = tarotCards.length;
  const round = Math.floor(day / size);
  const deck = seededShuffle(tarotCards, roundSeed(round));
  const last = seededShuffle(tarotCards, roundSeed(round - 1))[size - 1]!;
  // Never open a new round with the card that closed the previous one.
  if (deck[0]!.slug === last.slug) [deck[0], deck[1]] = [deck[1]!, deck[0]!];
  return deck[day % size]!;
}

/** Today's day number, kept current while the page stays open past midnight. */
export function useToday(): number {
  const [day, setDay] = useState(() => dayNumber());
  useEffect(() => {
    const check = () => setDay(dayNumber());
    const timer = window.setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, []);
  return day;
}
