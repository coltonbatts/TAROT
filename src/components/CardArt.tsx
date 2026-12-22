import { useEffect, useRef } from "react";
import type { TarotCard } from "../lib/tarot";
import { tarotCardDetailPath, tarotCardThumbnailPath } from "../lib/tarot/thumbnailPath";
import { TarotCardImage } from "./TarotCardImage";

export const CARD_BACK = "/card-images/back.jpg";

type CardArtProps = {
  /** Omit for the back of the deck. */
  card?: TarotCard;
  large?: boolean;
  reversed?: boolean;
  alt?: string;
  eager?: boolean;
  className?: string;
};

export function CardArt({ card, large, reversed, alt = "", eager, className = "" }: CardArtProps) {
  const path = card?.imagePath ?? CARD_BACK;
  return (
    <TarotCardImage
      src={large ? tarotCardDetailPath(path) : tarotCardThumbnailPath(path)}
      highResSrc={path}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      className={`card-face block aspect-card w-full object-cover ${reversed ? "rotate-180" : ""} ${className}`}
    />
  );
}

type FlipCardProps = {
  card: TarotCard;
  open: boolean;
  onFlip: () => void;
  label: string;
  reversed?: boolean;
  large?: boolean;
  className?: string;
};

export function FlipCard({ card, open, onFlip, label, reversed, large, className = "" }: FlipCardProps) {
  // Fetch the face ahead of time so the turn never lands on a blank card, and keep it
  // mounted afterwards so turning back animates too.
  const face = large ? tarotCardDetailPath(card.imagePath) : tarotCardThumbnailPath(card.imagePath);
  useEffect(() => {
    new Image().src = face;
  }, [face]);
  const seen = useRef(false);
  if (open) seen.current = true;

  return (
    <button
      type="button"
      onClick={onFlip}
      aria-label={label}
      className={`flip-scene block w-full rounded-[5%/2.925%] ${className}`}
    >
      <span className={`flip-card block aspect-card w-full ${open ? "is-face" : ""}`}>
        <span className="flip-face block">
          <CardArt large={large} eager />
        </span>
        <span className="flip-face flip-face-b block">
          {seen.current ? <CardArt card={card} large={large} reversed={reversed} eager /> : null}
        </span>
      </span>
    </button>
  );
}
