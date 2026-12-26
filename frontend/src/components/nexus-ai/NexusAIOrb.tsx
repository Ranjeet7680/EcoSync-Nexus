import React, { useEffect, useRef, useState } from "react";

export type OrbState =
  | "IDLE"
  | "LISTENING"
  | "PROCESSING"
  | "GENERATING"
  | "SPEAKING"
  | "PAUSED"
  | "ERROR"
  | "SUCCESS";

interface NexusAIOrbProps {
  state: OrbState;
  amplitude?: number;
  size?: number;
  reducedMotion?: boolean;
  className?: string;
}

const STATE_PALETTE: Record<OrbState, { primary: string; secondary: string; ring: string }> = {
  IDLE: { primary: "#10D99A", secondary: "#00D9FF", ring: "#10D99A" },
  LISTENING: { primary: "#00D9FF", secondary: "#397BFF", ring: "#00D9FF" },
  PROCESSING: { primary: "#10D99A", secondary: "#397BFF", ring: "#10D99A" },
  GENERATING: { primary: "#00D9FF", secondary: "#9466FF", ring: "#9466FF" },
  SPEAKING: { primary: "#10D99A", secondary: "#9466FF", ring: "#00D9FF" },
  PAUSED: { primary: "#94A8C0", secondary: "#397BFF", ring: "#94A8C0" },
  ERROR: { primary: "#FF5263", secondary: "#FFB547", ring: "#FF5263" },
  SUCCESS: { primary: "#10D99A", secondary: "#6FFBBE", ring: "#10D99A" },
};

export const NexusAIOrb: React.FC<NexusAIOrbProps> = ({
  state,
  amplitude = 0,
  size = 180,
  reducedMotion = false,
  className = "",
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [canvasFailed, setCanvasFailed] = useState(false);

  const particlesRef = useRef(
    Array.from({ length: 34 }, (_, i) => ({
      angle: (i / 34) * Math.PI * 2,
      radius: 0.42 + (i % 5) * 0.08,
      speed: 0.45 + (i % 7) * 0.14,
      size: 1.6 + (i % 3) * 0.9,
    })),
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setCanvasFailed(true);
      return;
    }

    let raf = 0;
    let t = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    const renderFrame = () => {
      const palette = STATE_PALETTE[state];
      const cx = (size * dpr) / 2;
      const cy = (size * dpr) / 2;
      const baseR = size * dpr * 0.25;
      const ampBoost = state === "LISTENING" || state === "SPEAKING" ? Math.min(1, amplitude) * baseR * 0.24 : 0;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Soft ambient radial glow
      const breath = reducedMotion || state === "PAUSED" ? 0 : Math.sin(t * 2.1) * baseR * 0.04;
      const coreR = baseR + breath + ampBoost * 0.55;
      const aura = ctx.createRadialGradient(cx, cy, coreR * 0.2, cx, cy, coreR * 2.1);
      aura.addColorStop(0, `${palette.primary}88`);
      aura.addColorStop(0.5, `${palette.secondary}26`);
      aura.addColorStop(1, "rgba(5,11,20,0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Rotating energy rings
      const ringCount = state === "GENERATING" ? 3 : 2;
      for (let r = 0; r < ringCount; r++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * (r % 2 === 0 ? 0.8 : -0.65) + r * 0.8);
        ctx.strokeStyle = r === 0 ? `${palette.ring}CC` : `${palette.secondary}88`;
        ctx.lineWidth = (state === "LISTENING" ? 2.4 : 1.6) * dpr;
        ctx.beginPath();
        ctx.ellipse(0, 0, coreR * (1.28 + r * 0.22) + ampBoost, coreR * (0.98 + r * 0.16), r * 0.5, 0, Math.PI * 1.65);
        ctx.stroke();
        ctx.restore();
      }

      // Dynamic fluid-like inner sphere
      const coreGrad = ctx.createLinearGradient(cx - coreR, cy - coreR, cx + coreR, cy + coreR);
      coreGrad.addColorStop(0, palette.primary);
      coreGrad.addColorStop(1, palette.secondary);
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.05; a += 0.22) {
        const wave =
          reducedMotion || state === "PAUSED"
            ? 0
            : Math.sin(a * 4 + t * (state === "GENERATING" ? 5 : 2.6)) * (baseR * 0.045 + ampBoost * 0.18);
        const rr = coreR + wave;
        const px = cx + Math.cos(a) * rr;
        const py = cy + Math.sin(a) * rr;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      // Speaking / Listening Waveform inside orb
      if ((state === "SPEAKING" || state === "LISTENING") && !reducedMotion) {
        ctx.strokeStyle = "#F5F8FF";
        ctx.lineWidth = 1.6 * dpr;
        ctx.beginPath();
        for (let i = -14; i <= 14; i++) {
          const x = cx + (i / 14) * coreR * 0.72;
          const y = cy + Math.sin(i * 0.7 + t * 10) * (3 + ampBoost * 0.45) * dpr;
          if (i === -14) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Orbiting particles & trails (inward pull when PROCESSING)
      particlesRef.current.forEach((p, idx) => {
        const dir = state === "PROCESSING" ? -1 : 1;
        const ang = p.angle + t * p.speed * (state === "GENERATING" ? 1.8 : 0.9) * dir;
        const pull = state === "PROCESSING" ? ((t * 0.45 + idx * 0.09) % 1) : 0;
        const dist = coreR * (1.55 - pull * 0.75 + (idx % 3) * 0.14);
        const px = cx + Math.cos(ang) * dist;
        const py = cy + Math.sin(ang) * dist;
        ctx.fillStyle = idx % 2 === 0 ? palette.primary : palette.secondary;
        ctx.beginPath();
        ctx.arc(px, py, p.size * dpr, 0, Math.PI * 2);
        ctx.fill();
      });

      if (!reducedMotion && state !== "PAUSED") {
        t += 0.025;
        raf = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [state, amplitude, size, reducedMotion]);

  if (canvasFailed) {
    const pal = STATE_PALETTE[state];
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 180 180"
        className={className}
        role="img"
        aria-label={`Nexus AI Orb (${state})`}
      >
        <circle cx="90" cy="90" r="68" fill="none" stroke={pal.ring} strokeWidth="2" strokeDasharray="8 6" />
        <circle cx="90" cy="90" r="44" fill={pal.primary} fillOpacity="0.82" />
      </svg>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`block ${className}`}
      aria-label={`Nexus AI Energy Orb (${state})`}
    />
  );
};
