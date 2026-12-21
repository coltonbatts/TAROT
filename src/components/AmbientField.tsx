import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

type Mote = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
};

/**
 * Whisper-subtle celestial starfield & astronomical dial backdrop.
 * GPU-friendly, DPR-aware, pauses when tab is hidden, and yields cleanly to reduced-motion.
 */
export function AmbientField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reduced) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let pointerX = width * 0.5;
    let pointerY = height * 0.3;
    let smoothX = pointerX;
    let smoothY = pointerY;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const moteCount = Math.min(48, Math.max(22, Math.floor((width * height) / 38000)));
    const motes: Mote[] = Array.from({ length: moteCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -0.04 - Math.random() * 0.12,
      r: 0.6 + Math.random() * 1.15,
      alpha: 0.12 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2,
    }));

    const onPointerMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let t = 0;
    const render = () => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(render);
        return;
      }

      t += 0.008;
      smoothX += (pointerX - smoothX) * 0.035;
      smoothY += (pointerY - smoothY) * 0.035;

      ctx.clearRect(0, 0, width, height);

      // Subtle astronomical compass ring centered in the upper horizon
      const cx = width * 0.5 + (smoothX - width * 0.5) * 0.025;
      const cy = Math.min(height * 0.28, 280) + (smoothY - height * 0.3) * 0.025;
      const baseRadius = Math.min(width, height) * 0.38;

      ctx.save();
      ctx.strokeStyle = "rgba(191, 164, 113, 0.045)";
      ctx.lineWidth = 0.75;

      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.setLineDash([2, 8]);
      ctx.arc(cx, cy, baseRadius * 0.72, t * 0.18, t * 0.18 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 12 zodiacal hairline ticks around outer circle
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2 + t * 0.04;
        const x1 = cx + Math.cos(angle) * (baseRadius - 5);
        const y1 = cy + Math.sin(angle) * (baseRadius - 5);
        const x2 = cx + Math.cos(angle) * (baseRadius + 5);
        const y2 = cy + Math.sin(angle) * (baseRadius + 5);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();

      // Gilded floating dust motes
      for (const m of motes) {
        m.x += m.vx;
        m.y += m.vy;
        if (m.y < -10) {
          m.y = height + 10;
          m.x = Math.random() * width;
        }
        if (m.x < -10) m.x = width + 10;
        if (m.x > width + 10) m.x = -10;

        const twinkle = 0.65 + 0.35 * Math.sin(t * 2.2 + m.phase);
        const dist = Math.hypot(m.x - smoothX, m.y - smoothY);
        const proximityBoost = dist < 180 ? (1 - dist / 180) * 0.25 : 0;

        ctx.fillStyle = `rgba(229, 214, 182, ${(m.alpha * twinkle + proximityBoost).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [reduced]);

  if (reduced) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-15 opacity-80"
    />
  );
}
