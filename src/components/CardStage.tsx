import { useCallback, useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import type { TarotOrientation } from "../lib/tarot";
import { TurnIcon, ZoomIcon } from "./Icons";
import type { CardSymbol } from "./SymbolCrop";
import { TarotCardImage } from "./TarotCardImage";

const MAX_TILT_DEG = 9;
const DRAG_THRESHOLD_PX = 14;
const LOUPE_ZOOM = 2.4;

type CardStageProps = {
  src: string;
  highResSrc?: string;
  alt: string;
  orientation: TarotOrientation;
  className?: string;
  loupeEnabled?: boolean;
  onToggleLoupe?: () => void;
  /** Short tap / click without drag toggles upright ↔ reversed (detail page). */
  onOrientationCycle?: () => void;
  /** Dims the card except for one detail. */
  spotlight?: CardSymbol | null;
};

export function CardStage({
  src,
  highResSrc,
  alt,
  orientation,
  className,
  loupeEnabled = false,
  onToggleLoupe,
  onOrientationCycle,
  spotlight,
}: CardStageProps) {
  const reduced = usePrefersReducedMotion();
  const [finePointer, setFinePointer] = useState(false);
  const [coarsePointer, setCoarsePointer] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardBodyRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const pointerOrigin = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);

  // Smooth spring-damped 3D tilt via requestAnimationFrame (zero React re-renders per frame)
  const targetTilt = useRef({ rx: 0, ry: 0, gx: 50, gy: 42, scale: 1 });
  const currentTilt = useRef({ rx: 0, ry: 0, gx: 50, gy: 42, scale: 1 });

  const [loupePos, setLoupePos] = useState<{ x: number; y: number; visible: boolean }>({
    x: 50,
    y: 50,
    visible: false,
  });

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)");
    const coarse = window.matchMedia("(pointer: coarse)");
    const sync = () => {
      setFinePointer(fine.matches);
      setCoarsePointer(coarse.matches);
    };
    sync();
    fine.addEventListener("change", sync);
    coarse.addEventListener("change", sync);
    return () => {
      fine.removeEventListener("change", sync);
      coarse.removeEventListener("change", sync);
    };
  }, []);

  const tiltAllowed = !reduced && !loupeEnabled;

  useEffect(() => {
    if (!tiltAllowed) {
      if (cardBodyRef.current) {
        cardBodyRef.current.style.transform = "perspective(1100px) rotateX(0deg) rotateY(0deg) scale(1)";
      }
      return;
    }

    let rafId = 0;
    const tick = () => {
      const t = targetTilt.current;
      const c = currentTilt.current;
      const ease = 0.14;
      c.rx += (t.rx - c.rx) * ease;
      c.ry += (t.ry - c.ry) * ease;
      c.gx += (t.gx - c.gx) * ease;
      c.gy += (t.gy - c.gy) * ease;
      c.scale += (t.scale - c.scale) * 0.2;

      if (cardBodyRef.current) {
        cardBodyRef.current.style.transform = `perspective(1100px) rotateX(${c.rx.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg) translateZ(0) scale(${c.scale.toFixed(4)})`;
      }
      if (sheenRef.current) {
        sheenRef.current.style.background = `radial-gradient(circle at ${c.gx.toFixed(1)}% ${c.gy.toFixed(1)}%, rgba(247,238,215,0.28) 0%, rgba(191,164,113,0.08) 28%, transparent 56%)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [tiltAllowed]);

  const updatePointer = useCallback(
    (clientX: number, clientY: number) => {
      if (!stageRef.current) return;
      const r = stageRef.current.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
      const ny = Math.max(0, Math.min(1, (clientY - r.top) / r.height));

      if (loupeEnabled) {
        setLoupePos({ x: nx * 100, y: ny * 100, visible: true });
        return;
      }

      if (!tiltAllowed) return;
      const px = nx - 0.5;
      const py = ny - 0.5;
      targetTilt.current.rx = Math.max(-1, Math.min(1, -py * 2)) * MAX_TILT_DEG;
      targetTilt.current.ry = Math.max(-1, Math.min(1, px * 2)) * MAX_TILT_DEG;
      targetTilt.current.gx = nx * 100;
      targetTilt.current.gy = ny * 100;
    },
    [loupeEnabled, tiltAllowed],
  );

  const resetTilt = useCallback(() => {
    targetTilt.current = { rx: 0, ry: 0, gx: 50, gy: 42, scale: 1 };
    setLoupePos((p) => (p.visible ? { ...p, visible: false } : p));
  }, []);

  const faceRotation = orientation === "reversed" ? "rotate(180deg)" : "rotate(0deg)";

  const handlePointerDown = (e: React.PointerEvent) => {
    pointerOrigin.current = { x: e.clientX, y: e.clientY };
    dragged.current = false;
    targetTilt.current.scale = 0.986;
    if (finePointer) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (pointerOrigin.current) {
      const dx = e.clientX - pointerOrigin.current.x;
      const dy = e.clientY - pointerOrigin.current.y;
      if (dx * dx + dy * dy > DRAG_THRESHOLD_PX * DRAG_THRESHOLD_PX) {
        dragged.current = true;
      }
    }

    if (loupeEnabled || (tiltAllowed && ((finePointer && e.buttons === 0) || e.buttons === 1))) {
      updatePointer(e.clientX, e.clientY);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    targetTilt.current.scale = 1;
    if (finePointer) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    if (
      !loupeEnabled &&
      onOrientationCycle &&
      pointerOrigin.current &&
      !dragged.current &&
      !coarsePointer
    ) {
      onOrientationCycle();
    }
    pointerOrigin.current = null;
    if (!loupeEnabled) resetTilt();
  };

  const handlePointerCancel = (e: React.PointerEvent) => {
    pointerOrigin.current = null;
    resetTilt();
    if (finePointer) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
  };

  // Keep the last detail in place while the spotlight fades out.
  const lastSpot = useRef<CardSymbol | null>(null);
  if (spotlight) lastSpot.current = spotlight;
  const shown = spotlight ?? lastSpot.current;

  const interactive = Boolean(onOrientationCycle);
  const loupeImgSrc = src;
  const loupeBgX = orientation === "reversed" ? 100 - loupePos.x : loupePos.x;
  const loupeBgY = orientation === "reversed" ? 100 - loupePos.y : loupePos.y;

  return (
    <figure
      className={[
        "card-stage-root relative flex w-[min(64vw,calc((100dvh-190px)*0.585),500px)] min-w-[220px] lg:w-[min(36vw,calc((100dvh-260px)*0.585),500px)] flex-col items-center",
        className ?? "",
      ].join(" ")}
    >
      <div className="relative w-full">
        <div
          ref={stageRef}
          role={interactive ? "button" : undefined}
          tabIndex={interactive ? 0 : undefined}
          aria-label={
            interactive
              ? loupeEnabled
                ? `${alt}. Zoomed in. Move across the card to look closer.`
                : coarsePointer
                  ? alt
                  : `${alt}. Turn upside down`
              : undefined
          }
          onKeyDown={
            interactive
              ? (ev) => {
                  if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault();
                    onOrientationCycle?.();
                  }
                }
              : undefined
          }
          className={[
            "relative mx-auto aspect-card w-full rounded-[5%/2.925%]",
            loupeEnabled ? "cursor-crosshair touch-none" : tiltAllowed ? "cursor-pointer touch-manipulation" : "",
            interactive ? "select-none" : "",
          ].join(" ")}
          style={{ perspective: tiltAllowed ? "1100px" : undefined }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onPointerLeave={(e) => {
            if (e.buttons === 0) {
              pointerOrigin.current = null;
              resetTilt();
            }
          }}
        >
          <div
            ref={cardBodyRef}
            className="relative h-full w-full [transform-style:preserve-3d] will-change-transform"
          >
            <div
              className="card-face absolute inset-0 overflow-hidden transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: faceRotation }}
            >
              <TarotCardImage
                src={src}
                highResSrc={highResSrc}
                alt={interactive ? "" : alt}
                className="h-full w-full object-cover"
                loading="eager"
              />
              <span
                aria-hidden
                className="absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-panel transition-opacity duration-300"
                style={{
                  left: `${shown?.x ?? 50}%`,
                  top: `${shown?.y ?? 50}%`,
                  width: `${shown?.size ?? 40}%`,
                  boxShadow: "0 0 0 200vmax rgb(23 24 28 / 0.62)",
                  opacity: spotlight ? 1 : 0,
                }}
              />
              <div
                ref={sheenRef}
                className="pointer-events-none absolute inset-0 mix-blend-soft-light"
              />
            </div>
          </div>

          {/* Magnifier */}
          {loupeEnabled && loupePos.visible ? (
            <div
              aria-hidden
              className="pointer-events-none absolute z-30 h-44 w-44 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-4 border-panel bg-void shadow-[0_18px_40px_-10px_rgb(18_17_20/0.6)]"
              style={{
                left: `${loupePos.x}%`,
                top: `${loupePos.y}%`,
              }}
            >
              <div
                className="h-full w-full"
                style={{
                  backgroundImage: `url("${loupeImgSrc}")`,
                  backgroundRepeat: "no-repeat",
                  backgroundSize: `${LOUPE_ZOOM * 100}%`,
                  backgroundPosition: `${loupeBgX}% ${loupeBgY}%`,
                  transform: orientation === "reversed" ? "rotate(180deg)" : undefined,
                }}
              />
            </div>
          ) : null}
        </div>
      </div>

      <figcaption className="mt-4 flex justify-center gap-2">
        {onOrientationCycle ? (
          <button type="button" onClick={onOrientationCycle} className="icon-btn" aria-label="Turn the card upside down" title="Turn upside down">
            <TurnIcon />
          </button>
        ) : null}
        {onToggleLoupe ? (
          <button
            type="button"
            aria-pressed={loupeEnabled}
            onClick={onToggleLoupe}
            aria-label="Zoom in on the card"
            title="Zoom in"
            className={`icon-btn ${loupeEnabled ? "bg-bone text-panel hover:bg-bone" : ""}`}
          >
            <ZoomIcon />
          </button>
        ) : null}
      </figcaption>
    </figure>
  );
}
