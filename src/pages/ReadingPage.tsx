import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CardPicker } from "../components/CardPicker";
import { CloseIcon, OptionsIcon, SpreadPicture, SuitIcon } from "../components/Icons";
import { ReadingPanel } from "../components/ReadingPanel";
import { SpreadTable } from "../components/SpreadTable";
import { soundscape } from "../lib/audio/soundscape";
import {
  drawReading,
  hashSeedPhrase,
  isSpreadId,
  normalizeSeed,
  randomSeed,
  readingQuery,
  todaySeed,
  type DrawnCard,
  type Reading,
} from "../lib/deck/reading";
import { DEFAULT_SPREAD_ID, SPREADS, getSpread, type SpreadId } from "../lib/deck/spreads";
import { formatReadingAsMarkdown, synthesizeReading } from "../lib/deck/synthesis";
import {
  ELEMENT_THEMES,
  type CanonicalElement,
  type TarotCard,
  type TarotSuit,
} from "../lib/tarot";
import {
  formatOwnCards,
  ownCardsQuery,
  parseOwnCards,
  readOwnCard,
  type OwnCard,
} from "../lib/ui/ownCards";
import { useWash } from "../lib/ui/useWash";

/** What a table full of one element is about, in plain words. */
const ELEMENT_SUIT: Record<CanonicalElement, TarotSuit> = {
  fire: "wands",
  water: "cups",
  air: "swords",
  earth: "pentacles",
};
const ELEMENT_WORDS: Record<CanonicalElement, { name: string; about: string }> = {
  fire: { name: "Energy", about: "This one is about energy, drive and what you want." },
  water: { name: "Feeling", about: "This one is about feelings and the people close to you." },
  air: { name: "Thought", about: "This one is about thoughts, words and decisions." },
  earth: { name: "Everyday life", about: "This one is about work, money, home and health." },
};

const JOURNAL_KEY = "tarot.journal.v1";

type SavedReading = {
  id: string;
  savedAt: string;
  seed: number;
  spreadId: SpreadId;
  spreadName: string;
  reversed: boolean;
  question: string;
  notes?: string;
  cards: string[];
  /** Cards from the visitor's own deck, as they appear in the link. */
  mine?: string;
};

function loadJournal(): SavedReading[] {
  try {
    const raw = window.localStorage.getItem(JOURNAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistJournal(entries: SavedReading[]) {
  try {
    window.localStorage.setItem(JOURNAL_KEY, JSON.stringify(entries.slice(0, 40)));
  } catch {
    /* ignore storage quota errors */
  }
}

export function ReadingPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const rawSpread = searchParams.get("spread");
  const spreadId: SpreadId = isSpreadId(rawSpread) ? rawSpread : DEFAULT_SPREAD_ID;
  const reversed = searchParams.get("rev") === "1";
  const seed = normalizeSeed(searchParams.get("s"), todaySeed());
  const spread = getSpread(spreadId);

  // `mine` in the address means the cards come from the visitor's own deck, not a deal.
  const rawMine = searchParams.get("mine");
  const isOwn = rawMine !== null;
  const ownCards = useMemo(
    () => (rawMine === null ? [] : parseOwnCards(rawMine, spread.positions.length)),
    [rawMine, spread],
  );
  const mine = formatOwnCards(ownCards);

  /** What lies in each position. Null only while someone is still adding their own cards. */
  const slots = useMemo<Array<DrawnCard | null>>(
    () =>
      isOwn
        ? spread.positions.map((p, i) => readOwnCard(ownCards[i] ?? null, p))
        : drawReading(seed, spreadId, reversed).drawn,
    [isOwn, ownCards, seed, spread, spreadId, reversed],
  );
  const theReading = useMemo<Reading>(
    () => ({
      seed: isOwn ? 0 : seed,
      spread,
      reversals: isOwn || reversed,
      drawn: slots.filter((d): d is DrawnCard => d !== null),
    }),
    [isOwn, seed, spread, reversed, slots],
  );

  const synthesis = useMemo(() => synthesizeReading(theReading.drawn), [theReading.drawn]);

  // Turned cards belong to one deal. Storing the deal's key alongside them means a new deal
  // starts face down on its very first frame.
  const dealKey = isOwn ? `mine-${spreadId}` : `${seed}-${spreadId}-${reversed}`;
  const [turned, setTurned] = useState<{ key: string; cards: number[]; current: number | null }>({
    key: dealKey,
    cards: [],
    current: null,
  });
  const live = turned.key === dealKey ? turned : { key: dealKey, cards: [], current: null };
  // Your own cards are face up as soon as you add them.
  const revealedIndices = isOwn ? slots.flatMap((d, i) => (d ? [i] : [])) : live.cards;
  const current =
    isOwn && (live.current === null || !slots[live.current])
      ? (revealedIndices[0] ?? null)
      : live.current;
  /** Which position the card picker is filling, if it is open. */
  const [picking, setPicking] = useState<number | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const optionsRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const activeSpreadRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // The spread row scrolls sideways on phones; keep the chosen one in sight.
    const button = activeSpreadRef.current;
    const row = button?.parentElement;
    if (button && row)
      row.scrollLeft = button.offsetLeft - (row.clientWidth - button.offsetWidth) / 2;
  }, [spreadId]);
  const [question, setQuestion] = useState("");
  const [reflectionNotes, setReflectionNotes] = useState("");
  const [seedPhrase, setSeedPhrase] = useState("");
  const [copied, setCopied] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [journal, setJournal] = useState<SavedReading[]>(() =>
    typeof window !== "undefined" ? loadJournal() : [],
  );

  // Adopt today's seed in the URL on a seedless visit.
  useEffect(() => {
    if (isOwn || searchParams.get("s")) return;
    const next = new URLSearchParams(searchParams);
    next.set("s", String(seed));
    setSearchParams(next, { replace: true });
  }, [isOwn, searchParams, seed, setSearchParams]);

  useEffect(() => {
    setSavedFeedback(false);
  }, [dealKey, mine]);

  useEffect(() => {
    if (!optionsOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!optionsRef.current?.contains(e.target as Node)) setOptionsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOptionsOpen(false);
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [optionsOpen]);

  useEffect(() => {
    document.title = `${spread.name} · Magpie Tarot`;
  }, [spread.name]);

  const totalCards = spread.positions.length;
  const allRevealed = revealedIndices.length === totalCards && totalCards > 0;

  useWash(current != null ? slots[current]?.card.slug : null);

  const setParam = useCallback(
    (key: string, value: string | null, replace = false) => {
      const next = new URLSearchParams(searchParams);
      if (value === null) next.delete(key);
      else next.set(key, value);
      setSearchParams(next, { replace });
    },
    [searchParams, setSearchParams],
  );

  const deal = useCallback(() => {
    soundscape.playDeal();
    setParam("s", String(randomSeed()));
  }, [setParam]);

  const applySeedPhrase = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!seedPhrase.trim()) return;
      soundscape.playDeal();
      const hashed = hashSeedPhrase(seedPhrase);
      setParam("s", String(hashed));
      if (!question.trim() && !/^\d+$/.test(seedPhrase.trim())) {
        setQuestion(seedPhrase.trim());
      }
      setSeedPhrase("");
    },
    [question, seedPhrase, setParam],
  );

  /** On a phone the words sit below the table, so bring them into view. */
  const showPanel = () => {
    if (window.matchMedia("(max-width: 1023px)").matches) {
      window.setTimeout(
        () => panelRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }),
        450,
      );
    }
  };

  const setOwnCard = (idx: number, own: OwnCard) => {
    const next = spread.positions.map((_, i) => (i === idx ? own : (ownCards[i] ?? null)));
    setParam("mine", formatOwnCards(next), true);
    setTurned({ key: dealKey, cards: [], current: idx });
  };

  const pickCard = (card: TarotCard) => {
    if (picking === null) return;
    soundscape.playCardFlip(card.arcana === "major");
    setOwnCard(picking, { card, orientation: "upright" });
    setPicking(null);
    showPanel();
  };

  const startOver = () => {
    soundscape.playTick();
    setParam("mine", "", true);
    setReflectionNotes("");
    setQuestion("");
  };

  /** Turn a card over, or if it is already face up, just bring it into the panel. */
  const selectCard = (idx: number) => {
    const drawn = slots[idx];
    if (!drawn) {
      if (isOwn) setPicking(idx);
      return;
    }
    if (revealedIndices.includes(idx)) soundscape.playTick();
    else soundscape.playCardFlip(drawn.card.arcana === "major");
    setTurned({
      key: dealKey,
      cards: revealedIndices.includes(idx) ? revealedIndices : [...revealedIndices, idx],
      current: idx,
    });
    showPanel();
  };

  const turnAll = () => {
    soundscape.playDeal();
    setTurned({
      key: dealKey,
      cards: Array.from({ length: totalCards }, (_, i) => i),
      current: current ?? 0,
    });
  };

  const permalink = useMemo(() => {
    if (typeof window === "undefined") return "";
    const query = isOwn ? ownCardsQuery(spreadId, mine) : readingQuery(seed, spreadId, reversed);
    return `${window.location.origin}/reading?${query}`;
  }, [isOwn, mine, seed, spreadId, reversed]);

  const copyPermalink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(permalink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }, [permalink]);

  const copyMarkdown = useCallback(async () => {
    const md = formatReadingAsMarkdown({
      reading: theReading,
      synthesis,
      question,
      notes: reflectionNotes,
      permalink,
    });
    try {
      // The heading cites a deal number, which your own cards don't have.
      await navigator.clipboard.writeText(isOwn ? md.replace(/ — Deal #0$/m, "") : md);
      setCopiedMd(true);
      window.setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      setCopiedMd(false);
    }
  }, [isOwn, permalink, question, reflectionNotes, synthesis, theReading]);

  const saveToJournal = useCallback(() => {
    const entry: SavedReading = {
      id: `${seed}-${spreadId}-${reversed ? "r" : "u"}-${Date.now()}`,
      savedAt: new Date().toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      seed: isOwn ? 0 : seed,
      spreadId,
      spreadName: spread.name,
      reversed,
      question: question.trim(),
      notes: reflectionNotes.trim() || undefined,
      cards: theReading.drawn.map(
        (d) => `${d.card.name}${d.orientation === "reversed" ? " (rev)" : ""}`,
      ),
      ...(isOwn ? { mine } : {}),
    };
    const next = [
      entry,
      ...journal.filter(
        (j) =>
          !(isOwn
            ? // The same card can turn up on another night, so only replace today's.
              j.mine === mine && j.spreadId === spreadId && j.savedAt === entry.savedAt
            : j.mine === undefined &&
              j.seed === seed &&
              j.spreadId === spreadId &&
              j.reversed === reversed),
      ),
    ];
    setJournal(next);
    persistJournal(next);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
  }, [
    isOwn,
    journal,
    mine,
    question,
    reflectionNotes,
    reversed,
    seed,
    spread.name,
    spreadId,
    theReading.drawn,
  ]);

  const deleteJournalEntry = useCallback(
    (id: string) => {
      const next = journal.filter((j) => j.id !== id);
      setJournal(next);
      persistJournal(next);
    },
    [journal],
  );

  const exportJournalJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(journal, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tarot-journal-${todaySeed()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [journal]);

  const compareHref = useMemo(() => {
    const q = new URLSearchParams();
    for (const d of theReading.drawn.slice(0, 6)) {
      q.append("c", d.orientation === "reversed" ? `${d.card.slug}:r` : d.card.slug);
    }
    return `/compare?${q.toString()}`;
  }, [theReading.drawn]);

  const nextFaceDown = slots.findIndex((_, i) => !revealedIndices.includes(i));
  const dominant = synthesis.dominantElement;

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-2 sm:px-8">
      <h1 className="sr-only">Reading: {spread.name}</h1>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div
          role="group"
          aria-label="Choose a spread"
          className="relative -mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0"
        >
          {SPREADS.map((s) => {
            const active = s.id === spread.id;
            return (
              <button
                key={s.id}
                ref={active ? activeSpreadRef : undefined}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  soundscape.playTick();
                  setParam("spread", s.id, true);
                }}
                className={`flex shrink-0 flex-col items-center justify-end gap-2 rounded-2xl px-3.5 pb-2 pt-3 text-sm font-semibold transition-colors ${
                  active ? "bg-bone text-panel" : "hover:bg-bone/10"
                }`}
              >
                <span className="flex h-10 items-center text-bone">
                  <SpreadPicture
                    id={s.id}
                    className={s.id === "celtic" || s.id === "house" ? "h-10 w-auto" : "h-7 w-auto"}
                  />
                </span>
                {s.name}
              </button>
            );
          })}
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          {isOwn ? (
            <button
              type="button"
              onClick={startOver}
              disabled={!mine}
              className="btn flex-1 sm:flex-none"
            >
              Start over
            </button>
          ) : (
            <button type="button" onClick={deal} className="btn btn-ink flex-1 sm:flex-none">
              Shuffle
            </button>
          )}
          {!isOwn && !allRevealed ? (
            <button type="button" onClick={turnAll} className="btn flex-1 sm:flex-none">
              Turn all
            </button>
          ) : null}
          <div ref={optionsRef} className="relative">
            <button
              type="button"
              aria-expanded={optionsOpen}
              aria-label="Reading options"
              onClick={() => setOptionsOpen((v) => !v)}
              className="icon-btn border border-bone/30"
            >
              {optionsOpen ? <CloseIcon /> : <OptionsIcon />}
            </button>
            {optionsOpen ? (
              <div className="absolute right-0 top-full z-30 mt-2 w-[min(340px,calc(100vw-32px))] space-y-5 rounded-[20px] border border-line bg-panel p-5 shadow-[0_24px_60px_-20px_rgb(40_28_10/0.5)]">
                <label className="block">
                  <span className="font-semibold">Your question</span>
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="What’s on your mind?"
                    className="mt-2 h-11 w-full rounded-xl border border-line-strong bg-void px-3.5 placeholder:text-faint"
                  />
                </label>

                {isOwn ? null : (
                  <>
                    <label className="flex cursor-pointer items-center justify-between gap-4">
                      <span>
                        <span className="block font-semibold">Upside-down cards</span>
                        <span className="text-sm text-muted">Some cards land reversed</span>
                      </span>
                      <input
                        type="checkbox"
                        role="switch"
                        checked={reversed}
                        onChange={() => {
                          soundscape.playTick();
                          setParam("rev", reversed ? null : "1", true);
                        }}
                        className="relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-bone/30 transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-panel after:transition-transform checked:bg-bone checked:after:translate-x-5"
                      />
                    </label>

                    <form onSubmit={applySeedPhrase}>
                      <label htmlFor="seed-phrase" className="font-semibold">
                        Deal from a word
                      </label>
                      <p className="text-sm text-muted">
                        The same word always deals the same cards
                      </p>
                      <div className="mt-2 flex gap-2">
                        <input
                          id="seed-phrase"
                          type="text"
                          value={seedPhrase}
                          onChange={(e) => setSeedPhrase(e.target.value)}
                          placeholder="A name, a date…"
                          className="h-11 min-w-0 flex-1 rounded-xl border border-line-strong bg-void px-3.5 placeholder:text-faint"
                        />
                        <button type="submit" disabled={!seedPhrase.trim()} className="btn">
                          Deal
                        </button>
                      </div>
                    </form>

                    <button
                      type="button"
                      onClick={() => {
                        soundscape.playTick();
                        setParam("s", String(todaySeed()));
                        setOptionsOpen(false);
                      }}
                      className="font-semibold underline decoration-2 underline-offset-4"
                    >
                      Go back to today’s cards
                    </button>
                  </>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div
        role="group"
        aria-label="Whose cards"
        className="mx-auto mt-6 flex w-full max-w-[400px] rounded-full border border-bone/30 p-1"
      >
        {[false, true].map((own) => (
          <button
            key={String(own)}
            type="button"
            aria-pressed={isOwn === own}
            onClick={() => {
              if (own === isOwn) return;
              soundscape.playTick();
              setParam("mine", own ? "" : null);
            }}
            className={`min-h-11 flex-1 rounded-full px-3 text-[15px] font-semibold transition-colors ${
              isOwn === own ? "bg-bone text-panel" : "hover:bg-bone/10"
            }`}
          >
            {own ? "Use my own cards" : "Deal for me"}
          </button>
        ))}
      </div>

      {question.trim() ? (
        <p className="mt-8 text-center font-display text-2xl sm:text-3xl">{question.trim()}</p>
      ) : null}

      <div className="mt-8 grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14">
        <SpreadTable
          key={dealKey}
          spreadId={spreadId}
          drawn={slots}
          turned={revealedIndices}
          current={current}
          onSelect={selectCard}
        />
        <div ref={panelRef} className="scroll-mb-6">
          <ReadingPanel
            drawn={current != null ? (slots[current] ?? undefined) : undefined}
            total={totalCards}
            showArt={spreadId === "celtic"}
            onNext={nextFaceDown >= 0 ? () => selectCard(nextFaceDown) : undefined}
            own={
              isOwn && current !== null
                ? {
                    onReversed: (value) => {
                      const own = ownCards[current];
                      if (!own) return;
                      soundscape.playTick();
                      setOwnCard(current, { ...own, orientation: value ? "reversed" : "upright" });
                    },
                    onChange: () => setPicking(current),
                  }
                : isOwn
                  ? { onReversed: () => {}, onChange: () => {} }
                  : undefined
            }
          />
        </div>
      </div>

      {allRevealed ? (
        <section aria-label="All together" className="obsidian-panel mt-14 p-6 sm:p-9">
          {totalCards > 1 ? (
            <div className="grid gap-8 md:grid-cols-[1fr_1.1fr] md:items-center">
              <div>
                <h2 className="font-display text-3xl sm:text-4xl">All together</h2>
                <p className="mt-3 text-lg leading-relaxed">
                  {dominant
                    ? ELEMENT_WORDS[dominant].about
                    : "No single theme takes over. Each card has its own say."}
                  {synthesis.majorCount >= Math.ceil(totalCards / 2)
                    ? " The big cards lead here, so think big picture."
                    : ""}
                </p>
              </div>
              <ul className="grid grid-cols-4 gap-2 sm:gap-4">
                {synthesis.elementCounts.map((item) => (
                  <li key={item.element} className="flex flex-col items-center text-center">
                    <span
                      className="flex h-28 w-full items-end overflow-hidden rounded-xl bg-inset"
                      aria-hidden
                    >
                      <span
                        className="block w-full transition-all duration-700"
                        style={{
                          height: `${item.ratio * 100}%`,
                          backgroundColor: ELEMENT_THEMES[item.element].accent,
                        }}
                      />
                    </span>
                    <SuitIcon
                      suit={ELEMENT_SUIT[item.element]}
                      className="mt-3"
                      width={28}
                      height={28}
                    />
                    <span className="mt-1 text-sm font-semibold leading-tight">
                      {ELEMENT_WORDS[item.element].name}
                    </span>
                    <span className="text-sm text-muted">{item.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <label className={`block ${totalCards > 1 ? "mt-9" : ""}`}>
            <span className="font-semibold">Your notes</span>
            <textarea
              rows={2}
              value={reflectionNotes}
              onChange={(e) => setReflectionNotes(e.target.value)}
              placeholder="What stands out to you?"
              className="mt-2 block w-full rounded-xl border border-line-strong bg-void p-3.5 placeholder:text-faint"
            />
          </label>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button type="button" onClick={saveToJournal} className="btn btn-ink">
              {savedFeedback ? "Saved" : "Save reading"}
            </button>
            <button type="button" onClick={copyPermalink} className="btn">
              {copied ? "Link copied" : "Copy link"}
            </button>
            <button type="button" onClick={copyMarkdown} className="btn">
              {copiedMd ? "Text copied" : "Copy as text"}
            </button>
            {totalCards > 1 ? (
              <Link to={compareHref} className="btn">
                Compare cards
              </Link>
            ) : null}
          </div>

          {synthesis.insights.length ||
          synthesis.adjacentDignities.length ||
          synthesis.relationshipChains.length ? (
            <details className="group mt-8 border-t border-line pt-5">
              <summary className="cursor-pointer text-lg font-semibold">For deeper study</summary>
              <div className="mt-5 grid gap-8 leading-relaxed text-muted md:grid-cols-2">
                <ul className="space-y-3">
                  {synthesis.insights.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                  {synthesis.numberEchoes.map((echo) => (
                    <li key={echo.number}>
                      <strong className="font-semibold text-bone">{echo.rankLabel}</strong>{" "}
                      {echo.cards.map((c) => c.name).join(", ")}
                    </li>
                  ))}
                  {synthesis.sharedKeywords.length ? (
                    <li>
                      <strong className="font-semibold text-bone">Recurring words</strong>{" "}
                      {synthesis.sharedKeywords.slice(0, 8).join(", ")}
                    </li>
                  ) : null}
                </ul>
                <ul className="space-y-3">
                  {synthesis.adjacentDignities.map((pair) => (
                    <li key={`${pair.leftIndex}-${pair.rightIndex}`}>
                      <strong className="font-semibold text-bone">
                        {pair.left.card.name} and {pair.right.card.name}: {pair.dignity.label}.
                      </strong>{" "}
                      {pair.dignity.summary}
                    </li>
                  ))}
                  {synthesis.relationshipChains.map((c) => (
                    <li key={`${c.from.slug}-${c.to.slug}-${c.kind}`}>
                      {c.from.name} ({c.kind}) {c.to.name}
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          ) : null}
        </section>
      ) : null}

      {journal.length > 0 ? (
        <section aria-label="Saved readings" className="mt-14">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-3xl">Saved readings</h2>
            <button type="button" onClick={exportJournalJson} className="btn">
              Export
            </button>
          </div>
          <ul className="mt-5 grid gap-4 md:grid-cols-2">
            {journal.map((entry) => (
              <li key={entry.id} className="obsidian-panel flex items-start gap-4 p-5">
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/reading?${
                      entry.mine !== undefined
                        ? ownCardsQuery(entry.spreadId, entry.mine)
                        : readingQuery(entry.seed, entry.spreadId, entry.reversed)
                    }`}
                    className="font-display text-xl underline decoration-1 underline-offset-4"
                  >
                    {entry.question || entry.spreadName}
                  </Link>
                  <p className="mt-1 text-sm text-muted">{entry.savedAt}</p>
                  <p className="mt-2 text-[15px] leading-snug">{entry.cards.join(", ")}</p>
                  {entry.notes ? (
                    <p className="mt-2 text-[15px] text-muted">{entry.notes}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => deleteJournalEntry(entry.id)}
                  aria-label={`Remove saved reading from ${entry.savedAt}`}
                  className="icon-btn -mr-2 -mt-2"
                >
                  <CloseIcon width={20} height={20} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {picking !== null ? (
        <CardPicker
          label={spread.positions[picking]?.label ?? ""}
          used={slots.flatMap((d, i) => (d && i !== picking ? [d.card.slug] : []))}
          onPick={pickCard}
          onClose={() => setPicking(null)}
        />
      ) : null}
    </div>
  );
}
