import React, { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { useEcoSync } from "../context/EcoSyncContext";
import { ALL_ROUTES, DESKTOP_RAIL_PRIMARY } from "../lib/routes";

interface LayoutShellProps {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({ title, subtitle, children }) => {
  const { activeSiteId, activeSite, snapshot, theme, mode, isPreviewFallback, setActiveSite, toggleTheme, setMode } = useEcoSync();
  const { authenticated, user } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  const currentMeta = ALL_ROUTES.find((r) => location.pathname === r.path);
  const heading = title || (location.pathname === "/overview" ? "Command Overview" : currentMeta?.label || "EcoSync Nexus");
  const sub =
    subtitle ||
    (activeSite
      ? `${activeSite.name} · ${snapshot?.online_devices_count ?? 16} IoT Nodes Online`
      : "Suryanagar Community · 16 IoT Nodes Online");

  const envTabs = [
    { id: "home", label: "Smart Home", mobileLabel: "Home", icon: "home" },
    { id: "office", label: "Commercial", mobileLabel: "Commercial", icon: "apartment" },
    { id: "microgrid", label: "Microgrid", mobileLabel: "Microgrid", icon: "hub" },
  ];

  const groupedRoutes = [
    { key: "primary", heading: "Core Platform" },
    { key: "energy", heading: "Energy & Markets" },
    { key: "operations", heading: "Devices & Operations" },
    { key: "ai", heading: "Nexus AI & Goals" },
    { key: "account", heading: "Admin & Account" },
  ] as const;

  return (
    <div className="min-h-screen flex bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Persistent Desktop Left Navigation Rail (Matches Stitch 240px Rail) */}
      <aside className="hidden lg:flex w-60 shrink-0 min-h-screen sticky top-0 max-h-screen overflow-y-auto border-r border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex-col justify-between p-gutter-md">
        <div className="flex flex-col gap-gutter-lg">
          <Link
            to="/overview"
            className="flex items-center gap-gutter-sm p-gutter-xs rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
          >
            <div className="rounded-md bg-light-surface-container-low px-2 py-1 border border-light-outline-variant dark:border-dark-outline-variant shrink-0">
              <img src="/assets/ecosync-logo.png" alt="EcoSync Nexus Logo" className="h-8 w-auto object-contain" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface leading-tight truncate">
                EcoSync Nexus
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Energy OS v4.2
              </span>
            </div>
          </Link>

          <nav aria-label="Primary desktop navigation" className="flex flex-col gap-1">
            {DESKTOP_RAIL_PRIMARY.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-full font-label text-label-md transition-colors duration-state-change ${
                    isActive
                      ? "bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`material-symbols-outlined text-[18px] ${isActive ? "icon-filled" : ""}`}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            ))}

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="mt-1 flex items-center justify-between gap-gutter-sm px-gutter-md py-2.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container font-label text-label-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant"
            >
              <span className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  apps
                </span>
                <span>All 31 Modules</span>
              </span>
              <span className="font-mono text-mono-sm text-emerald-green">31</span>
            </button>
          </nav>
        </div>

        <div className="flex flex-col gap-2 mt-4">
          <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                Grid Sync Active
              </span>
              <span
                role="status"
                aria-label="Grid sync active"
                className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-green"
              />
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Intelligent Energy. Connected Everywhere.
            </p>
          </div>

          <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm truncate">
                {authenticated && user ? user.full_name : "Demo Guest"}
              </span>
              <span className={`text-[11px] font-mono px-2 py-0.5 rounded-full ${authenticated ? "bg-emerald-green/15 text-emerald-green" : "bg-sky-blue/15 text-sky-blue"}`}>
                {authenticated ? "Signed In" : "Demo"}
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
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col pb-24 lg:pb-0">
        {/* Desktop Sticky Header */}
        <header className="hidden lg:flex sticky top-0 z-20 backdrop-blur-md bg-light-surface/85 dark:bg-dark-surface/85 border-b border-light-outline-variant dark:border-dark-outline-variant px-page-margin py-gutter-md flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <div>
              <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {heading}
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {sub}
              </p>
            </div>
            <span
              role="status"
              className="inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-light-primary dark:bg-dark-primary" aria-hidden="true" />
              <span>
                Demonstration Data
                {isPreviewFallback ? " · Static JSON Preview" : mode === "reference" ? " · Reference" : ""}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <div
              role="tablist"
              aria-label="Environment switcher"
              className="inline-flex items-center p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-1"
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
                    className={`inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full font-label text-label-md transition-colors duration-state-change ${
                      active
                        ? "bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface"
                        : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[16px] ${
                        active ? "text-light-primary dark:text-dark-primary" : ""
                      }`}
                      aria-hidden="true"
                    >
                      {tab.icon}
                    </span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <Link
              to="/notifications"
              aria-label="Notifications"
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                notifications
              </span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light and dark theme"
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {theme === "dark" ? "light_mode" : "dark_mode"}
              </span>
            </button>

            {authenticated ? (
              <Link
                to="/logout"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-rose-alert/40 text-rose-alert font-label text-label-sm hover:bg-rose-alert/10 whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">logout</span>
                <span>Logout</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-sm hover:brightness-110 whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">login</span>
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </header>

        {/* Mobile Sticky Compact Header (Matches Stitch Mobile Home) */}
        <header className="flex lg:hidden sticky top-0 z-20 backdrop-blur-md bg-light-surface/85 dark:bg-dark-surface/85 border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm items-center justify-between gap-gutter-sm">
          <Link to="/overview" className="flex items-center gap-gutter-sm min-w-0">
            <div className="rounded-md bg-light-surface-container-low px-2 py-1 border border-light-outline-variant dark:border-dark-outline-variant shrink-0">
              <img src="/assets/ecosync-logo.png" alt="EcoSync Nexus Logo" className="h-7 w-auto object-contain" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface leading-tight truncate">
                EcoSync Nexus
              </span>
              <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                Demonstration Data
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open all modules menu"
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                menu
              </span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light and dark theme"
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {theme === "dark" ? "light_mode" : "dark_mode"}
              </span>
            </button>
          </div>
        </header>

        {/* Mobile Environment Switcher Pills */}
        <div className="lg:hidden px-gutter-md pt-gutter-md">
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
                  className={`inline-flex items-center justify-center gap-1 py-2 px-2 rounded-full font-label text-label-sm ${
                    active
                      ? "bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[15px] ${
                      active ? "text-light-primary dark:text-dark-primary" : ""
                    }`}
                    aria-hidden="true"
                  >
                    {tab.icon}
                  </span>
                  <span className="truncate">{tab.mobileLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Viewport */}
        <main className="flex-1 p-gutter-md lg:p-page-margin max-w-[1440px] w-full mx-auto flex flex-col gap-gutter-md lg:gap-gutter-lg">
          {children}
        </main>
      </div>

      {/* Mobile Fixed 5-Tab Bottom Navigation Dock (Matches Stitch Mobile Home) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 backdrop-blur-md bg-light-surface-container-low/90 dark:bg-dark-surface-container-low/90 border-t border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm pt-2 pb-safe grid grid-cols-5 gap-1"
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
              `flex flex-col items-center justify-center min-h-[44px] gap-0.5 ${
                isActive
                  ? "text-light-primary dark:text-dark-primary"
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`material-symbols-outlined text-[22px] ${isActive ? "icon-filled" : ""}`}
                  aria-hidden="true"
                >
                  {tab.icon}
                </span>
                <span className="font-label text-label-sm">{tab.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* All 31 Modules Slide-Over Drawer */}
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
                  31 connected views · Active site: {activeSite?.name || activeSiteId}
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

            <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container">
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-sm truncate">
                  {authenticated && user ? `${user.full_name} (${user.email})` : "Exploring Demo Mode"}
                </span>
                <span className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {authenticated ? "Authenticated session active" : "Optional account sign-in"}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Link
                  to="/welcome"
                  onClick={() => setDrawerOpen(false)}
                  className="px-3 py-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
                >
                  Welcome
                </Link>
                {authenticated ? (
                  <Link
                    to="/logout"
                    onClick={() => setDrawerOpen(false)}
                    className="px-3 py-1.5 rounded-full border border-rose-alert/40 text-rose-alert font-label text-label-sm"
                  >
                    Logout
                  </Link>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setDrawerOpen(false)}
                    className="px-3 py-1.5 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-sm"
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
                  className={`px-3 py-1 rounded-full text-label-sm ${
                    mode === "live" ? "bg-emerald-green text-on-emerald-green" : "text-dark-on-surface-variant"
                  }`}
                >
                  Live
                </button>
                <button
                  type="button"
                  onClick={() => setMode("reference")}
                  className={`px-3 py-1 rounded-full text-label-sm ${
                    mode === "reference" ? "bg-emerald-green text-on-emerald-green" : "text-dark-on-surface-variant"
                  }`}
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
    </div>
  );
};
