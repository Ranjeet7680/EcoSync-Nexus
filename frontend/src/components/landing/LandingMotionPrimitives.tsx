import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";

const KEYWORDS = [
  "With Intelligence.",
  "With Clean Energy.",
  "With Smart Automation.",
  "With Predictive AI.",
  "With Better Efficiency.",
];

export const CinematicIntroOverlay: React.FC<{
  open: boolean;
  reducedMotion: boolean;
  onFinish: () => void;
}> = ({ open, reducedMotion, onFinish }) => {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!open || reducedMotion) {
      if (open) onFinish();
      return;
    }
    const t1 = window.setTimeout(() => setPhase(1), 400);
    const t2 = window.setTimeout(() => setPhase(2), 950);
    const t3 = window.setTimeout(() => setPhase(3), 1500);
    const t4 = window.setTimeout(() => onFinish(), 2350);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [open, reducedMotion, onFinish]);

  if (!open || reducedMotion) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.45 }}
        className="fixed inset-0 z-50 bg-[#050B14] flex flex-col items-center justify-center p-6 overflow-hidden"
        aria-label="EcoSync Nexus Startup Intro"
      >
        {/* Subtle technical grid */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(to right, #10D99A22 1px, transparent 1px), linear-gradient(to bottom, #10D99A22 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <button
          type="button"
          onClick={onFinish}
          className="absolute top-5 right-6 z-20 px-4 py-1.5 rounded-full border border-slate-700 text-xs font-label text-slate-300 hover:border-emerald-green hover:text-emerald-green"
        >
          Skip Intro →
        </button>

        <div className="relative z-10 flex flex-col items-center text-center gap-4">
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: phase >= 1 ? 1 : 0.85, opacity: 1 }}
            transition={{ duration: 0.55 }}
            className="w-28 h-28 rounded-2xl bg-[#091321] border border-emerald-green/50 p-4 flex items-center justify-center shadow-[0_0_50px_rgba(16,217,154,0.25)]"
          >
            <img src="/assets/ecosync-logo.png" alt="EcoSync Nexus Logo" className="w-full h-full object-contain" />
          </motion.div>

          {phase >= 2 && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
              <h2 className="font-headline text-3xl sm:text-4xl text-[#F4F8FF]">EcoSync Nexus</h2>
              <p className="font-body text-sm text-cyan-accent mt-1">Intelligent Energy. Connected Everywhere.</p>
            </motion.div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export const RotatingKeywordText: React.FC<{ paused?: boolean; reducedMotion?: boolean }> = ({
  paused = false,
  reducedMotion = false,
}) => {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (paused || reducedMotion) return;
    const t = window.setInterval(() => setIdx((i) => (i + 1) % KEYWORDS.length), 4000);
    return () => window.clearInterval(t);
  }, [paused, reducedMotion]);

  return (
    <span className="block overflow-hidden align-bottom h-[2.35em] leading-[1.15]">
      <AnimatePresence mode="wait">
        <motion.span
          key={KEYWORDS[idx]}
          initial={reducedMotion ? false : { y: "100%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={reducedMotion ? undefined : { y: "-100%", opacity: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="inline-block bg-gradient-to-r from-[#10D99A] via-[#00D9FF] to-[#397BFF] bg-clip-text text-transparent"
        >
          {KEYWORDS[idx]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

export const MagneticButton: React.FC<{
  to: string;
  children: React.ReactNode;
  className?: string;
}> = ({ to, children, className = "" }) => {
  const ref = useRef<HTMLAnchorElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  return (
    <Link
      ref={ref}
      to={to}
      onMouseMove={(e) => {
        if (!ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width - 0.5) * 10;
        const y = ((e.clientY - rect.top) / rect.height - 0.5) * 8;
        setOffset({ x, y });
      }}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
      className={`group transition-transform duration-200 active:scale-95 ${className}`}
    >
      {children}
    </Link>
  );
};

export const AnimatedStatCounter: React.FC<{ target: number; decimals?: number; prefix?: string; suffix?: string }> = ({
  target,
  decimals = 0,
  prefix = "",
  suffix = "",
}) => {
  const [val, setVal] = useState(target);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVal(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 850);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(target * eased);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return (
    <span className="tabular-nums">
      {prefix}
      {val.toFixed(decimals)}
      {suffix}
    </span>
  );
};
