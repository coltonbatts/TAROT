import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { CardReferenceBody } from "../components/CardReferenceBody";
import { soundscape } from "../lib/audio/soundscape";
import { ArrowIcon } from "../components/Icons";
import { useWash } from "../lib/ui/useWash";
import { getCardBySlug, tarotCards } from "../lib/tarot";

export function CardDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loupeEnabled, setLoupeEnabled] = useState(false);

  const card = useMemo(() => (slug ? getCardBySlug(slug) : undefined), [slug]);
  const librarySearch = useMemo(() => {
    const next = new URLSearchParams(searchParams);
    next.delete("orientation");
    return next.toString();
  }, [searchParams]);

  const backToLibrary = {
    pathname: "/cards",
    search: librarySearch ? `?${librarySearch}` : "",
  };

  const { prevCard, nextCard } = useMemo(() => {
    if (!card) return { prevCard: undefined, nextCard: undefined };
    const idx = tarotCards.findIndex((c) => c.slug === card.slug);
    return {
      prevCard: idx > 0 ? tarotCards[idx - 1] : tarotCards[tarotCards.length - 1],
      nextCard: idx >= 0 && idx < tarotCards.length - 1 ? tarotCards[idx + 1] : tarotCards[0],
    };
  }, [card]);

  useEffect(() => {
    document.title = card ? `${card.name} · Magpie’s Tarot` : "Card not found · Magpie’s Tarot";
  }, [card]);

  useWash(card?.slug);

  // Reset loupe when changing cards
  useEffect(() => {
    setLoupeEnabled(false);
  }, [slug]);

  const toggleOrientation = useCallback(() => {
    soundscape.playCardFlip(card?.arcana === "major");
    const nextParams = new URLSearchParams(searchParams);
    if (nextParams.get("orientation") === "reversed") nextParams.delete("orientation");
    else nextParams.set("orientation", "reversed");
    setSearchParams(nextParams, { replace: true });
  }, [card?.arcana, searchParams, setSearchParams]);

  // Keyboard shortcuts: ←/→ navigate deck, R reverse, Z loupe, C compare
  useEffect(() => {
    if (!card) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (event.key === "ArrowLeft" && prevCard) {
        event.preventDefault();
        soundscape.playTick();
        navigate({
          pathname: `/cards/${prevCard.slug}`,
          search: librarySearch ? `?${librarySearch}` : "",
        });
      } else if (event.key === "ArrowRight" && nextCard) {
        event.preventDefault();
        soundscape.playTick();
        navigate({
          pathname: `/cards/${nextCard.slug}`,
          search: librarySearch ? `?${librarySearch}` : "",
        });
      } else if (event.key.toLowerCase() === "r") {
        event.preventDefault();
        toggleOrientation();
      } else if (event.key.toLowerCase() === "z") {
        event.preventDefault();
        soundscape.playTick();
        setLoupeEnabled((v) => !v);
      } else if (event.key.toLowerCase() === "c") {
        event.preventDefault();
        navigate(`/compare?c=${encodeURIComponent(card.slug)}`);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [card, prevCard, nextCard, librarySearch, navigate, toggleOrientation]);

  if (!card) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-5 px-5 pb-24 text-center">
        <img src="/art/magpie.webp" alt="" className="w-56" />
        <h1 className="font-display text-4xl">That card isn’t in the deck</h1>
        <Link to={backToLibrary} className="btn btn-ink">
          See all cards
        </Link>
      </div>
    );
  }

  const search = librarySearch ? `?${librarySearch}` : "";

  return (
    <article className="mx-auto w-full max-w-[1280px] px-4 pb-24 sm:px-8">
      <nav aria-label="Browse cards" className="mb-4 flex items-center justify-between lg:mb-6">
        <Link to={backToLibrary} className="inline-flex min-h-11 items-center gap-2 font-semibold hover:underline">
          <ArrowIcon back width={20} height={20} />
          All cards
        </Link>
        {prevCard && nextCard ? (
          <div className="flex gap-1">
            <Link
              to={{ pathname: `/cards/${prevCard.slug}`, search }}
              aria-label={`Previous card: ${prevCard.name}`}
              title={prevCard.name}
              className="icon-btn"
            >
              <ArrowIcon back />
            </Link>
            <Link
              to={{ pathname: `/cards/${nextCard.slug}`, search }}
              aria-label={`Next card: ${nextCard.name}`}
              title={nextCard.name}
              className="icon-btn"
            >
              <ArrowIcon />
            </Link>
          </div>
        ) : null}
      </nav>

      <CardReferenceBody
        card={card}
        backSearch={librarySearch}
        syncOrientationInUrl
        loupeEnabled={loupeEnabled}
        onToggleLoupe={() => {
          soundscape.playTick();
          setLoupeEnabled((v) => !v);
        }}
      />

      <div className="mt-12 flex flex-wrap gap-2.5 lg:justify-end">
        <Link to={`/compare?c=${encodeURIComponent(card.slug)}`} className="btn">
          Compare this card
        </Link>
        <Link to={`/atlas?card=${encodeURIComponent(card.slug)}`} className="btn">
          Find it in the Atlas
        </Link>
      </div>
    </article>
  );
}
