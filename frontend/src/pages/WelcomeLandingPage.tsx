import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type * as echarts from "echarts";
import { EChartBox } from "../components/EChartBox";
import { useEcoSync } from "../context/EcoSyncContext";

gsap.registerPlugin(ScrollTrigger);

const AnimatedStat: React.FC<{ target: number; decimals?: number; suffix?: string }> = ({
  target,
  decimals = 0,
  suffix = "",
}) => {
  const [val, setVal] = useState(target);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setVal(target);
      return;
    }
    let frame = 0;
    const duration = 900;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(target * eased);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return (
    <>
      {val.toFixed(decimals)}
      {suffix}
    </>
  );
};

export const WelcomeLandingPage: React.FC = () => {
  const { theme, toggleTheme, setActiveSite } = useEcoSync();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewEnv, setPreviewEnv] = useState<"home" | "office" | "microgrid">("microgrid");
  const [billInput, setBillInput] = useState(220);
  const [tariffInput, setTariffInput] = useState(0.24);
  const [kwhInput, setKwhInput] = useState(920);
  const [solarRate, setSolarRate] = useState(0.32);

  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);
  const heroVisualRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches || !rootRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(".gsap-reveal", {
        y: 16,
        duration: 0.5,
        stagger: 0.06,
        ease: "power2.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: "#features",
          start: "top 95%",
          once: true,
        },
      });
      if (heroVisualRef.current) {
        gsap.to(heroVisualRef.current, {
          y: -14,
          ease: "none",
          scrollTrigger: {
            trigger: "#home",
            start: "top top",
            end: "bottom top",
            scrub: 0.8,
          },
        });
      }
    }, rootRef);
    return () => ctx.revert();
  }, []);

  const envPreviewData = {
    home: {
      demand: "4.32 kW",
      solar: "6.42 kW",
      battery: "78%",
      bill: "₹1,042/mo",
      ai: "Shift EV charging to 22:00–01:00 off-peak to save ₹48 per session.",
      seriesSolar: [0, 0, 0.4, 3.2, 6.42, 4.1, 0.6, 0],
      seriesLoad: [1.1, 0.8, 1.4, 2.8, 4.32, 3.9, 4.6, 2.1],
      fleet: [
        { name: "Solar inverter", kw: "6.42 kW", cls: "text-emerald-green" },
        { name: "Living room AC", kw: "1.40 kW", cls: "text-cyan-accent" },
        { name: "Induction hob", kw: "1.50 kW", cls: "text-light-on-surface dark:text-dark-on-surface" },
      ],
    },
    office: {
      demand: "48.60 kW",
      solar: "32.40 kW",
      battery: "64%",
      bill: "₹67,238/mo",
      ai: "Stagger central HVAC startup by 15 min to shave peak demand charges.",
      seriesSolar: [0, 0, 4.2, 18.5, 32.4, 22.0, 3.1, 0],
      seriesLoad: [12, 11, 24, 42, 48.6, 46, 31, 16],
      fleet: [
        { name: "Solar inverter", kw: "32.40 kW", cls: "text-emerald-green" },
        { name: "Central HVAC", kw: "14.00 kW", cls: "text-cyan-accent" },
        { name: "Office lights", kw: "4.80 kW", cls: "text-light-on-surface dark:text-dark-on-surface" },
      ],
    },
    microgrid: {
      demand: "86.40 kW",
      solar: "112.80 kW",
      battery: "72%",
      bill: "₹2,56,638/mo",
      ai: "Export 16.4 kW surplus while charging community BESS at 10 kW.",
      seriesSolar: [0, 0, 14, 68, 112.8, 79, 12, 0],
      seriesLoad: [34, 29, 48, 74, 86.4, 92, 98, 52],
      fleet: [
        { name: "Solar inverter", kw: "112.80 kW", cls: "text-emerald-green" },
        { name: "Battery storage", kw: "10.00 kW", cls: "text-cyan-accent" },
        { name: "EV charging bay", kw: "4.00 kW", cls: "text-light-on-surface dark:text-dark-on-surface" },
      ],
    },
  }[previewEnv];

  const previewChartOption: echarts.EChartsOption = useMemo(() => {
    const isDark = theme === "dark";
    const textColor = isDark ? "#94A3B8" : "#475569";
    return {
      grid: { top: 14, right: 12, bottom: 24, left: 42 },
      tooltip: { trigger: "axis" },
      xAxis: {
        type: "category",
        data: ["00:00", "03:00", "06:00", "09:00", "12:00", "15:00", "18:00", "21:00"],
        axisLabel: { color: textColor, fontSize: 11 },
      },
      yAxis: {
        type: "value",
        axisLabel: { color: textColor, fontSize: 11, formatter: "{value}kW" },
        splitLine: { lineStyle: { color: isDark ? "#1E293B" : "#CBD5E1", type: "dashed" } },
      },
      series: [
        {
          name: "Solar",
          type: "line",
          smooth: true,
          showSymbol: false,
          data: envPreviewData.seriesSolar,
          lineStyle: { color: "#10B981", width: 3 },
          areaStyle: { color: "rgba(16,185,129,0.12)" },
        },
        {
          name: "Demand",
          type: "line",
          smooth: true,
          showSymbol: false,
          data: envPreviewData.seriesLoad,
          lineStyle: { color: "#06D6F5", width: 2.5, type: "dashed" },
        },
      ],
    };
  }, [envPreviewData, theme]);

  const moSavings = Math.round(billInput * solarRate);
  const yrSavings = moSavings * 12;
  const afterBill = Math.max(0, Math.round(billInput - moSavings));
  const afterPct = Math.max(10, Math.round((afterBill / Math.max(1, billInput)) * 100));

  const openDemoSite = async (siteId: "home" | "office" | "microgrid") => {
    await setActiveSite(siteId);
    navigate("/overview");
  };

  return (
    <div ref={rootRef} className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body">
      {/* SECTION 01: PREMIUM NAVIGATION BAR */}
      <header className="sticky top-0 z-40 w-full border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/85 dark:bg-dark-surface-container-low/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-gutter-sm flex items-center justify-between gap-gutter-md">
          <a href="#home" className="flex items-center gap-gutter-sm rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary">
            <div className="rounded-md bg-light-surface-container-low px-2 py-1 border border-light-outline-variant dark:border-dark-outline-variant shrink-0">
              <img src="/assets/ecosync-logo.png" alt="EcoSync Nexus Logo" className="h-8 w-auto object-contain" />
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-title-md leading-tight">EcoSync Nexus</span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Nexora Team</span>
            </div>
          </a>

          <nav aria-label="Primary landing navigation" className="hidden lg:flex items-center gap-gutter-lg">
            <a href="#home" className="font-label text-label-md text-light-primary dark:text-dark-primary">Home</a>
            <a href="#features" className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface">Features</a>
            <a href="#how-it-works" className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface">How It Works</a>
            <a href="#solutions" className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface">Solutions</a>
            <a href="#calculator" className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface">Savings</a>
            <a href="#faq" className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface">FAQ</a>
          </nav>

          <div className="flex items-center gap-gutter-sm">
            <Link to="/login" className="hidden sm:inline-flex items-center justify-center px-gutter-md py-2 rounded-full font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container">
              Sign In
            </Link>
            <Link
              to="/register"
              className="hidden sm:inline-flex items-center justify-center px-gutter-md py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 active:scale-95 transition-all"
            >
              Get Started
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                {theme === "dark" ? "light_mode" : "dark_mode"}
              </span>
            </button>
            <button
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                {mobileMenuOpen ? "close" : "menu"}
              </span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
            {[
              ["#home", "Home"],
              ["#features", "Features"],
              ["#how-it-works", "How It Works"],
              ["#solutions", "Solutions"],
              ["#calculator", "Savings"],
              ["#faq", "FAQ"],
            ].map(([href, label]) => (
              <a key={href} href={href} onClick={() => setMobileMenuOpen(false)} className="py-2 font-label text-label-lg">
                {label}
              </a>
            ))}
            <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              <Link to="/login" className="inline-flex items-center justify-center py-2.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md">
                Sign In
              </Link>
              <Link to="/register" className="inline-flex items-center justify-center py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md">
                Get Started
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="w-full overflow-x-hidden">
        {/* SECTION 02: ANIMATED HERO SECTION */}
        <section id="home" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-8 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-5 flex flex-col gap-gutter-md"
            >
              <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-md py-1.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container">
                <span className="w-2 h-2 rounded-full bg-emerald-green" aria-hidden="true" />
                <span className="font-label text-label-sm">Smart Energy Platform · Energy OS v4.2</span>
              </div>

              <h1 className="font-headline text-display-lg lg:text-[58px] lg:leading-[64px] text-balance">
                Power Your World
                <br />
                <span className="bg-gradient-to-r from-emerald-green to-cyan-accent bg-clip-text text-transparent">
                  With Intelligence.
                </span>
              </h1>

              <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose text-pretty">
                Monitor real-time electricity consumption, orchestrate IoT devices, forecast utility bills, and balance solar, battery storage, and community microgrids with Nexus AI.
              </p>

              <div className="flex flex-wrap items-center gap-gutter-md">
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3.5 min-h-[48px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 active:scale-95 transition-all"
                >
                  <span>Get Started</span>
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">arrow_forward</span>
                </Link>
                <Link
                  to="/overview"
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 min-h-[48px] rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors"
                >
                  <span className="material-symbols-outlined text-body-lg text-light-tertiary dark:text-dark-tertiary" aria-hidden="true">play_circle</span>
                  <span>Explore Demo</span>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="inline-flex items-center gap-1.5 font-body text-body-sm">
                  <span className="material-symbols-outlined text-body-lg text-emerald-green" aria-hidden="true">verified</span>
                  No credit card required
                </span>
                <span className="inline-flex items-center gap-1.5 font-body text-body-sm">
                  <span className="material-symbols-outlined text-body-lg text-cyan-accent" aria-hidden="true">bolt</span>
                  Instant live demo access
                </span>
              </div>
            </motion.div>

            {/* Enlarged Hero Illustration with Animated Energy Flow & Floating Indicators */}
            <div ref={heroVisualRef} className="lg:col-span-7 relative flex items-center justify-center">
              <div className="relative w-full">
                <img
                  src="/assets/microgrid-twin.png"
                  alt="Cinematic 3D smart energy community with solar buildings, EVs, and battery storage"
                  className="w-full h-80 sm:h-[420px] lg:h-[540px] object-cover hero-radial-mask"
                />
                <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 700 500" fill="none" aria-hidden="true">
                  <path d="M80 150 Q260 60 360 230 T620 170" stroke="#10B981" strokeWidth="2.5" className="animate-energy-flow" />
                  <path d="M110 350 Q290 260 420 340 T600 280" stroke="#06D6F5" strokeWidth="2.5" className="animate-energy-flow" />
                  <circle cx="360" cy="230" r="6" fill="#10B981" />
                  <circle cx="420" cy="340" r="5" fill="#06D6F5" />
                </svg>

                <div className="absolute top-4 left-4 px-gutter-md py-2 rounded-full bg-dark-surface/85 backdrop-blur-md border border-dark-outline-variant flex items-center gap-2 animate-float-slow">
                  <span className="w-2 h-2 rounded-full bg-emerald-green" aria-hidden="true" />
                  <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">Solar +6.42 kW</span>
                </div>

                <div className="absolute bottom-6 right-4 px-gutter-md py-2 rounded-full bg-dark-surface/85 backdrop-blur-md border border-dark-outline-variant flex items-center gap-2 animate-float-slow">
                  <span className="w-2 h-2 rounded-full bg-cyan-accent" aria-hidden="true" />
                  <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">Microgrid Sync · 84% Independent</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 03: ENERGY STATISTICS */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl pb-10">
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            {[
              { val: 6.42, dec: 2, suf: " kW", label: "Solar Generation (Demo)", icon: "solar_power", box: "bg-light-primary-container dark:bg-dark-primary-container", ic: "text-light-primary dark:text-dark-primary" },
              { val: 78, dec: 0, suf: "%", label: "Battery Storage (Demo)", icon: "battery_charging_full", box: "bg-light-secondary-container dark:bg-dark-secondary-container", ic: "text-light-secondary dark:text-dark-secondary" },
              { val: 2.1, dec: 2, suf: " kW", label: "Grid Export (Demo)", icon: "electric_bolt", box: "bg-light-tertiary-container dark:bg-dark-tertiary-container", ic: "text-light-tertiary dark:text-dark-tertiary" },
              { val: 16, dec: 0, suf: "", label: "Connected Devices", icon: "devices", box: "bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant", ic: "text-light-primary dark:text-dark-primary" },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-gutter-md">
                <div className={`w-12 h-12 rounded-md ${s.box} flex items-center justify-center shrink-0`}>
                  <span className={`material-symbols-outlined text-headline-md ${s.ic}`} aria-hidden="true">{s.icon}</span>
                </div>
                <div>
                  <p className="font-mono text-headline-md tabular-nums">
                    <AnimatedStat target={s.val} decimals={s.dec} suffix={s.suf} />
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 04: PLATFORM FEATURES */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-12 flex flex-col gap-gutter-xl">
          <div className="flex flex-col items-center text-center gap-gutter-sm max-w-2xl mx-auto">
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">PLATFORM CAPABILITIES</span>
            <h2 className="font-headline text-headline-lg text-balance">Everything You Need to Manage Energy</h2>
            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Enterprise telemetry, predictive AI, and spatial 3D visibility unified in one responsive operating system.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
            {[
              { icon: "sensors", title: "Real-Time Energy Monitoring", desc: "Track live wattage, voltage, frequency, power factor, and bidirectional grid flows at 15-minute and live intervals.", box: "bg-light-primary-container dark:bg-dark-primary-container text-light-primary dark:text-dark-primary" },
              { icon: "auto_awesome", title: "AI-Powered Optimization", desc: "Receive actionable tariff-shifting schedules, anomaly alerts, and automated peak-shaving recommendations.", box: "bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-tertiary dark:text-dark-tertiary" },
              { icon: "view_in_ar", title: "Interactive 3D Digital Twin", desc: "Inspect rooftop solar, EV chargers, transformers, and live power paths across an isometric 3D campus.", box: "bg-light-secondary-container dark:bg-dark-secondary-container text-light-secondary dark:text-dark-secondary" },
              { icon: "bolt", title: "Smart Device Automation", desc: "Build IF/AND/THEN automation rules triggered by solar surplus, time-of-use tariffs, or occupancy.", box: "bg-light-primary-container dark:bg-dark-primary-container text-light-primary dark:text-dark-primary" },
              { icon: "solar_power", title: "Solar & Battery Management", desc: "Maximize self-consumption, monitor inverter health, and preserve backup reserve for grid outages.", box: "bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-tertiary dark:text-dark-tertiary" },
              { icon: "eco", title: "Carbon Footprint Tracking", desc: "Quantify avoided CO2e emissions, track renewable mix, and export audit-ready ESG sustainability reports.", box: "bg-light-primary-container dark:bg-dark-primary-container text-light-primary dark:text-dark-primary" },
            ].map((f) => (
              <motion.article
                key={f.title}
                whileHover={{ y: -3 }}
                className="gsap-reveal rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md hover:border-dark-primary transition-colors"
              >
                <div className={`w-12 h-12 rounded-md ${f.box} flex items-center justify-center`}>
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">{f.icon}</span>
                </div>
                <h3 className="font-headline text-headline-sm">{f.title}</h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">{f.desc}</p>
              </motion.article>
            ))}
          </div>
        </section>

        {/* SECTION 05: INTERACTIVE DASHBOARD PREVIEW */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-12 flex flex-col gap-gutter-lg">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-tertiary dark:text-dark-tertiary">LIVE WORKSPACE PREVIEW</span>
              <h2 className="font-headline text-headline-lg">One Command Center, Three Environments</h2>
            </div>
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant" role="tablist" aria-label="Environment preview">
              {(
                [
                  { id: "home", label: "Smart Home" },
                  { id: "office", label: "Commercial Building" },
                  { id: "microgrid", label: "Community Microgrid" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={previewEnv === tab.id}
                  onClick={() => setPreviewEnv(tab.id)}
                  className={`px-gutter-md py-2 rounded-full font-label text-label-sm transition-colors ${
                    previewEnv === tab.id
                      ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <div className="lg:col-span-8 flex flex-col gap-gutter-md">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
                <div className="rounded-md bg-light-surface-container dark:bg-dark-surface-container p-gutter-md">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Demand</span>
                  <p className="font-mono text-title-lg tabular-nums">{envPreviewData.demand}</p>
                </div>
                <div className="rounded-md bg-light-surface-container dark:bg-dark-surface-container p-gutter-md">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Solar Output</span>
                  <p className="font-mono text-title-lg text-emerald-green tabular-nums">{envPreviewData.solar}</p>
                </div>
                <div className="rounded-md bg-light-surface-container dark:bg-dark-surface-container p-gutter-md">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Battery SoC</span>
                  <p className="font-mono text-title-lg text-electric-blue tabular-nums">{envPreviewData.battery}</p>
                </div>
                <div className="rounded-md bg-light-surface-container dark:bg-dark-surface-container p-gutter-md">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Bill Forecast</span>
                  <p className="font-mono text-title-lg text-cyan-accent tabular-nums">{envPreviewData.bill}</p>
                </div>
              </div>

              <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container p-gutter-md border border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-title text-title-md">24-Hour Generation vs Consumption</span>
                  <span className="font-label text-label-sm text-emerald-green">Demo Telemetry</span>
                </div>
                <EChartBox option={previewChartOption} className="w-full h-40" ariaLabel="Landing preview energy curve" />
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col gap-gutter-md justify-between">
              <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container p-gutter-md border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-cyan-accent" aria-hidden="true">auto_awesome</span>
                  <span className="font-title text-title-md">Nexus AI Recommendation</span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{envPreviewData.ai}</p>
              </div>

              <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container p-gutter-md border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
                <span className="font-title text-title-md">Active IoT Fleet (16)</span>
                {envPreviewData.fleet.map((d) => (
                  <div key={d.name} className="flex items-center justify-between text-body-sm">
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{d.name}</span>
                    <span className={`font-mono tabular-nums ${d.cls}`}>{d.kw}</span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => openDemoSite(previewEnv)}
                className="w-full py-2.5 min-h-[44px] rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md hover:opacity-90"
              >
                Open Live {previewEnv === "home" ? "Smart Home" : previewEnv === "office" ? "Commercial" : "Microgrid"} Workspace →
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 06: HOW IT WORKS */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-12 flex flex-col gap-gutter-xl">
          <div className="flex flex-col items-center text-center gap-gutter-sm max-w-2xl mx-auto">
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">HOW IT WORKS</span>
            <h2 className="font-headline text-headline-lg">From Raw Meters to Autonomous Savings</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            {[
              { n: "01", title: "Connect Your Devices", desc: "Pair smart meters, solar inverters, EV chargers, and HVAC via MQTT, Wi-Fi, or QR.", cls: "text-emerald-green" },
              { n: "02", title: "Monitor Energy Consumption", desc: "Visualize live power flows, phase loads, and 3D digital twin telemetry in real time.", cls: "text-cyan-accent" },
              { n: "03", title: "Receive AI Recommendations", desc: "Nexus AI detects anomalies and forecasts tariffs to surface high-impact savings.", cls: "text-electric-blue" },
              { n: "04", title: "Optimize and Save Energy", desc: "Approve automated schedules to cut peak utility bills and lower carbon emissions.", cls: "text-emerald-green" },
            ].map((step) => (
              <article key={step.n} className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <span className={`font-mono text-title-lg tabular-nums ${step.cls}`}>{step.n}</span>
                <h3 className="font-headline text-headline-sm">{step.title}</h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">{step.desc}</p>
              </article>
            ))}
          </div>
        </section>

        {/* SECTION 07: NEXUS AI ASSISTANT */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-12">
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-6 flex flex-col items-center gap-gutter-lg">
              <div className="w-28 h-28 rounded-full bg-gradient-to-tr from-emerald-green to-cyan-accent flex items-center justify-center shadow-lg animate-orb-pulse">
                <span className="material-symbols-outlined text-display-lg text-on-emerald-green" aria-hidden="true">auto_awesome</span>
              </div>
              <div className="w-full rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                <div className="self-end rounded-md bg-light-primary-container dark:bg-dark-primary-container px-gutter-md py-2">
                  <p className="font-body text-body-sm text-light-on-primary-container dark:text-dark-on-primary-container">“When should I charge my EV today?”</p>
                </div>
                <div className="self-start rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low px-gutter-md py-2 border border-light-outline-variant dark:border-dark-outline-variant">
                  <p className="font-body text-body-sm">Charge 22:00–01:00 off-peak (₹5/kWh) to save ₹48 vs peak tariff (₹9/kWh).</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-gutter-md">
              <span className="font-label text-label-sm text-cyan-accent">NEXUS AI COPILOT</span>
              <h2 className="font-headline text-headline-lg">Meet Nexus AI</h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Ask natural questions about your electricity bill, appliance consumption, or solar forecast—with user approval before any device schedule changes.
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm font-body text-body-md">
                {["Smart recommendations", "Predictive analytics", "Automated scheduling", "English & Hindi support"].map((pt) => (
                  <li key={pt} className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-green text-body-lg" aria-hidden="true">check_circle</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-gutter-xs">
                <Link
                  to="/nexus-ai"
                  className="inline-flex items-center gap-gutter-sm px-gutter-xl py-3 min-h-[48px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90"
                >
                  <span>Try Nexus AI</span>
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">arrow_forward</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 08: INTERACTIVE ENERGY SAVINGS CALCULATOR */}
        <section id="calculator" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-12 flex flex-col gap-gutter-lg">
          <div className="flex flex-col items-center text-center gap-gutter-sm max-w-2xl mx-auto">
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">INTERACTIVE ESTIMATOR</span>
            <h2 className="font-headline text-headline-lg">Calculate Your Potential Savings</h2>
          </div>

          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
            <div className="lg:col-span-6 flex flex-col gap-gutter-md">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-1">
                  <label htmlFor="calc-bill" className="font-label text-label-md">Monthly Bill ($)</label>
                  <input
                    id="calc-bill"
                    type="number"
                    value={billInput}
                    min={20}
                    max={5000}
                    onChange={(e) => setBillInput(Math.max(20, Number(e.target.value) || 20))}
                    className="rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 text-body-md font-mono"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="calc-tariff" className="font-label text-label-md">Electricity Tariff ($/kWh)</label>
                  <input
                    id="calc-tariff"
                    type="number"
                    value={tariffInput}
                    step={0.01}
                    min={0.05}
                    max={1.5}
                    onChange={(e) => setTariffInput(Math.max(0.05, Number(e.target.value) || 0.24))}
                    className="rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 text-body-md font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex justify-between">
                  <label htmlFor="calc-kwh" className="font-label text-label-md">Monthly Consumption</label>
                  <span className="font-mono text-mono-md text-emerald-green tabular-nums">{kwhInput} kWh</span>
                </div>
                <input
                  id="calc-kwh"
                  type="range"
                  min={200}
                  max={3000}
                  value={kwhInput}
                  onChange={(e) => setKwhInput(Number(e.target.value))}
                  className="w-full accent-emerald-green"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="calc-solar" className="font-label text-label-md">Solar Capacity</label>
                <select
                  id="calc-solar"
                  value={solarRate}
                  onChange={(e) => setSolarRate(Number(e.target.value))}
                  className="rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2.5 text-body-md"
                >
                  <option value={0.18}>No Solar (AI Tariff Shift Only — 18%)</option>
                  <option value={0.32}>5 kW Rooftop Solar + AI (32%)</option>
                  <option value={0.46}>10 kW Solar + BESS Storage (46%)</option>
                </select>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Illustrative estimate assuming peak-tariff load shifting and self-consumption optimization.
              </p>
            </div>

            <div className="lg:col-span-6 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
              <div className="grid grid-cols-2 gap-gutter-md">
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Estimated Monthly Savings</span>
                  <p className="font-mono text-headline-lg text-emerald-green tabular-nums">${moSavings}</p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Estimated Annual Savings</span>
                  <p className="font-mono text-headline-lg text-cyan-accent tabular-nums">${yrSavings.toLocaleString()}</p>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                <div className="flex justify-between text-body-sm">
                  <span>Current Bill</span>
                  <span className="font-mono tabular-nums">${Math.round(billInput)}/mo</span>
                </div>
                <div className="w-full h-3 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                  <div className="h-full bg-electric-blue" style={{ width: "100%" }} />
                </div>
                <div className="flex justify-between text-body-sm">
                  <span>With EcoSync Nexus</span>
                  <span className="font-mono text-emerald-green tabular-nums">${afterBill}/mo</span>
                </div>
                <div className="w-full h-3 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                  <div className="h-full bg-emerald-green transition-all" style={{ width: `${afterPct}%` }} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 09: SOLUTIONS */}
        <section id="solutions" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-12 flex flex-col gap-gutter-lg">
          <div className="flex flex-col items-center text-center gap-gutter-sm max-w-2xl mx-auto">
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">TAILORED ARCHITECTURES</span>
            <h2 className="font-headline text-headline-lg">Built for Every Energy Scale</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-stretch">
            {[
              { id: "home" as const, img: "/assets/smart-home-twin.png", title: "Smart Homes", desc: "Automate rooftop solar, home batteries, EV charging, and smart appliances for lower monthly bills." },
              { id: "office" as const, img: "/assets/commercial-bess.png", title: "Commercial Buildings", desc: "Balance 3-phase HVAC and server loads, prevent demand spikes, and export ESG compliance reports." },
              { id: "microgrid" as const, img: "/assets/microgrid-twin.png", title: "Community Microgrids", desc: "Coordinate neighborhood solar sharing, grid synchronization, and simulated peer-to-peer energy trading." },
            ].map((sol) => (
              <article
                key={sol.id}
                onClick={() => openDemoSite(sol.id)}
                className="cursor-pointer rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex flex-col hover:border-emerald-green/60 transition-colors"
              >
                <img src={sol.img} alt={sol.title} className="w-full h-48 object-cover" />
                <div className="p-gutter-xl flex flex-col gap-gutter-sm">
                  <h3 className="font-headline text-headline-sm">{sol.title}</h3>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">{sol.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* SECTION 10: FAQ */}
        <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-12 flex flex-col gap-gutter-lg">
          <div className="flex flex-col items-center text-center gap-gutter-sm">
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">FAQ</span>
            <h2 className="font-headline text-headline-lg">Frequently Asked Questions</h2>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {[
              { q: "What is EcoSync Nexus?", a: "EcoSync Nexus is an AI-driven IoT micro-energy optimization platform developed by Nexora Team to monitor consumption, forecast utility bills, and coordinate renewable energy.", open: true },
              { q: "How does Nexus AI work?", a: "Nexus AI analyzes time-of-use tariffs, weather forecasts, and device telemetry to propose schedules in English or Hindi—always requiring your approval before acting." },
              { q: "Can I explore without an account?", a: "Yes. Click Explore Demo anywhere on the site to inspect the Community Microgrid, Smart Home, and Commercial dashboards with demonstration data." },
              { q: "Which smart devices are supported?", a: "EcoSync Nexus supports smart meters, solar inverters, BESS batteries, EV wallboxes, HVAC controllers, and MQTT/Wi-Fi/Bluetooth IoT appliances." },
              { q: "How are energy savings calculated?", a: "Savings combine solar self-consumption gains, battery peak-shaving, and shifting flexible loads like EV charging into off-peak tariff windows." },
              { q: "How is my data protected?", a: "Telemetry uses parameterized persistence, salted scrypt password hashing, single-use OTP codes, signed session tokens, and server-side RBAC checks." },
            ].map((item) => (
              <details
                key={item.q}
                open={item.open}
                className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg"
              >
                <summary className="font-title text-title-lg cursor-pointer">{item.q}</summary>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-sm">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* SECTION 11: FINAL CALL TO ACTION */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-12">
          <div className="relative rounded-xl bg-dark-primary-container border border-emerald-green/40 p-gutter-xl lg:p-section overflow-hidden flex flex-col items-center text-center gap-gutter-md">
            <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-25" viewBox="0 0 1200 320" fill="none" aria-hidden="true">
              <path d="M0 240 Q300 120 600 220 T1200 140" stroke="#10B981" strokeWidth="2.5" className="animate-energy-flow" />
              <path d="M0 140 Q320 260 640 160 T1200 240" stroke="#06D6F5" strokeWidth="2" className="animate-energy-flow" />
            </svg>
            <h2 className="font-headline text-headline-lg text-dark-on-primary-container z-10 text-balance">
              Ready to Take Control of Your Energy?
            </h2>
            <p className="font-body text-body-lg text-dark-on-primary-container/90 max-w-prose z-10">
              Start optimizing your home, commercial facility, or microgrid in minutes.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-gutter-md z-10">
              <Link to="/register" className="inline-flex items-center justify-center px-gutter-xl py-3.5 min-h-[48px] rounded-full bg-emerald-green text-on-emerald-green font-label text-label-lg hover:opacity-90">
                Get Started
              </Link>
              <Link to="/overview" className="inline-flex items-center justify-center px-gutter-xl py-3.5 min-h-[48px] rounded-full bg-dark-surface text-dark-on-surface border border-dark-outline-variant font-label text-label-lg hover:bg-dark-surface-container">
                Explore Live Demo
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* SECTION 12: COMPLETE FOOTER */}
      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-10 grid grid-cols-1 md:grid-cols-4 gap-gutter-xl">
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <div className="rounded-md bg-light-surface-container-low px-2 py-1 border border-light-outline-variant dark:border-dark-outline-variant">
                <img src="/assets/ecosync-logo.png" alt="EcoSync Nexus Logo" className="h-7 w-auto object-contain" />
              </div>
              <span className="font-headline text-title-md">EcoSync Nexus</span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Intelligent Energy. Connected Everywhere. AI-driven IoT &amp; micro-energy optimization platform.
            </p>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-title text-title-md mb-1">Product</span>
            <a href="#features" className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-emerald-green">Features</a>
            <a href="#how-it-works" className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-emerald-green">How It Works</a>
            <Link to="/overview" className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-emerald-green">Live Demo</Link>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-title text-title-md mb-1">Solutions</span>
            <button type="button" onClick={() => openDemoSite("home")} className="text-left font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-emerald-green">Smart Homes</button>
            <button type="button" onClick={() => openDemoSite("office")} className="text-left font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-emerald-green">Commercial Buildings</button>
            <button type="button" onClick={() => openDemoSite("microgrid")} className="text-left font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-emerald-green">Community Microgrids</button>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-title text-title-md mb-1">Resources &amp; Legal</span>
            <a href="#faq" className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-emerald-green">FAQ</a>
            <a href="#calculator" className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-emerald-green">Savings Calculator</a>
            <Link to="/splash" className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-emerald-green">Splash Intro</Link>
          </div>
        </div>

        <div className="border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="font-body text-body-sm">
              Developed by Nexora Team · Team Leader — Ranjeet Kumar · © 2026 EcoSync Nexus
            </span>
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">public</span>
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">mail</span>
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">hub</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
