import { useCallback, useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import type { TarotOrientation } from "../lib/tarot";
import { TarotCardImage } from "./TarotCardImage";

const MAX_TILT_DEG = 16;
const DRAG_THRESHOLD_PX = 14;
const LOUPE_ZOOM = 2.4;

type CardStageProps = {
  src: string;
  highResSrc?: string;
  alt: string;
  orientation: TarotOrientation;
  metaLine: string;
  className?: string;
  loupeEnabled?: boolean;
  onToggleLoupe?: () => void;
  /** Short tap / click without drag toggles upright ↔ reversed (detail page). */
  onOrientationCycle?: () => void;
};

export function CardStage({
  src,
  highResSrc,
  alt,
  orientation,
  metaLine,
  className,
  loupeEnabled = false,
  onToggleLoupe,
  onOrientationCycle,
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

  const interactive = Boolean(onOrientationCycle);
  const loupeImgSrc = highResSrc || src;
  const loupeBgX = orientation === "reversed" ? 100 - loupePos.x : loupePos.x;
  const loupeBgY = orientation === "reversed" ? 100 - loupePos.y : loupePos.y;

  return (
    <figure
      className={[
        "card-stage-root relative flex w-full max-w-[min(520px,92vw)] flex-col items-center",
        className ?? "",
      ].join(" ")}
    >
      <div
        className="pointer-events-none absolute -inset-x-[22%] -inset-y-[24%] opacity-90"
        aria-hidden
        style={{
          background:
            "radial-gradient(ellipse 58% 52% at 50% 42%, var(--aura-primary) 0%, var(--aura-secondary) 38%, transparent 72%)",
        }}
      />

      <div className="relative w-full">
        <div
          ref={stageRef}
          role={interactive ? "button" : undefined}
          tabIndex={interactive ? 0 : undefined}
          aria-label={
            interactive
              ? loupeEnabled
                ? `${alt}. Archival loupe active — move pointer to inspect 1920s scan details.`
                : coarsePointer
                  ? `${alt}. Drag on the card to tilt. Use the Upright or Reversed controls to change orientation.`
                  : `${alt}. Move the pointer to tilt the card. Click to reverse orientation.`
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
            "relative mx-auto aspect-[2/3] w-full touch-manipulation outline-none focus-visible:ring-1 focus-visible:ring-ochre focus-visible:ring-offset-4 focus-visible:ring-offset-void",
            loupeEnabled ? "cursor-crosshair" : tiltAllowed ? "cursor-grab active:cursor-grabbing" : "",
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
              className="card-stage-rim absolute inset-0 rounded-[15px] border border-line-strong bg-[#08080a] motion-safe:transition-[transform] motion-safe:duration-500 motion-safe:[transition-timing-function:cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transform: `${faceRotation} translateZ(12px)`,
                boxShadow: `
                  0 50px 100px -20px rgba(0,0,0,0.96),
                  0 28px 56px -24px rgba(0,0,0,0.88),
                  0 0 0 1px rgba(233,228,219,0.08),
                  0 0 85px -26px rgba(191,164,113,0.28),
                  inset 0 1px 0 rgba(233,228,219,0.12),
                  inset 0 -1px 0 rgba(0,0,0,0.55)
                `,
              }}
            >
              <div className="absolute inset-[4px] overflow-hidden rounded-[10px] bg-void ring-1 ring-white/[0.06]">
                <div
                  ref={sheenRef}
                  className="pointer-events-none absolute inset-0 z-20 mix-blend-soft-light"
                  style={{
                    background:
                      "radial-gradient(circle at 50% 42%, rgba(247,238,215,0.22) 0%, transparent 48%)",
                    opacity: tiltAllowed ? 0.95 : 0.3,
                  }}
                />
                <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-br from-white/[0.08] via-transparent to-transparent" />
                <TarotCardImage
                  src={src}
                  highResSrc={highResSrc}
                  alt={interactive ? "" : alt}
                  className="relative z-[1] h-full w-full object-contain object-center contrast-[1.04]"
                  loading="eager"
                />
              </div>
            </div>
          </div>

          {/* 2.4x Archival Inspection Loupe Overlay */}
          {loupeEnabled && loupePos.visible ? (
            <div
              aria-hidden
              className="pointer-events-none absolute z-30 h-44 w-44 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-2 border-ochre/85 bg-void shadow-[0_24px_60px_rgba(0,0,0,0.95),inset_0_0_24px_rgba(0,0,0,0.55)]"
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
              <div className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/15" />
            </div>
          ) : null}
        </div>
      </div>

      {/* Stage toolbar + caption */}
      <figcaption className="mt-6 flex flex-col items-center gap-3 px-2 text-center">
        <span className="block font-mono text-[10px] leading-relaxed tracking-wide text-faint">
          {metaLine}
        </span>

        {onToggleLoupe ? (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              aria-pressed={loupeEnabled}
              onClick={onToggleLoupe}
              className={[
                "border px-3 py-1 font-mono text-[10px] uppercase tracking-wider transition",
                loupeEnabled
                  ? "border-ochre bg-inset text-ochre"
                  : "border-line bg-panel/80 text-muted hover:border-line-strong hover:text-bone",
              ].join(" ")}
            >
              {loupeEnabled ? "◉ Loupe 2.4× Active (Z)" : "◎ Archival Loupe (Z)"}
            </button>
          </div>
        ) : null}

        {interactive && !reduced && !coarsePointer ? (
          <span className="block font-mono text-[9px] uppercase tracking-label text-faint/80">
            {loupeEnabled
              ? "Hover scan to inspect 1920s ink detail · Z to exit"
              : "Move to tilt · click or R to reverse · ←/→ browse"}
          </span>
        ) : null}
        {interactive && !reduced && coarsePointer ? (
          <span className="block font-mono text-[9px] uppercase tracking-label text-faint/80">
            Drag to tilt · use Upright / Reversed for orientation
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}
