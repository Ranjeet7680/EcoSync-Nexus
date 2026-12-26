import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type * as echarts from "echarts";
import { EChartBox } from "../components/EChartBox";
import {
  AnimatedStatCounter,
  CinematicIntroOverlay,
  MagneticButton,
  RotatingKeywordText,
} from "../components/landing/LandingMotionPrimitives";
import { useEcoSync } from "../context/EcoSyncContext";
import type { PowerSnapshot } from "../types/api";

gsap.registerPlugin(ScrollTrigger);

const ENV_PRESETS: Record<
  "home" | "office" | "microgrid",
  {
    name: string;
    demand: string;
    solar: string;
    battery: string;
    bill: string;
    ai: string;
    solarKw: number;
    loadKw: number;
    socPct: number;
    gridExpKw: number;
    gridImpKw: number;
    seriesSolar: number[];
    seriesLoad: number[];
    fleet: { name: string; kw: string; cls: string }[];
  }
> = {
  home: {
    name: "Neem House",
    demand: "4.32 kW",
    solar: "6.42 kW",
    battery: "78%",
    bill: "₹1,042/mo",
    ai: "Shift EV charging to 22:00–01:00 off-peak to save ₹48 per session.",
    solarKw: 6.42,
    loadKw: 4.32,
    socPct: 78,
    gridExpKw: 0.0,
    gridImpKw: 0.0,
    seriesSolar: [0, 0, 0.4, 3.2, 6.42, 4.1, 0.6, 0],
    seriesLoad: [1.1, 0.8, 1.4, 2.8, 4.32, 3.9, 4.6, 2.1],
    fleet: [
      { name: "Solar inverter", kw: "6.42 kW", cls: "text-emerald-green" },
      { name: "Living room AC", kw: "1.40 kW", cls: "text-cyan-accent" },
      { name: "Induction hob", kw: "1.50 kW", cls: "text-light-on-surface dark:text-dark-on-surface" },
    ],
  },
  office: {
    name: "Orchid Offices",
    demand: "48.60 kW",
    solar: "32.40 kW",
    battery: "64%",
    bill: "₹67,238/mo",
    ai: "Stagger central HVAC startup by 15 min to shave peak demand charges.",
    solarKw: 32.4,
    loadKw: 48.6,
    socPct: 64,
    gridExpKw: 0.0,
    gridImpKw: 0.0,
    seriesSolar: [0, 0, 4.2, 18.5, 32.4, 22.0, 3.1, 0],
    seriesLoad: [12, 11, 24, 42, 48.6, 46, 31, 16],
    fleet: [
      { name: "Solar inverter", kw: "32.40 kW", cls: "text-emerald-green" },
      { name: "Central HVAC", kw: "14.00 kW", cls: "text-cyan-accent" },
      { name: "Office lights", kw: "4.80 kW", cls: "text-light-on-surface dark:text-dark-on-surface" },
    ],
  },
  microgrid: {
    name: "Suryanagar Community",
    demand: "86.40 kW",
    solar: "112.80 kW",
    battery: "72%",
    bill: "₹2,56,638/mo",
    ai: "Export 16.4 kW surplus while charging community BESS at 10 kW.",
    solarKw: 112.8,
    loadKw: 86.4,
    socPct: 72,
    gridExpKw: 16.4,
    gridImpKw: 0.0,
    seriesSolar: [0, 0, 14, 68, 112.8, 79, 12, 0],
    seriesLoad: [34, 29, 48, 74, 86.4, 92, 98, 52],
    fleet: [
      { name: "Solar inverter", kw: "112.80 kW", cls: "text-emerald-green" },
      { name: "Battery storage", kw: "10.00 kW", cls: "text-cyan-accent" },
      { name: "EV charging bay", kw: "4.00 kW", cls: "text-light-on-surface dark:text-dark-on-surface" },
    ],
  },
};

export const WelcomeLandingPage: React.FC = () => {
  const { theme, toggleTheme, activeSiteId, snapshot, setActiveSite } = useEcoSync();
  const [introOpen, setIntroOpen] = useState(() => {
    try {
      return sessionStorage.getItem("ecosync-intro-seen-v5") !== "1";
    } catch {
      return false;
    }
  });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [pauseKeywordMotion, setPauseKeywordMotion] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState("home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewEnv, setPreviewEnv] = useState<"home" | "office" | "microgrid">(
    activeSiteId === "home" || activeSiteId === "office" ? activeSiteId : "microgrid",
  );

  // Interactive Savings Calculator Inputs
  const [billInput, setBillInput] = useState(240);
  const [kwhInput, setKwhInput] = useState(960);
  const [tariffInput, setTariffInput] = useState(0.25);
  const [solarCapKwp, setSolarCapKwp] = useState(8);
  const [battCapKwh, setBattCapKwh] = useState(15);
  const [selfUsePct, setSelfUsePct] = useState(68);
  const [peakSharePct, setPeakSharePct] = useState(35);

  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const sections = ["home", "features", "how-it-works", "solutions", "calculator", "faq"];
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      const y = window.scrollY + 140;
      for (const sid of sections) {
        const el = document.getElementById(sid);
        if (el && el.offsetTop <= y && el.offsetTop + el.offsetHeight > y) {
          setActiveNav(sid);
          break;
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (reducedMotion || !rootRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(".hero-headline-word", {
        y: "100%",
        rotationX: 12,
        opacity: 0,
        duration: 0.75,
        stagger: 0.06,
        ease: "power4.out",
        clearProps: "all",
      });
      gsap.from(".gsap-reveal", {
        y: 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: "power2.out",
        clearProps: "all",
        scrollTrigger: { trigger: "#features", start: "top 92%", once: true },
      });
      gsap.from(".how-step", {
        y: 16,
        opacity: 0,
        duration: 0.5,
        stagger: 0.08,
        ease: "power2.out",
        clearProps: "all",
        scrollTrigger: { trigger: "#how-it-works", start: "top 90%", once: true },
      });
    }, rootRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  const finishIntro = () => {
    try {
      sessionStorage.setItem("ecosync-intro-seen-v5", "1");
    } catch {
      // ignore
    }
    setIntroOpen(false);
  };

  const envPreviewData = ENV_PRESETS[previewEnv];

  const heroSnapshot: PowerSnapshot = useMemo(
    () => ({
      ...(snapshot || {
        site_id: previewEnv,
        mode: "live",
        timestamp_utc: new Date().toISOString(),
        local_time_str: "12:00 IST",
        timezone: "Asia/Kolkata",
        currency: "INR",
        currency_symbol: "₹",
        wind_kw: previewEnv === "microgrid" ? 6.4 : 0.4,
        wind_speed_ms: 5.4,
        ev_load_kw: previewEnv === "microgrid" ? 4.0 : 0,
        battery_charge_kw: previewEnv === "microgrid" ? 10 : 2.1,
        battery_discharge_kw: 0,
        power_balance_error_kw: 0,
        battery_stored_kwh: 21.4,
        battery_reserve_pct: 20,
        grid_independence_pct: previewEnv === "home" ? 84 : previewEnv === "office" ? 35 : 49,
        grid_independence_period_label: "Last 30 days",
        est_monthly_bill: 1042,
        ai_arbitrage_saved: 148,
        carbon_saved_kg: 148,
        online_devices_count: 16,
        total_devices_count: 16,
        unavailable_devices_count: 0,
        active_tariff_rate: 7.0,
      }),
      solar_kw: envPreviewData.solarKw,
      building_load_kw: envPreviewData.loadKw,
      battery_soc_pct: envPreviewData.socPct,
      grid_export_kw: envPreviewData.gridExpKw,
      grid_import_kw: envPreviewData.gridImpKw,
    }),
    [snapshot, previewEnv, envPreviewData],
  );

  const previewChartOption: echarts.EChartsOption = useMemo(() => {
    const isDark = theme === "dark";
    const textColor = isDark ? "#94A8C0" : "#475569";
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
          lineStyle: { color: "#10D99A", width: 3 },
          areaStyle: { color: "rgba(16,217,154,0.12)" },
        },
        {
          name: "Demand",
          type: "line",
          smooth: true,
          showSymbol: false,
          data: envPreviewData.seriesLoad,
          lineStyle: { color: "#00D9FF", width: 2.5, type: "dashed" },
        },
      ],
    };
  }, [envPreviewData, theme]);

  // Transparent Interactive Savings Calculations
  const solarMonthlyKwh = solarCapKwp * 125;
  const solarOffsetKwh = Math.min(kwhInput, Math.round(solarMonthlyKwh * (selfUsePct / 100) + battCapKwh * 4));
  const peakShiftSavings = Math.round(billInput * (peakSharePct / 100) * 0.25);
  const moSavings = Math.min(Math.round(billInput * 0.85), Math.round(solarOffsetKwh * tariffInput * 0.6 + peakShiftSavings));
  const yrSavings = moSavings * 12;
  const afterBill = Math.max(0, Math.round(billInput - moSavings));
  const gridDependencePct = Math.max(5, Math.round(((kwhInput - solarOffsetKwh) / Math.max(1, kwhInput)) * 100));
  const co2SavedYearKg = Math.round(solarOffsetKwh * 12 * 0.71);
  const estPaybackYears = Number(((solarCapKwp * 650 + battCapKwh * 250) / Math.max(200, yrSavings)).toFixed(1));

  const calcDonutOption: echarts.EChartsOption = useMemo(
    () => ({
      tooltip: { trigger: "item", formatter: "{b}: ${c}/mo ({d}%)" },
      legend: {
        bottom: 0,
        textStyle: { color: theme === "dark" ? "#94A8C0" : "#475569", fontSize: 11 },
      },
      series: [
        {
          type: "pie",
          center: ["50%", "44%"],
          radius: ["48%", "74%"],
          label: { show: false },
          data: [
            { name: "Savings ($)", value: moSavings, itemStyle: { color: "#10D99A" } },
            { name: "Remaining Grid ($)", value: afterBill, itemStyle: { color: "#397BFF" } },
          ],
        },
      ],
    }),
    [moSavings, afterBill, theme],
  );

  const openDemoSite = async (siteId: "home" | "office" | "microgrid") => {
    setPreviewEnv(siteId);
    await setActiveSite(siteId);
    navigate("/overview");
  };

  return (
    <div ref={rootRef} className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body">
      <CinematicIntroOverlay open={introOpen} reducedMotion={reducedMotion} onFinish={finishIntro} />

      {/* SECTION 01: PREMIUM NAVIGATION BAR */}
      <header
        className={`sticky top-0 z-40 w-full border-b transition-all duration-300 ${
          scrolled
            ? "border-light-outline-variant/90 dark:border-dark-outline-variant/90 bg-light-surface-container-low/90 dark:bg-dark-surface/90 backdrop-blur-xl py-2.5 shadow-[0_10px_30px_rgba(5,11,20,0.08)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.45)]"
            : "border-light-outline-variant/40 dark:border-dark-outline-variant/40 bg-light-surface/75 dark:bg-dark-surface/75 backdrop-blur-md py-3.5"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl flex items-center justify-between gap-4">
          <a
            href="#home"
            className="flex items-center gap-3 rounded-xl shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-green"
          >
            <div className="rounded-xl bg-white px-2.5 py-1 border border-light-outline-variant/70 dark:border-white/10 shadow-sm shrink-0">
              <img src="/assets/ecosync-logo.png" alt="EcoSync Nexus Logo" className="h-7 w-auto object-contain" />
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-title-md font-bold tracking-tight leading-tight">EcoSync Nexus</span>
              <span className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-tight">
                Nexora Team
              </span>
            </div>
          </a>

          <nav
            aria-label="Primary landing navigation"
            className="hidden lg:inline-flex items-center gap-1 p-1 rounded-full bg-light-surface-container/85 dark:bg-dark-surface-container-low/90 border border-light-outline-variant dark:border-dark-outline-variant shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
          >
            {[
              { id: "home", label: "Home" },
              { id: "features", label: "Features" },
              { id: "how-it-works", label: "How It Works" },
              { id: "solutions", label: "Solutions" },
              { id: "calculator", label: "Savings" },
              { id: "faq", label: "FAQ" },
            ].map((item) => {
              const isActive = activeNav === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative px-3.5 py-1.5 rounded-full font-label text-label-md whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-green ${
                    isActive
                      ? "text-light-primary dark:text-emerald-green font-semibold"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="landing-nav-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-emerald-green/15 border border-emerald-green/35"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center justify-center px-3.5 py-2 rounded-full font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-green"
            >
              Sign In
            </Link>
            <MagneticButton
              to="/register"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md font-semibold shadow-[0_4px_16px_rgba(16,217,154,0.22)] hover:brightness-105 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-green focus-visible:ring-offset-2 focus-visible:ring-offset-light-surface dark:focus-visible:ring-offset-dark-surface"
            >
              Get Started
            </MagneticButton>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-emerald-green/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-green"
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                {theme === "dark" ? "light_mode" : "dark_mode"}
              </span>
            </button>
            <button
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                {mobileMenuOpen ? "close" : "menu"}
              </span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 backdrop-blur-xl p-gutter-md flex flex-col gap-1.5 shadow-2xl">
            {[
              ["#home", "Home"],
              ["#features", "Features"],
              ["#how-it-works", "How It Works"],
              ["#solutions", "Solutions"],
              ["#calculator", "Savings"],
              ["#faq", "FAQ"],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center min-h-[44px] px-3 rounded-xl font-label text-label-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
              >
                {label}
              </a>
            ))}
            <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-sm mt-1 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="inline-flex items-center justify-center min-h-[44px] py-2.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md">
                Sign In
              </Link>
              <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="inline-flex items-center justify-center min-h-[44px] py-2.5 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md font-semibold">
                Get Started
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="w-full overflow-x-hidden">
        {/* SECTION 02: CINEMATIC HERO WITH LIVE INTERACTIVE 3D CITY */}
        <section id="home" className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-8 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-5 flex flex-col gap-gutter-md">
              <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-md py-1.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border border-emerald-green/35">
                <span className="w-2 h-2 rounded-full bg-emerald-green animate-ping" aria-hidden="true" />
                <span className="font-label text-label-sm tracking-wide">SMART ENERGY PLATFORM • ENERGY OS v5.0</span>
              </div>

              <h1 className="font-headline text-display-lg lg:text-[54px] lg:leading-[60px] text-balance overflow-hidden">
                <span className="block overflow-hidden">
                  {"Power Your World".split(" ").map((word, idx) => (
                    <React.Fragment key={idx}>
                      <span className="hero-headline-word inline-block">{word}</span>
                      {idx < 2 ? " " : ""}
                    </React.Fragment>
                  ))}
                </span>
                <RotatingKeywordText paused={pauseKeywordMotion} reducedMotion={reducedMotion} />
              </h1>

              <motion.p
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 0.6 }}
                className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose"
              >
                Monitor consumption, predict electricity costs, and orchestrate solar, batteries, and smart devices through one intelligent energy platform.
              </motion.p>

              <div className="flex flex-wrap items-center gap-gutter-md">
                <MagneticButton
                  to="/register"
                  className="inline-flex items-center justify-center gap-2 px-gutter-xl py-3.5 min-h-[48px] rounded-full bg-gradient-to-r from-[#10D99A] to-[#00D9FF] text-[#050B14] font-label text-label-lg font-semibold shadow-[0_8px_24px_rgba(16,217,154,0.28)]"
                >
                  <span>Get Started</span>
                  <span className="material-symbols-outlined text-body-lg transition-transform group-hover:translate-x-1" aria-hidden="true">arrow_forward</span>
                </MagneticButton>
                <Link
                  to="/overview"
                  className="inline-flex items-center justify-center gap-2 px-gutter-lg py-3.5 min-h-[48px] rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-cyan-accent/40 font-label text-label-lg hover:bg-cyan-accent/10 transition-colors"
                >
                  <span className="material-symbols-outlined text-body-lg text-cyan-accent animate-pulse" aria-hidden="true">play_circle</span>
                  <span>Explore Live Demo</span>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <button
                  type="button"
                  onClick={() => setPauseKeywordMotion((v) => !v)}
                  className="px-2.5 py-1 rounded-full border border-light-outline-variant dark:border-dark-outline-variant hover:border-cyan-accent"
                >
                  {pauseKeywordMotion ? "Resume Keyword Motion" : "Pause Motion"}
                </button>
                <span>No credit card required · Instant 3D Twin demo</span>
              </div>
            </div>

            {/* Isometric Microgrid Visual with Live Telemetry Overlay Pills */}
            <div className="lg:col-span-7">
              <div className="relative rounded-2xl overflow-hidden border border-light-outline-variant/80 dark:border-dark-outline-variant bg-[#050B14] shadow-[0_24px_64px_rgba(5,11,20,0.42)] group">
                <div className="aspect-[16/10] w-full">
                  <img
                    src="/assets/microgrid-twin.png"
                    alt="EcoSync Nexus smart microgrid campus with solar arrays, wind turbine, battery storage, and EV charging"
                    loading="eager"
                    className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.015]"
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050B14]/45 via-transparent to-[#050B14]/20"
                />

                <div className="absolute top-2.5 left-2.5 sm:top-5 sm:left-5 inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-[#091321]/85 backdrop-blur-md border border-slate-700/80 shadow-lg">
                  <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-green shadow-[0_0_8px_#10D99A]" aria-hidden="true" />
                  <span className="font-mono text-[10px] sm:text-xs font-medium text-[#F4F8FF] tabular-nums">
                    Solar +{heroSnapshot.solar_kw.toFixed(2)} kW
                  </span>
                </div>

                <div className="absolute bottom-2.5 right-2.5 sm:bottom-5 sm:right-5 inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-[#091321]/85 backdrop-blur-md border border-slate-700/80 shadow-lg">
                  <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-cyan-accent shadow-[0_0_8px_#00D9FF]" aria-hidden="true" />
                  <span className="font-mono text-[10px] sm:text-xs font-medium text-[#F4F8FF] tabular-nums">
                    Microgrid Sync · {heroSnapshot.grid_independence_pct}% Independent
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 03: LIVE ENERGY STATISTICS (6 ANIMATED METRICS) */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl pb-10">
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { val: envPreviewData.solarKw, dec: 2, suf: " kW", label: "Solar Generation", cls: "text-emerald-green" },
              { val: envPreviewData.socPct, dec: 0, suf: "%", label: "Battery Storage", cls: "text-cyan-accent" },
              { val: envPreviewData.loadKw, dec: 2, suf: " kW", label: "Current Consumption", cls: "text-electric-blue" },
              { val: 16, dec: 0, suf: "", label: "Connected Devices", cls: "text-emerald-green" },
              { val: heroSnapshot.grid_independence_pct, dec: 0, suf: "%", label: "Grid Independence", cls: "text-purple-accent" },
              { val: moSavings, dec: 0, pre: "$", suf: "/mo", label: "Est. Savings", cls: "text-amber-warn" },
            ].map((s) => (
              <div key={s.label} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container p-3 flex flex-col gap-1">
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">{s.label}</span>
                <p className={`font-mono text-lg font-bold ${s.cls}`}>
                  <AnimatedStatCounter target={s.val} decimals={s.dec} prefix={s.pre || ""} suffix={s.suf} />
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 04: 8 BENTO FEATURES */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-12 flex flex-col gap-gutter-xl">
          <div className="flex flex-col items-center text-center gap-gutter-sm max-w-2xl mx-auto">
            <span className="font-label text-label-sm text-emerald-green">PLATFORM CAPABILITIES</span>
            <h2 className="font-headline text-headline-lg text-balance">8 Intelligent Energy Modules Unified</h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Enterprise telemetry, chronological AI forecasting, 3D digital twin inspection, and autonomous dispatch.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            {[
              { icon: "auto_awesome", title: "AI Energy Forecasting", desc: "Chronological holdout forecasting predicting 24h–30d demand curves.", route: "/forecast", badge: "MAPE < 3%" },
              { icon: "sensors", title: "Real-Time Monitoring", desc: "Multi-series voltage, frequency, PF, and live sub-circuit telemetry.", route: "/monitoring", badge: "5s Sim" },
              { icon: "bolt", title: "Smart Automation", desc: "Visual IF/AND/THEN rule engine triggered by surplus or tariffs.", route: "/automation", badge: "8 Blueprints" },
              { icon: "view_in_ar", title: "Digital Twin", desc: "Three distinct 3D sites with cutaway walls, thermal & cable modes.", route: "/digital-twin", badge: "WebGL 3D" },
              { icon: "solar_power", title: "Renewable Energy", desc: "Maximize rooftop PV yield, surplus dispatch, and wind synergy.", route: "/solar", badge: "MPPT Sync" },
              { icon: "eco", title: "Carbon Intelligence", desc: "Track avoided CO2e Scope-2 emissions & ESG reports.", route: "/carbon", badge: "0.71 kg/kWh" },
              { icon: "ev_station", title: "Smart EV Charging", desc: "Schedule overnight off-peak & solar-only OCPP charging.", route: "/ev", badge: "TOU Auto" },
              { icon: "build_circle", title: "Predictive Maintenance", desc: "Spot offline nodes, overload circuits & cell thermal drift.", route: "/anomalies", badge: "Alerts" },
            ].map((f) => (
              <Link
                key={f.title}
                to={f.route}
                className="gsap-reveal rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col justify-between gap-3 hover:border-emerald-green/60 hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="material-symbols-outlined text-emerald-green text-[24px]">{f.icon}</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-green/10 text-emerald-green font-mono text-[10px]">{f.badge}</span>
                </div>
                <div>
                  <h3 className="font-headline text-title-lg">{f.title}</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">{f.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* SECTION 05: 5-STEP HOW IT WORKS */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-12 flex flex-col gap-gutter-xl">
          <div className="flex flex-col items-center text-center gap-gutter-sm max-w-2xl mx-auto">
            <span className="font-label text-label-sm text-cyan-accent">HOW IT WORKS</span>
            <h2 className="font-headline text-headline-lg">From Meters to Autonomous Savings</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { n: "01", title: "Connect", desc: "Smart devices, inverters, & EV chargers pair via QR/MQTT." },
              { n: "02", title: "Monitor", desc: "Real-time telemetry streams into ECharts & the 3D Twin." },
              { n: "03", title: "Predict", desc: "AI models analyze historical lags, solar, and tariffs." },
              { n: "04", title: "Optimize", desc: "Energy shifts toward clean surplus and low-tariff windows." },
              { n: "05", title: "Save", desc: "Dashboard tracks verified rupee/dollar & CO2e savings." },
            ].map((step) => (
              <article
                key={step.n}
                className="how-step rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-2"
              >
                <span className="font-mono text-title-lg text-emerald-green">{step.n}</span>
                <h3 className="font-headline text-title-lg">{step.title}</h3>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{step.desc}</p>
              </article>
            ))}
          </div>
        </section>

        {/* SECTION 06: INTERACTIVE SOLUTIONS SWITCHER */}
        <section id="solutions" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-12 flex flex-col gap-gutter-lg">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
            <div>
              <span className="font-label text-label-sm text-cyan-accent">ONE COMMAND CENTER · THREE ENVIRONMENTS</span>
              <h2 className="font-headline text-headline-lg">Interactive Environment Solutions</h2>
            </div>
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant" role="tablist">
              {(
                [
                  { id: "home", label: "01 · Smart Home" },
                  { id: "office", label: "02 · Commercial Building" },
                  { id: "microgrid", label: "03 · Community Microgrid" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={previewEnv === tab.id}
                  onClick={() => {
                    setPreviewEnv(tab.id);
                    void setActiveSite(tab.id);
                  }}
                  className={`px-gutter-md py-2 rounded-full font-label text-label-sm transition-colors ${
                    previewEnv === tab.id
                      ? "bg-emerald-green text-on-emerald-green"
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
                  <span className="text-xs text-slate-400">Demand</span>
                  <p className="font-mono text-title-lg">{envPreviewData.demand}</p>
                </div>
                <div className="rounded-md bg-light-surface-container dark:bg-dark-surface-container p-gutter-md">
                  <span className="text-xs text-slate-400">Solar Output</span>
                  <p className="font-mono text-title-lg text-emerald-green">{envPreviewData.solar}</p>
                </div>
                <div className="rounded-md bg-light-surface-container dark:bg-dark-surface-container p-gutter-md">
                  <span className="text-xs text-slate-400">Battery SoC</span>
                  <p className="font-mono text-title-lg text-cyan-accent">{envPreviewData.battery}</p>
                </div>
                <div className="rounded-md bg-light-surface-container dark:bg-dark-surface-container p-gutter-md">
                  <span className="text-xs text-slate-400">Est. Bill</span>
                  <p className="font-mono text-title-lg text-purple-accent">{envPreviewData.bill}</p>
                </div>
              </div>
              <EChartBox option={previewChartOption} className="w-full h-44" ariaLabel="Environment curve preview" />
            </div>

            <div className="lg:col-span-4 flex flex-col justify-between gap-4">
              <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-slate-700/60">
                <span className="text-xs font-mono text-cyan-accent">Nexus AI Insight</span>
                <p className="text-sm mt-1">{envPreviewData.ai}</p>
              </div>
              <div className="flex flex-col gap-1.5 text-xs">
                {envPreviewData.fleet.map((d) => (
                  <div key={d.name} className="flex justify-between p-2 rounded bg-light-surface-container dark:bg-dark-surface-container">
                    <span>{d.name}</span>
                    <span className={`font-mono ${d.cls}`}>{d.kw}</span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => openDemoSite(previewEnv)}
                className="w-full py-2.5 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md"
              >
                Open {envPreviewData.name} Workspace →
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 07: INTERACTIVE ENERGY SAVINGS CALCULATOR */}
        <section id="calculator" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-12 flex flex-col gap-gutter-lg">
          <div className="flex flex-col items-center text-center gap-2 max-w-2xl mx-auto">
            <span className="font-label text-label-sm text-emerald-green">INTERACTIVE ESTIMATOR</span>
            <h2 className="font-headline text-headline-lg">Calculate Your Clean Energy ROI</h2>
          </div>

          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
            <div className="lg:col-span-6 flex flex-col gap-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span>Monthly Bill ($)</span>
                  <input type="number" min={20} max={5000} value={billInput} onChange={(e) => setBillInput(Math.max(20, Number(e.target.value)))} className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-slate-700 px-3 py-2 font-mono" />
                </label>
                <label className="flex flex-col gap-1">
                  <span>Tariff Rate ($/kWh)</span>
                  <input type="number" step={0.01} min={0.05} max={1.5} value={tariffInput} onChange={(e) => setTariffInput(Math.max(0.05, Number(e.target.value)))} className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-slate-700 px-3 py-2 font-mono" />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span>Monthly Usage: <strong className="font-mono text-emerald-green">{kwhInput} kWh</strong></span>
                <input type="range" min={200} max={3000} value={kwhInput} onChange={(e) => setKwhInput(Number(e.target.value))} className="accent-emerald-green" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span>Solar: <strong className="font-mono text-cyan-accent">{solarCapKwp} kWp</strong></span>
                  <input type="range" min={0} max={25} value={solarCapKwp} onChange={(e) => setSolarCapKwp(Number(e.target.value))} className="accent-cyan-accent" />
                </label>
                <label className="flex flex-col gap-1">
                  <span>Battery: <strong className="font-mono text-purple-accent">{battCapKwh} kWh</strong></span>
                  <input type="range" min={0} max={40} value={battCapKwh} onChange={(e) => setBattCapKwh(Number(e.target.value))} className="accent-[#9466FF]" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span>Self-Consumption: {selfUsePct}%</span>
                  <input type="range" min={20} max={95} value={selfUsePct} onChange={(e) => setSelfUsePct(Number(e.target.value))} className="accent-emerald-green" />
                </label>
                <label className="flex flex-col gap-1">
                  <span>Peak-Hour Usage: {peakSharePct}%</span>
                  <input type="range" min={10} max={70} value={peakSharePct} onChange={(e) => setPeakSharePct(Number(e.target.value))} className="accent-amber-warn" />
                </label>
              </div>
              <p className="text-[11px] text-slate-400">
                Transparent illustrative assumptions using ~125 kWh/kWp/mo PV yield & 0.71 kg CO2e/kWh factor.
              </p>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="flex flex-col gap-2">
                <div className="p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container">
                  <span className="text-[11px] text-slate-400">Est. Annual Savings</span>
                  <p className="font-mono text-2xl text-emerald-green">${yrSavings.toLocaleString()}/yr</p>
                </div>
                <div className="p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container">
                  <span className="text-[11px] text-slate-400">Est. Payback / Grid Rel.</span>
                  <p className="font-mono text-lg text-cyan-accent">{estPaybackYears} yrs · {gridDependencePct}% grid</p>
                </div>
                <div className="p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container">
                  <span className="text-[11px] text-slate-400">Annual Carbon Offset</span>
                  <p className="font-mono text-lg text-purple-accent">{co2SavedYearKg} kg CO₂e</p>
                </div>
              </div>
              <EChartBox option={calcDonutOption} className="w-full h-52" ariaLabel="Monthly savings breakdown donut" />
            </div>
          </div>
        </section>

        {/* SECTION 08: FAQ & FINAL CTA */}
        <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-12 flex flex-col gap-4">
          <div className="text-center mb-2">
            <span className="font-label text-label-sm text-emerald-green">FAQ</span>
            <h2 className="font-headline text-headline-lg">Frequently Asked Questions</h2>
          </div>
          {[
            { q: "What is EcoSync Nexus v5.0?", a: "EcoSync Nexus is an AI-driven IoT micro-energy OS developed by Nexora Team combining live 3D Digital Twins, forecasting, automation, and carbon accounting.", open: true },
            { q: "Does Nexus AI work in Hindi and Hinglish?", a: "Yes — Nexus AI understands English, Hindi, and Hinglish commands, speaks units naturally, and includes fullscreen Live Voice Mode." },
            { q: "Can I explore without creating an account?", a: "Yes. Click Explore Live Demo anywhere to run the interactive Smart Home, Commercial, and Microgrid simulation, or sign in via Firebase Auth." },
          ].map((item) => (
            <details
              key={item.q}
              open={item.open}
              className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4"
            >
              <summary className="font-title text-title-md cursor-pointer">{item.q}</summary>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant pt-2">{item.a}</p>
            </details>
          ))}
        </section>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-10">
          <div className="relative rounded-xl bg-dark-primary-container border border-emerald-green/40 p-10 overflow-hidden flex flex-col items-center text-center gap-4">
            <h2 className="font-headline text-headline-lg text-dark-on-primary-container">The Future of Energy Starts With You.</h2>
            <p className="font-body text-body-lg text-dark-on-primary-container/90 max-w-prose">
              Connect your energy ecosystem and discover smarter ways to monitor, optimize, and save.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/register" className="px-6 py-3 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md">
                Get Started Free
              </Link>
              <Link to="/overview" className="px-6 py-3 rounded-full bg-dark-surface text-dark-on-surface border border-dark-outline-variant font-label text-label-md">
                Explore Interactive Demo
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <div>
            <p className="font-headline text-sm text-light-on-surface dark:text-dark-on-surface">EcoSync Nexus · Intelligent Energy. Connected Everywhere.</p>
            <p className="mt-1">Developed by Nexora Team · Team Leader — Ranjeet Kumar</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Link to="/overview" className="hover:text-emerald-green">Live Dashboard</Link>
            <Link to="/nexus-ai" className="hover:text-emerald-green">Nexus AI</Link>
            <Link to="/badges" className="hover:text-emerald-green">Badges & Certs</Link>
            <Link to="/splash" className="hover:text-emerald-green">Splash Intro</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
