import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useEcoSync } from "../context/EcoSyncContext";

interface DemoChapter {
  timeRange: string;
  durationSec: number;
  title: string;
  caption: string;
  route: string;
  siteId?: string;
}

const CHAPTERS: DemoChapter[] = [
  {
    timeRange: "00:00–00:15",
    durationSec: 15,
    title: "EcoSync Nexus v5.0 Introduction",
    caption: "Welcome to EcoSync Nexus — Intelligent IoT & AI-Driven Micro-Energy OS unifying Smart Homes, Orchid Offices, and Suryanagar Community Microgrid.",
    route: "/overview",
    siteId: "microgrid",
  },
  {
    timeRange: "00:15–00:40",
    durationSec: 25,
    title: "Command KPIs & Live 5s Telemetry",
    caption: "Real-time power balance monitoring across solar generation, load circuits, voltage/frequency stability, and sub-circuit meters.",
    route: "/monitoring",
    siteId: "microgrid",
  },
  {
    timeRange: "00:40–01:10",
    durationSec: 30,
    title: "Interactive 3D Infrastructure Twin — Orchid Offices",
    caption: "Explore 3-storey commercial Orchid Offices and Neem House in real-time 3D with color-coded particle flows, exploded views, and day/night lighting.",
    route: "/digital-twin",
    siteId: "office",
  },
  {
    timeRange: "01:10–01:35",
    durationSec: 25,
    title: "AI Energy Forecasting & Analytics",
    caption: "Chronological holdout forecasting comparing Ridge Regression, Random Forest, and GBM-Lite against same-time-last-week baselines alongside Sankey flow analytics.",
    route: "/forecast",
    siteId: "office",
  },
  {
    timeRange: "01:35–02:00",
    durationSec: 25,
    title: "Solar Surplus Automation & EV Smart Charging",
    caption: "Automatically schedule EV charging in ₹5/kWh off-peak slots and dispatch water pumps strictly from sustained rooftop solar surplus.",
    route: "/ev",
    siteId: "home",
  },
  {
    timeRange: "02:00–02:25",
    durationSec: 25,
    title: "Power Outage & Battery Backup Simulator",
    caption: "Simulate grid failures, isolate non-critical feeders by priority, and track real-time LiFePO4 battery reserve autonomy.",
    route: "/outage-simulator",
    siteId: "home",
  },
  {
    timeRange: "02:25–02:45",
    durationSec: 20,
    title: "Carbon Reduction & Financial Savings",
    caption: "Quantify Scope-2 avoided emissions, 25-year solar ROI, and download audit-ready CSV, XLSX, PNG, JSON, and PDF reports.",
    route: "/carbon",
    siteId: "microgrid",
  },
  {
    timeRange: "02:45–03:00",
    durationSec: 15,
    title: "EcoSync Nexus — Nexora Team",
    caption: "Intelligent Energy. Connected Everywhere. Developed by Nexora Team · Team Leader — Ranjeet Kumar.",
    route: "/overview",
    siteId: "microgrid",
  },
];

export const GuidedDemoOverlay: React.FC = () => {
  const { guidedDemoOpen, setGuidedDemoOpen, setActiveSite } = useEcoSync();
  const [stepIdx, setStepIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [elapsedInStep, setElapsedInStep] = useState(0);
  const navigate = useNavigate();

  const chapter = CHAPTERS[stepIdx] || CHAPTERS[0];
  const isClosing = stepIdx === CHAPTERS.length - 1;

  useEffect(() => {
    if (!guidedDemoOpen) return;
    if (chapter.siteId) {
      void setActiveSite(chapter.siteId);
    }
    navigate(chapter.route);
    setElapsedInStep(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guidedDemoOpen, stepIdx]);

  useEffect(() => {
    if (!guidedDemoOpen || paused) return;
    const t = window.setInterval(() => {
      setElapsedInStep((prev) => {
        if (prev + 1 >= chapter.durationSec) {
          if (stepIdx < CHAPTERS.length - 1) {
            setStepIdx((s) => s + 1);
          } else {
            setPaused(true);
          }
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [guidedDemoOpen, paused, stepIdx, chapter.durationSec]);

  if (!guidedDemoOpen) return null;

  const pct = Math.min(100, Math.round((elapsedInStep / chapter.durationSec) * 100));

  const toggleFs = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      // ignore
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        className="fixed bottom-4 inset-x-4 mx-auto z-50 max-w-3xl rounded-xl bg-dark-surface-container-low/95 backdrop-blur-md border border-emerald-green/50 shadow-2xl p-4 text-dark-on-surface"
        role="region"
        aria-label="Hackathon Guided Demo Controls"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-green text-on-emerald-green font-mono text-[11px] font-bold">
              {chapter.timeRange}
            </span>
            <span className="font-headline text-title-md">{chapter.title}</span>
          </div>
          <span className="font-mono text-mono-sm text-cyan-accent">
            Chapter {stepIdx + 1}/{CHAPTERS.length}
          </span>
        </div>

        <p className="text-body-sm text-dark-on-surface-variant mb-3">{chapter.caption}</p>

        {isClosing && (
          <div className="mb-3 p-3 rounded-lg bg-emerald-green/10 border border-emerald-green/40 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-headline text-title-md text-emerald-green">EcoSync Nexus · Intelligent Energy. Connected Everywhere.</p>
              <p className="text-body-sm">Developed by Nexora Team · Team Leader — Ranjeet Kumar</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setStepIdx(0);
                setPaused(false);
              }}
              className="px-3 py-1.5 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-sm"
            >
              Replay Tour
            </button>
          </div>
        )}

        <div className="w-full h-1.5 rounded-full bg-dark-surface-container-high overflow-hidden mb-3">
          <div className="h-full bg-gradient-to-r from-emerald-green to-cyan-accent transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
              disabled={stepIdx === 0}
              className="px-3 py-1.5 rounded-full bg-dark-surface-container border border-dark-outline-variant text-label-sm disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="px-4 py-1.5 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-sm"
            >
              {paused ? "Resume" : "Pause"}
            </button>
            <button
              type="button"
              onClick={() => setStepIdx((s) => Math.min(CHAPTERS.length - 1, s + 1))}
              disabled={stepIdx === CHAPTERS.length - 1}
              className="px-3 py-1.5 rounded-full bg-dark-surface-container border border-dark-outline-variant text-label-sm disabled:opacity-40"
            >
              Skip
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void toggleFs()}
              className="px-3 py-1.5 rounded-full bg-dark-surface-container border border-dark-outline-variant text-label-sm"
            >
              Fullscreen
            </button>
            <button
              type="button"
              onClick={() => {
                setGuidedDemoOpen(false);
                setStepIdx(0);
                setPaused(false);
              }}
              className="px-3 py-1.5 rounded-full bg-error/20 text-error border border-error/40 text-label-sm"
            >
              Exit Demo
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
