import React, { useEffect, useMemo, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { useEcoSync } from "../context/EcoSyncContext";
import { loadStreakState } from "../lib/gamificationEngine";
import { ALL_ROUTES, DESKTOP_RAIL_PRIMARY } from "../lib/routes";
import { GuidedDemoOverlay } from "./GuidedDemoOverlay";
import { NexusCopilotFloat } from "./NexusCopilotFloat";

interface LayoutShellProps {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}

const DATA_SOURCE_LABELS: Record<string, { label: string; dot: string }> = {
  "production-api": { label: "Production API", dot: "bg-emerald-green" },
  websocket: { label: "WebSocket Live", dot: "bg-cyan-accent" },
  "local-sim": { label: "Local Interactive Sim", dot: "bg-emerald-green" },
  "bundled-json": { label: "Bundled JSON", dot: "bg-warning" },
  "offline-cache": { label: "Offline Cache", dot: "bg-warning" },
};

export const LayoutShell: React.FC<LayoutShellProps> = ({ title, subtitle, children }) => {
  const {
    appState,
    activeSiteId,
    activeSite,
    sites,
    snapshot,
    themePreference,
    density,
    sidebarCollapsed,
    dataSource,
    mode,
    setActiveSite,
    toggleTheme,
    toggleDensity,
    toggleSidebar,
    setGuidedDemoOpen,
    setMode,
  } = useEcoSync();
  const { authenticated, user } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleDashboardFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore unsupported
    }
  };

  const currentMeta = ALL_ROUTES.find((r) => location.pathname === r.path);
  const heading = title || (location.pathname === "/overview" ? "Command Overview" : currentMeta?.label || "EcoSync Nexus");
  const sub =
    subtitle ||
    (activeSite
      ? `${activeSite.name} · ${snapshot?.online_devices_count ?? 16} IoT Nodes Online`
      : "Suryanagar Community · 16 IoT Nodes Online");

  const envTabs = [
    { id: "home", label: "Smart Home", mobileLabel: "Home", icon: "home" },
    { id: "office", label: "Orchid Offices", mobileLabel: "Commercial", icon: "apartment" },
    { id: "microgrid", label: "Microgrid", mobileLabel: "Microgrid", icon: "hub" },
  ];

  const groupedRoutes = [
    { key: "primary", heading: "Core Platform" },
    { key: "energy", heading: "Energy & Markets" },
    { key: "operations", heading: "Devices & Operations" },
    { key: "ai", heading: "Nexus AI & Goals" },
    { key: "account", heading: "Admin & Account" },
  ] as const;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchedRoutes = ALL_ROUTES.filter(
      (r) => !q || r.label.toLowerCase().includes(q) || r.path.toLowerCase().includes(q),
    ).slice(0, 10);
    const matchedSites = sites.filter((s) => !q || s.name.toLowerCase().includes(q) || s.id.includes(q));
    return { matchedRoutes, matchedSites };
  }, [searchQuery, sites]);

  const dsMeta = DATA_SOURCE_LABELS[dataSource] || DATA_SOURCE_LABELS["local-sim"];
  const themeIcon = themePreference === "auto" ? "contrast" : themePreference === "dark" ? "light_mode" : "dark_mode";
  const avatarUrl = appState?.profile_json?.avatar_url || user?.photoURL || "";
  const streakSummary = loadStreakState(user?.email || user?.id || "demo");

  return (
    <div className="min-h-screen flex bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Persistent Collapsible Desktop Left Navigation Rail */}
      <aside
        className={`hidden lg:flex shrink-0 min-h-screen sticky top-0 max-h-screen overflow-y-auto border-r border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex-col justify-between p-gutter-md transition-all duration-200 ${
          sidebarCollapsed ? "w-20" : "w-60"
        }`}
      >
        <div className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-2">
            <Link
              to="/overview"
              className="flex items-center gap-gutter-sm p-gutter-xs rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary min-w-0"
            >
              <div className="rounded-md bg-light-surface-container-low px-1.5 py-1 border border-light-outline-variant dark:border-dark-outline-variant shrink-0">
                <img src="/assets/ecosync-logo.png" alt="EcoSync Nexus Logo" className="h-7 w-auto object-contain" />
              </div>
              {!sidebarCollapsed && (
                <div className="flex flex-col min-w-0">
                  <span className="font-headline text-title-md leading-tight truncate">EcoSync Nexus</span>
                  <span className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Energy OS v5.0
                  </span>
                </div>
              )}
            </Link>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">
                {sidebarCollapsed ? "chevron_right" : "chevron_left"}
              </span>
            </button>
          </div>

          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-emerald-green/50"
            >
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]">search</span>
                <span>Quick Search</span>
              </span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high">
                Ctrl+K
              </kbd>
            </button>
          )}

          <nav aria-label="Primary desktop navigation" className="flex flex-col gap-1">
            {DESKTOP_RAIL_PRIMARY.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                title={sidebarCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `group relative flex items-center ${sidebarCollapsed ? "justify-center px-2" : "gap-gutter-sm px-gutter-md"} py-2.5 rounded-full font-label text-label-md transition-colors duration-state-change ${
                    isActive
                      ? "text-light-on-primary-container dark:text-dark-on-primary-container font-semibold"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="sidebar-active-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-light-primary-container dark:bg-dark-primary-container border border-emerald-green/35"
                      />
                    )}
                    <span
                      className={`relative z-10 material-symbols-outlined text-[18px] transition-transform duration-200 group-hover:scale-110 ${isActive ? "icon-filled" : ""}`}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    {!sidebarCollapsed && <span className="relative z-10 truncate">{item.label}</span>}
                  </>
                )}
              </NavLink>
            ))}

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              title={sidebarCollapsed ? "All 35 Modules" : undefined}
              className={`mt-1 flex items-center ${sidebarCollapsed ? "justify-center px-2" : "justify-between px-gutter-md"} gap-gutter-sm py-2.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container font-label text-label-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant`}
            >
              <span className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  apps
                </span>
                {!sidebarCollapsed && <span>All Modules</span>}
              </span>
              {!sidebarCollapsed && <span className="font-mono text-mono-sm text-emerald-green">{ALL_ROUTES.length}</span>}
            </button>
          </nav>
        </div>

        {!sidebarCollapsed && (
          <div className="flex flex-col gap-2 mt-4">
            <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-3 flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm">Grid Sync Active</span>
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-green animate-pulse" aria-hidden="true" />
              </div>
              <p className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Intelligent Energy. Connected Everywhere.
              </p>
            </div>

            <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <Link to="/profile" className="flex items-center gap-2 min-w-0">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Operator DP" className="w-7 h-7 rounded-full object-cover border border-emerald-green/60 shrink-0" />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-emerald-green/20 text-emerald-green font-mono text-xs flex items-center justify-center shrink-0">
                      {(user?.full_name || "R").slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="font-label text-label-sm truncate hover:text-emerald-green">
                    {authenticated && user ? user.full_name : "Demo Guest"}
                  </span>
                </Link>
                <span className={`text-[11px] font-mono px-2 py-0.5 rounded-full shrink-0 ${authenticated ? "bg-emerald-green/15 text-emerald-green" : "bg-sky-blue/15 text-sky-blue"}`}>
                  {authenticated ? "Firebase" : "Demo"}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Link
                  to="/welcome"
                  className="flex-1 text-center px-2.5 py-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:border-emerald-green/50"
                >
                  Landing
                </Link>
                {authenticated ? (
                  <Link
                    to="/logout"
                    className="flex-1 text-center px-2.5 py-1.5 rounded-full border border-rose-alert/40 text-rose-alert font-label text-label-sm hover:bg-rose-alert/10"
                  >
                    Logout
                  </Link>
                ) : (
                  <Link
                    to="/login"
                    className="flex-1 text-center px-2.5 py-1.5 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-sm"
                  >
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col pb-28 lg:pb-24">
        {/* Desktop Sticky Two-Row Header */}
        <header className="hidden lg:flex flex-col gap-2.5 sticky top-0 z-20 backdrop-blur-xl bg-light-surface/88 dark:bg-dark-surface/88 border-b border-light-outline-variant/80 dark:border-dark-outline-variant/80 px-page-margin py-3 shadow-[0_6px_24px_rgba(5,11,20,0.05)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.35)]">
          {/* Row 1: Full Title, Status & Account Cluster */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="min-w-0">
                <h1 className="font-headline text-headline-md tracking-tight leading-tight">{heading}</h1>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {sub}
                </p>
              </div>
              <span
                role="status"
                title="Active telemetry source"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border border-emerald-green/30 font-label text-[11px] whitespace-nowrap shrink-0"
              >
                <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${dsMeta.dot}`} aria-hidden="true" />
                <span>
                  {dsMeta.label}
                  {mode === "reference" ? " · Reference" : ""}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/notifications"
                aria-label="Notifications"
                title="Notifications"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-emerald-green/50 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  notifications
                </span>
              </Link>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Theme mode (${themePreference})`}
                title={`Theme: ${themePreference.toUpperCase()}`}
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-emerald-green/50 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {themeIcon}
                </span>
              </button>

              <Link
                to="/badges"
                title="Daily Streak & 50 Achievement Badges"
                className="inline-flex items-center gap-1 h-9 px-3 rounded-full bg-amber-warn/15 border border-amber-warn/40 text-amber-warn font-mono text-xs font-semibold hover:bg-amber-warn/25 transition-colors whitespace-nowrap"
              >
                <span aria-hidden="true">🔥</span>
                <span>{streakSummary.currentStreak}d</span>
              </Link>

              <Link
                to="/profile"
                title="Operator Profile & AI DP"
                className="inline-flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-emerald-green/50 transition-colors whitespace-nowrap"
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Profile Avatar" className="w-6 h-6 rounded-full object-cover" />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-emerald-green/20 text-emerald-green font-mono text-xs flex items-center justify-center">
                    {(user?.full_name || "R").slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="text-xs font-label max-w-[120px] truncate">{user?.full_name || "Profile"}</span>
              </Link>

              {authenticated ? (
                <Link
                  to="/logout"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-rose-alert/40 text-rose-alert font-label text-label-sm hover:bg-rose-alert/10 transition-colors whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">logout</span>
                  <span>Logout</span>
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-sm font-semibold hover:brightness-110 transition-all whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">login</span>
                  <span>Sign In</span>
                </Link>
              )}
            </div>
          </div>

          {/* Row 2: Environment Switcher & Quick Controls */}
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-light-outline-variant/45 dark:border-dark-outline-variant/55">
            <div
              role="tablist"
              aria-label="Environment switcher"
              className="inline-flex items-center p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-0.5"
            >
              {envTabs.map((tab) => {
                const active = activeSiteId === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setActiveSite(tab.id)}
                    className={`relative inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-label text-label-sm whitespace-nowrap transition-colors duration-state-change ${
                      active
                        ? "text-light-on-surface dark:text-dark-on-surface font-semibold"
                        : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="desktop-env-pill"
                        transition={{ type: "spring", stiffness: 400, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-emerald-green/30 shadow-sm"
                      />
                    )}
                    <span
                      className={`relative z-10 material-symbols-outlined text-[15px] ${
                        active ? "text-light-primary dark:text-dark-primary" : ""
                      }`}
                      aria-hidden="true"
                    >
                      {tab.icon}
                    </span>
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex items-center gap-2 h-8 px-3 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-emerald-green/50 transition-colors whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">search</span>
                <span>Jump to module</span>
                <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high">Ctrl+K</kbd>
              </button>

              <button
                type="button"
                onClick={() => setGuidedDemoOpen(true)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-cyan-accent/12 border border-cyan-accent/35 text-cyan-accent font-label text-label-sm hover:bg-cyan-accent/20 transition-colors whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">play_circle</span>
                <span>Start Guided Demo</span>
              </button>

              <button
                type="button"
                onClick={toggleDensity}
                aria-label="Toggle compact or comfortable density"
                title={`Density: ${density}`}
                className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-emerald-green/50 transition-colors"
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  {density === "compact" ? "density_small" : "density_medium"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void toggleDashboardFullscreen()}
                aria-label="Toggle fullscreen dashboard"
                title="Fullscreen mode"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-emerald-green/50 transition-colors"
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  {isFullscreen ? "fullscreen_exit" : "fullscreen"}
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Sticky Compact Header */}
        <header className="flex flex-col lg:hidden sticky top-0 z-20 backdrop-blur-xl bg-light-surface/90 dark:bg-dark-surface/90 border-b border-light-outline-variant/80 dark:border-dark-outline-variant/80 px-3.5 py-2.5 gap-2 shadow-[0_4px_20px_rgba(5,11,20,0.08)]">
          <div className="flex items-center justify-between gap-2">
            <Link to="/overview" className="flex items-center gap-2.5 min-w-0">
              <div className="rounded-xl bg-white px-2 py-1 border border-light-outline-variant/60 dark:border-white/10 shadow-sm shrink-0">
                <img src="/assets/ecosync-logo.png" alt="EcoSync Nexus Logo" className="h-6 w-auto object-contain" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-headline text-title-md font-bold leading-tight truncate">{heading}</span>
                <span className="font-label text-[10px] text-light-primary dark:text-emerald-green flex items-center gap-1 truncate">
                  <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${dsMeta.dot}`} aria-hidden="true" />
                  <span className="truncate">{activeSite?.name || "Suryanagar"} · {dsMeta.label}</span>
                </span>
              </div>
            </Link>

            <div className="flex items-center gap-1.5 shrink-0">
              <Link
                to="/badges"
                aria-label="Daily streak and badges"
                className="inline-flex items-center gap-1 h-9 px-2.5 rounded-full bg-amber-warn/15 border border-amber-warn/40 text-amber-warn font-mono text-[11px] font-semibold"
              >
                <span aria-hidden="true">🔥</span>
                <span>{streakSummary.currentStreak}d</span>
              </Link>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Open quick search"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant active:scale-95 transition-transform"
              >
                <span className="material-symbols-outlined text-[18px]">search</span>
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant active:scale-95 transition-transform"
              >
                <span className="material-symbols-outlined text-[18px]">{themeIcon}</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open all modules menu"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant active:scale-95 transition-transform"
              >
                <span className="material-symbols-outlined text-[18px]">menu</span>
              </button>
            </div>
          </div>

          {/* Mobile Environment Switcher Pills */}
          <div
            role="tablist"
            aria-label="Environment switcher mobile"
            className="grid grid-cols-3 p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-1"
          >
            {envTabs.map((tab) => {
              const active = activeSiteId === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveSite(tab.id)}
                  className={`relative inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-full font-label text-[11px] transition-colors ${
                    active
                      ? "text-light-on-surface dark:text-dark-on-surface font-semibold"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="mobile-env-pill"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-emerald-green/35 shadow-sm"
                    />
                  )}
                  <span className={`relative z-10 material-symbols-outlined text-[14px] ${active ? "text-light-primary dark:text-dark-primary" : ""}`} aria-hidden="true">
                    {tab.icon}
                  </span>
                  <span className="relative z-10 truncate">{tab.mobileLabel}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-3.5 py-4 lg:p-page-margin max-w-[1440px] w-full mx-auto flex flex-col gap-gutter-md lg:gap-gutter-lg">
          {children}
        </main>
      </div>

      {/* Mobile Fixed 5-Tab Bottom Navigation Dock */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 backdrop-blur-xl bg-light-surface-container-low/92 dark:bg-dark-surface-container-low/92 border-t border-light-outline-variant/80 dark:border-dark-outline-variant/80 px-2 pt-1.5 pb-safe grid grid-cols-5 gap-1 shadow-[0_-8px_24px_rgba(5,11,20,0.16)]"
      >
        {[
          { path: "/overview", label: "Home", icon: "home" },
          { path: "/analytics", label: "Analytics", icon: "monitoring" },
          { path: "/devices", label: "Devices", icon: "devices" },
          { path: "/nexus-ai", label: "Nexus AI", icon: "auto_awesome" },
          { path: "/profile", label: "Profile", icon: "person" },
        ].map((tab) => (
          <NavLink
            key={tab.path}
            to={tab.path}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center min-h-[48px] rounded-2xl gap-0.5 active:scale-95 transition-all ${
                isActive
                  ? "bg-emerald-green/14 text-light-primary dark:text-emerald-green font-semibold"
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className={`material-symbols-outlined text-[21px] ${isActive ? "icon-filled" : ""}`} aria-hidden="true">
                  {tab.icon}
                </span>
                <span className="font-label text-[10px] leading-tight">{tab.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Ctrl+K Global Search Palette */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 bg-black/65 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Global command search"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.96, y: -10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: -10 }}
              className="w-full max-w-xl rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
                <span className="material-symbols-outlined text-emerald-green">search</span>
                <input
                  autoFocus
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Jump to module, simulator, site, or action..."
                  className="flex-1 bg-transparent text-body-md focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="text-label-sm font-mono px-2 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container"
                >
                  ESC
                </button>
              </div>
              <div className="max-h-96 overflow-y-auto p-3 flex flex-col gap-3">
                {searchResults.matchedSites.length > 0 && (
                  <div>
                    <p className="px-2 pb-1 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Sites
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      {searchResults.matchedSites.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            void setActiveSite(s.id);
                            setSearchOpen(false);
                          }}
                          className="text-left px-3 py-2 rounded-lg bg-light-surface-container dark:bg-dark-surface-container hover:border-emerald-green/50 border border-transparent text-body-sm"
                        >
                          Switch → {s.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <p className="px-2 pb-1 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Modules ({searchResults.matchedRoutes.length})
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {searchResults.matchedRoutes.map((r) => (
                      <button
                        key={r.path}
                        type="button"
                        onClick={() => {
                          navigate(r.path);
                          setSearchOpen(false);
                        }}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-light-surface-container dark:bg-dark-surface-container hover:border-emerald-green/60 border border-transparent text-left text-body-sm"
                      >
                        <span className="material-symbols-outlined text-[18px] text-emerald-green">{r.icon}</span>
                        <span className="truncate font-medium">{r.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* All Modules Slide-Over Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex bg-black/60 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label="All EcoSync Nexus modules"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.div
              initial={{ x: -32 }}
              animate={{ x: 0 }}
              exit={{ x: -32 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="w-full max-w-md h-full overflow-y-auto bg-light-surface-container-low dark:bg-dark-surface-container-low border-r border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-headline text-headline-sm">All EcoSync Nexus Modules</h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {ALL_ROUTES.length} connected views · Active site: {activeSite?.name || activeSiteId}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close modules drawer"
                  className="w-10 h-10 rounded-full bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setGuidedDemoOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full bg-cyan-accent/15 border border-cyan-accent/40 text-cyan-accent font-label text-label-md"
              >
                <span className="material-symbols-outlined text-[18px]">play_circle</span>
                <span>Start Guided Demo (3m Tour)</span>
              </button>

              <div className="flex flex-col gap-3 p-3.5 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="Profile Avatar" className="w-9 h-9 rounded-full object-cover border border-emerald-green/50 shrink-0" />
                    ) : (
                      <span className="w-9 h-9 rounded-full bg-emerald-green/20 text-emerald-green font-mono text-xs flex items-center justify-center shrink-0">
                        {(user?.full_name || "R").slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <div className="flex flex-col min-w-0">
                      <span className="font-label text-label-sm truncate">
                        {authenticated && user ? user.full_name : "Exploring Demo Mode"}
                      </span>
                      <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {authenticated && user ? user.email : "Optional account sign-in"}
                      </span>
                    </div>
                  </div>
                  <Link
                    to="/badges"
                    onClick={() => setDrawerOpen(false)}
                    title="Daily Streak & 50 Achievement Badges"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-warn/15 border border-amber-warn/40 text-amber-warn font-mono text-xs shrink-0"
                  >
                    <span aria-hidden="true">🔥</span>
                    <span>{streakSummary.currentStreak}d</span>
                  </Link>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <Link
                    to="/welcome"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center justify-center py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
                  >
                    Welcome
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center justify-center py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
                  >
                    Profile
                  </Link>
                  {authenticated ? (
                    <Link
                      to="/logout"
                      onClick={() => setDrawerOpen(false)}
                      className="flex items-center justify-center py-2 rounded-full border border-rose-alert/40 text-rose-alert font-label text-label-sm"
                    >
                      Logout
                    </Link>
                  ) : (
                    <Link
                      to="/login"
                      onClick={() => setDrawerOpen(false)}
                      className="flex items-center justify-center py-2 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-sm font-semibold"
                    >
                      Sign In
                    </Link>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container">
                <span className="font-label text-label-sm">Simulation Mode</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setMode("live")}
                    className={`px-3 py-1 rounded-full text-label-sm ${mode === "live" ? "bg-emerald-green text-on-emerald-green" : "text-dark-on-surface-variant"}`}
                  >
                    Live
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("reference")}
                    className={`px-3 py-1 rounded-full text-label-sm ${mode === "reference" ? "bg-emerald-green text-on-emerald-green" : "text-dark-on-surface-variant"}`}
                  >
                    Reference
                  </button>
                </div>
              </div>

              {groupedRoutes.map((grp) => (
                <div key={grp.key} className="flex flex-col gap-2">
                  <h3 className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {grp.heading}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {ALL_ROUTES.filter((r) => r.group === grp.key).map((route) => (
                      <Link
                        key={route.path}
                        to={route.path}
                        onClick={() => setDrawerOpen(false)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-label-md border ${
                          location.pathname === route.path
                            ? "bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border-emerald-green/40"
                            : "bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant hover:border-emerald-green/40"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          {route.icon}
                        </span>
                        <span className="truncate">{route.label}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Nexus AI Copilot & 3-Minute Guided Hackathon Presentation */}
      <NexusCopilotFloat />
      <GuidedDemoOverlay />
    </div>
  );
};
