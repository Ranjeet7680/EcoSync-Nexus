import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  apiFetch,
  getDataSourceMode,
  getWsTelemetryUrl,
  setApiRole,
  setDataSourceMode,
  subscribeDataSource,
  type DataSourceMode,
} from "../lib/api";
import type { AppStateData, PowerSnapshot, SiteItem } from "../types/api";

interface ToastItem {
  id: number;
  message: string;
  tone: "success" | "error" | "info";
}

export interface DemoJsonSite {
  site_id: string;
  site_name: string;
  environment: string;
  timezone: string;
  currency: string;
  pv_capacity_kw: number;
  battery_capacity_kwh: number;
  battery_limit_kw: number;
  battery_reserve_pct: number;
  snapshot: {
    load_kw: number;
    solar_kw: number;
    battery_soc_pct: number;
    battery_charge_kw: number;
    battery_discharge_kw: number;
    grid_import_kw: number;
    grid_export_kw: number;
    connected_count: number;
    device_count: number;
  };
  summary: {
    grid_independence_last_30d_pct: number;
    december_cost_through_23_inr: number;
    december_run_rate_estimate_inr: number;
    baseline_holdout_mae_kw: number;
  };
  devices: {
    device_id: string;
    device_name: string;
    zone: string;
    role: string;
    controllable: boolean;
    online: boolean;
    snapshot_kw: number;
  }[];
  previous_day_hourly: {
    ts_utc: string;
    local_hour: string;
    load_kw: number;
    solar_kw: number;
    grid_import_kw: number;
    grid_export_kw: number;
    battery_soc_end_pct: number;
  }[];
  forecast_hourly: { ts_utc: string; local_hour: string; load_kw: number; solar_kw: number; method: string }[];
  daily: {
    local_date: string;
    load_kwh: number;
    solar_kwh: number;
    imported_kwh: number;
    exported_kwh: number;
    import_cost_inr: number;
    peak_load_kw: number;
    grid_independence_pct: number;
  }[];
}

export interface DemoJsonRoot {
  default_site_id: string;
  reference_time_utc: string;
  sites: DemoJsonSite[];
}

export type ThemePreference = "dark" | "light" | "auto";
export type DensityMode = "comfortable" | "compact";

interface EcoSyncContextValue {
  appState: AppStateData | undefined;
  sites: SiteItem[];
  activeSiteId: string;
  activeSite: SiteItem | undefined;
  snapshot: PowerSnapshot | undefined;
  theme: "dark" | "light";
  themePreference: ThemePreference;
  density: DensityMode;
  sidebarCollapsed: boolean;
  dataSource: DataSourceMode;
  guidedDemoOpen: boolean;
  language: "en" | "hi";
  mode: "live" | "reference";
  isPreviewFallback: boolean;
  demoJson: DemoJsonRoot | undefined;
  lastUpdatedUtc: string;
  setActiveSite: (siteId: string) => Promise<void>;
  toggleTheme: () => Promise<void>;
  setThemePreference: (pref: ThemePreference) => Promise<void>;
  toggleDensity: () => void;
  toggleSidebar: () => void;
  setGuidedDemoOpen: (open: boolean) => void;
  setLanguage: (lang: "en" | "hi") => Promise<void>;
  setMode: (mode: "live" | "reference") => Promise<void>;
  updateState: (patch: Partial<AppStateData>) => Promise<void>;
  refreshAll: () => void;
  pushToast: (message: string, tone?: "success" | "error" | "info") => void;
}

const EcoSyncContext = createContext<EcoSyncContextValue | null>(null);

function normalizeSiteId(id: string | null): string | null {
  if (!id) return null;
  if (id === "commercial") return "office";
  return ["microgrid", "home", "office"].includes(id) ? id : null;
}

export const EcoSyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const qc = useQueryClient();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [previewSiteId, setPreviewSiteId] = useState<string>("microgrid");
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(
    () => (localStorage.getItem("ecosync-theme-pref") as ThemePreference) || "dark",
  );
  const [systemDark, setSystemDark] = useState<boolean>(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const [density, setDensity] = useState<DensityMode>(
    () => (localStorage.getItem("ecosync-density") as DensityMode) || "comfortable",
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    () => localStorage.getItem("ecosync-sidebar-collapsed") === "true",
  );
  const [dataSource, setDataSource] = useState<DataSourceMode>(() => getDataSourceMode());
  const [guidedDemoOpen, setGuidedDemoOpen] = useState(false);
  const [lastUpdatedUtc, setLastUpdatedUtc] = useState<string>(() => new Date().toISOString());

  useEffect(() => {
    const unsub = subscribeDataSource(setDataSource);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSys = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onSys);
    return () => {
      unsub();
      mq.removeEventListener("change", onSys);
    };
  }, []);

  const pushToast = useCallback((message: string, tone: "success" | "error" | "info" = "info") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const stateQuery = useQuery({
    queryKey: ["app-state"],
    queryFn: () => apiFetch<AppStateData>("/api/state"),
    retry: 1,
  });

  const sitesQuery = useQuery({
    queryKey: ["sites"],
    queryFn: () => apiFetch<SiteItem[]>("/api/sites"),
    retry: 1,
  });

  const isPreviewFallback = stateQuery.isError || sitesQuery.isError;
  const demoJsonQuery = useQuery({
    queryKey: ["static-demo-json"],
    queryFn: async () => {
      const r = await fetch("/data/demo/EcoSync_Nexus_Demo.json");
      if (!r.ok) throw new Error("Failed to load static demo JSON");
      setDataSourceMode("bundled-json");
      return (await r.json()) as DemoJsonRoot;
    },
    staleTime: 60_000,
  });

  const [bootOverride] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const urlSite = normalizeSiteId(params.get("site"));
    const urlMode = params.get("mode");
    return {
      site: urlSite,
      mode: urlMode === "reference" || urlMode === "live" ? (urlMode as "live" | "reference") : null,
    };
  });

  const syncedParamsRef = React.useRef(false);
  useEffect(() => {
    if (syncedParamsRef.current || !stateQuery.data) return;
    syncedParamsRef.current = true;
    const patch: Partial<AppStateData> = {};
    if (bootOverride.site && bootOverride.site !== stateQuery.data.active_site_id) {
      patch.active_site_id = bootOverride.site;
    } else if (!bootOverride.site) {
      const savedSite = normalizeSiteId(localStorage.getItem("ecosync-active-site"));
      if (savedSite && savedSite !== stateQuery.data.active_site_id) {
        patch.active_site_id = savedSite;
      }
    }
    if (bootOverride.mode && bootOverride.mode !== stateQuery.data.mode) {
      patch.mode = bootOverride.mode;
    }
    if (Object.keys(patch).length > 0) {
      apiFetch<AppStateData>("/api/state", { method: "PATCH", body: JSON.stringify(patch) }).then(() => {
        qc.invalidateQueries();
      });
    }
  }, [stateQuery.data, qc, bootOverride]);

  const activeSiteId = isPreviewFallback
    ? bootOverride.site || previewSiteId
    : bootOverride.site || stateQuery.data?.active_site_id || normalizeSiteId(localStorage.getItem("ecosync-active-site")) || "microgrid";

  const theme: "dark" | "light" =
    themePreference === "auto"
      ? systemDark
        ? "dark"
        : "light"
      : themePreference;

  const language = stateQuery.data?.language || "en";
  const mode = bootOverride.mode || stateQuery.data?.mode || "live";

  useEffect(() => {
    if (stateQuery.data?.active_role) {
      setApiRole(stateQuery.data.active_role);
    }
  }, [stateQuery.data?.active_role]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("ecosync-theme", theme);
    localStorage.setItem("ecosync-theme-pref", themePreference);
  }, [theme, themePreference]);

  useEffect(() => {
    document.documentElement.classList.toggle("density-compact", density === "compact");
    localStorage.setItem("ecosync-density", density);
  }, [density]);

  const snapshotQuery = useQuery({
    queryKey: ["snapshot", activeSiteId, mode, stateQuery.data?.display_currency],
    queryFn: async () => {
      const snap = await apiFetch<PowerSnapshot>(`/api/sites/${activeSiteId}/snapshot`);
      setLastUpdatedUtc(new Date().toISOString());
      return snap;
    },
    enabled: Boolean(activeSiteId) && !isPreviewFallback,
    retry: 1,
  });

  useEffect(() => {
    if (!activeSiteId || isPreviewFallback) return;
    const isLocalHost =
      window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost";
    if (!isLocalHost && !import.meta.env.VITE_WS_URL) return;

    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(getWsTelemetryUrl(activeSiteId));
      ws.onmessage = (evt) => {
        try {
          const snap = JSON.parse(evt.data) as PowerSnapshot;
          if (snap.site_id === activeSiteId) {
            setDataSourceMode("websocket");
            setLastUpdatedUtc(new Date().toISOString());
            qc.setQueryData(["snapshot", activeSiteId, mode, stateQuery.data?.display_currency], snap);
          }
        } catch {
          // ignore malformed frames
        }
      };
    } catch {
      // fallback to polling
    }
    return () => {
      if (ws && ws.readyState < 2) ws.close();
    };
  }, [activeSiteId, mode, isPreviewFallback, stateQuery.data?.display_currency, qc]);

  const updateState = useCallback(
    async (patch: Partial<AppStateData>) => {
      if (isPreviewFallback) {
        if (patch.active_site_id) setPreviewSiteId(patch.active_site_id);
        if (patch.theme) setThemePreferenceState(patch.theme);
        return;
      }
      await apiFetch<AppStateData>("/api/state", {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      await qc.invalidateQueries();
    },
    [qc, isPreviewFallback],
  );

  const setActiveSite = useCallback(
    async (siteId: string) => {
      const cleanId = normalizeSiteId(siteId) || siteId;
      localStorage.setItem("ecosync-active-site", cleanId);
      setPreviewSiteId(cleanId);
      await updateState({ active_site_id: cleanId });
    },
    [updateState],
  );

  const setThemePreference = useCallback(
    async (pref: ThemePreference) => {
      setThemePreferenceState(pref);
      const resolved = pref === "auto" ? (systemDark ? "dark" : "light") : pref;
      await updateState({ theme: resolved });
    },
    [systemDark, updateState],
  );

  const toggleTheme = useCallback(async () => {
    const next: ThemePreference = themePreference === "dark" ? "light" : themePreference === "light" ? "auto" : "dark";
    await setThemePreference(next);
  }, [themePreference, setThemePreference]);

  const toggleDensity = useCallback(() => {
    setDensity((d) => (d === "comfortable" ? "compact" : "comfortable"));
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((c) => {
      const next = !c;
      localStorage.setItem("ecosync-sidebar-collapsed", String(next));
      return next;
    });
  }, []);

  const setLanguage = useCallback(async (lang: "en" | "hi") => updateState({ language: lang }), [updateState]);
  const setMode = useCallback(async (nextMode: "live" | "reference") => updateState({ mode: nextMode }), [updateState]);
  const refreshAll = useCallback(() => {
    setLastUpdatedUtc(new Date().toISOString());
    qc.invalidateQueries();
  }, [qc]);

  const previewSites: SiteItem[] = (demoJsonQuery.data?.sites || []).map((s) => ({
    id: s.site_id,
    name: s.site_name,
    subtitle: `${s.environment} · ${s.snapshot.connected_count} IoT Nodes Online`,
    site_type: s.site_id === "office" ? "commercial" : (s.site_id as "home" | "microgrid"),
    timezone: s.timezone,
    currency: s.currency,
    solar_capacity_kw: s.pv_capacity_kw,
    battery_capacity_kwh: s.battery_capacity_kwh,
    battery_soc_pct: s.snapshot.battery_soc_pct,
    battery_reserve_pct: s.battery_reserve_pct,
    battery_max_rate_kw: s.battery_limit_kw,
    feeder_limit_kw: s.pv_capacity_kw * 1.4,
    grid_emission_factor_kg_per_kwh: 0.71,
    location_label: "Bengaluru, IN",
    area_sqm: 500,
    snapshot: {
      site_id: s.site_id,
      mode: "reference",
      timestamp_utc: demoJsonQuery.data?.reference_time_utc || "2026-12-24T06:30:00Z",
      local_time_str: "2026-12-24 12:00 IST",
      timezone: s.timezone,
      currency: s.currency,
      currency_symbol: "₹",
      solar_kw: s.snapshot.solar_kw,
      wind_kw: 0,
      wind_speed_ms: 5.4,
      ev_load_kw: 0,
      building_load_kw: s.snapshot.load_kw,
      battery_charge_kw: s.snapshot.battery_charge_kw,
      battery_discharge_kw: s.snapshot.battery_discharge_kw,
      grid_import_kw: s.snapshot.grid_import_kw,
      grid_export_kw: s.snapshot.grid_export_kw,
      conversion_loss_kw: 0,
      power_balance_error_kw: 0,
      battery_soc_pct: s.snapshot.battery_soc_pct,
      battery_stored_kwh: Number(((s.snapshot.battery_soc_pct / 100) * s.battery_capacity_kwh).toFixed(2)),
      battery_reserve_pct: s.battery_reserve_pct,
      grid_independence_pct: s.summary.grid_independence_last_30d_pct,
      grid_independence_period_label: "Last 30 complete days",
      est_monthly_bill: s.summary.december_run_rate_estimate_inr,
      ai_arbitrage_saved: 0,
      carbon_saved_kg: 0,
      online_devices_count: s.snapshot.connected_count,
      total_devices_count: s.snapshot.device_count,
      unavailable_devices_count: 0,
      active_tariff_rate: 7.0,
    },
  }));

  const sites = isPreviewFallback ? previewSites : sitesQuery.data || [];
  const activeSite = sites.find((s) => s.id === activeSiteId) || sites[0];
  const snapshot = isPreviewFallback ? activeSite?.snapshot : snapshotQuery.data;

  return (
    <EcoSyncContext.Provider
      value={{
        appState: stateQuery.data,
        sites,
        activeSiteId,
        activeSite,
        snapshot,
        theme,
        themePreference,
        density,
        sidebarCollapsed,
        dataSource,
        guidedDemoOpen,
        language,
        mode,
        isPreviewFallback,
        demoJson: demoJsonQuery.data,
        lastUpdatedUtc,
        setActiveSite,
        toggleTheme,
        setThemePreference,
        toggleDensity,
        toggleSidebar,
        setGuidedDemoOpen,
        setLanguage,
        setMode,
        updateState,
        refreshAll,
        pushToast,
      }}
    >
      {children}
      {toasts.length > 0 && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`px-4 py-2.5 rounded-xl border text-body-sm shadow-lg backdrop-blur-md ${
                t.tone === "error"
                  ? "bg-error/15 border-error/40 text-error"
                  : t.tone === "success"
                    ? "bg-dark-primary-container/90 border-emerald-green/40 text-dark-on-primary-container"
                    : "bg-dark-surface-container-high/95 border-dark-outline-variant text-dark-on-surface"
              }`}
            >
              {t.message}
            </div>
          ))}
        </div>
      )}
    </EcoSyncContext.Provider>
  );
};

export function useEcoSync(): EcoSyncContextValue {
  const ctx = useContext(EcoSyncContext);
  if (!ctx) throw new Error("useEcoSync must be used inside EcoSyncProvider");
  return ctx;
}
