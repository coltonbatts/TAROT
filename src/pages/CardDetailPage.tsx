import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { CardReferenceBody } from "../components/CardReferenceBody";
import { soundscape } from "../lib/audio/soundscape";
import { applyAmbientAura, getCardBySlug, getCardElement, tarotCards } from "../lib/tarot";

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
    pathname: "/",
    search: librarySearch ? `?${librarySearch}` : "",
  };

  const { prevCard, nextCard, deckIndex } = useMemo(() => {
    if (!card) return { prevCard: undefined, nextCard: undefined, deckIndex: -1 };
    const idx = tarotCards.findIndex((c) => c.slug === card.slug);
    return {
      deckIndex: idx,
      prevCard: idx > 0 ? tarotCards[idx - 1] : tarotCards[tarotCards.length - 1],
      nextCard: idx >= 0 && idx < tarotCards.length - 1 ? tarotCards[idx + 1] : tarotCards[0],
    };
  }, [card]);

  useEffect(() => {
    document.title = card ? `${card.name} · Tarot` : "Card Not Found · Tarot";
  }, [card]);

  // Dynamic elemental ambient aura matching the active card
  useEffect(() => {
    if (!card) {
      applyAmbientAura("default");
      return;
    }
    const el = getCardElement(card);
    applyAmbientAura(el ?? "default");
    return () => applyAmbientAura("default");
  }, [card]);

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
      <div className="flex min-h-[70vh] flex-col justify-center px-4 py-16 sm:px-6 lg:px-8">
        <div className="obsidian-panel mx-auto w-full max-w-xl space-y-6 p-8 sm:p-10">
          <p className="font-mono text-[10px] uppercase tracking-label text-ochre/90">404</p>
          <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-medium leading-tight tracking-tight">
            Record not found
          </h1>
          <p className="text-sm text-muted">No card matches this address in the archive.</p>
          <Link
            to={backToLibrary}
            className="inline-flex border border-line bg-inset px-4 py-2.5 font-mono text-xs uppercase tracking-archive text-bone transition duration-200 hover:border-line-strong hover:bg-blood/25 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
          >
            ← Return to Library
          </Link>
        </div>
      </div>
    );
  }

  return (
    <article className="relative mx-auto w-full max-w-[1320px] px-4 pb-24 pt-6 sm:px-6 lg:px-10 lg:pt-8">
      {/* Sub-navigation bar */}
      <nav
        aria-label="Card navigation"
        className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line/70 pb-4 lg:mb-10"
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link
            to={backToLibrary}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-archive text-muted transition hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
          >
            <span aria-hidden>←</span> Library
          </Link>
          {deckIndex >= 0 ? (
            <span className="font-mono text-[10px] tabular-nums text-faint">
              {String(deckIndex + 1).padStart(2, "0")} / {tarotCards.length}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/atlas?card=${encodeURIComponent(card.slug)}`}
            className="border border-line bg-panel px-2.5 py-1 font-mono text-[10px] uppercase tracking-archive text-muted transition hover:border-ochre/60 hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ochre"
          >
            ◈ Atlas
          </Link>
          <Link
            to={`/compare?c=${encodeURIComponent(card.slug)}`}
            className="border border-line bg-panel px-2.5 py-1 font-mono text-[10px] uppercase tracking-archive text-muted transition hover:border-line-strong hover:text-bone focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-line-strong"
          >
            + Compare (C)
          </Link>
          {prevCard && nextCard ? (
            <div className="flex items-center gap-1 border border-line bg-panel p-0.5">
              <Link
                to={{
                  pathname: `/cards/${prevCard.slug}`,
                  search: librarySearch ? `?${librarySearch}` : "",
                }}
                title={`Previous: ${prevCard.name} (←)`}
                aria-label={`Previous card: ${prevCard.name}`}
                className="px-2.5 py-1 font-mono text-[10px] text-muted transition hover:bg-inset hover:text-bone"
              >
                ← Prev
              </Link>
              <span className="h-3 w-px bg-line" aria-hidden />
              <Link
                to={{
                  pathname: `/cards/${nextCard.slug}`,
                  search: librarySearch ? `?${librarySearch}` : "",
                }}
                title={`Next: ${nextCard.name} (→)`}
                aria-label={`Next card: ${nextCard.name}`}
                className="px-2.5 py-1 font-mono text-[10px] text-muted transition hover:bg-inset hover:text-bone"
              >
                Next →
              </Link>
            </div>
          ) : null}
        </div>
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

      {/* Bottom Prev / Next deck footer */}
      {prevCard && nextCard ? (
        <footer className="mt-16 grid grid-cols-1 gap-4 border-t border-line pt-8 sm:grid-cols-2">
          <Link
            to={{
              pathname: `/cards/${prevCard.slug}`,
              search: librarySearch ? `?${librarySearch}` : "",
            }}
            className="obsidian-panel specular-edge group flex flex-col p-4 transition hover:border-line-strong"
          >
            <span className="font-mono text-[10px] uppercase tracking-label text-faint">
              ← Previous card
            </span>
            <span className="mt-1 font-display text-lg text-bone group-hover:text-bone-50">
              {prevCard.name}
            </span>
          </Link>

          <Link
            to={{
              pathname: `/cards/${nextCard.slug}`,
              search: librarySearch ? `?${librarySearch}` : "",
            }}
            className="obsidian-panel specular-edge group flex flex-col items-end p-4 text-right transition hover:border-line-strong"
          >
            <span className="font-mono text-[10px] uppercase tracking-label text-faint">
              Next card →
            </span>
            <span className="mt-1 font-display text-lg text-bone group-hover:text-bone-50">
              {nextCard.name}
            </span>
          </Link>
        </footer>
      ) : null}
    </article>
  );
}
