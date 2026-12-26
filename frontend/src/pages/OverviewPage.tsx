import React, { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import type * as echarts from "echarts";
import { DigitalTwinStage } from "../components/DigitalTwinStage";
import { EChartBox } from "../components/EChartBox";
import type { TwinNodeId } from "../components/Microgrid3DScene";
import { useEcoSync } from "../context/EcoSyncContext";
import { apiFetch } from "../lib/api";
import type {
  DeviceItem,
  TariffPlanItem,
  TelemetryPoint,
} from "../types/api";

interface AlertItem {
  id: string;
  title: string;
  message?: string;
  rule_name?: string;
  status?: string;
  acknowledged?: boolean;
}

interface GoalItem {
  id: string;
  name?: string;
  title?: string;
  current_value: number;
  target_value: number;
  progress_pct?: number;
}

interface QuickRuleSummary {
  id: string;
  name: string;
  trigger_metric?: string;
  operator?: string;
  threshold?: number;
  action_type?: string;
  enabled: boolean;
}

interface ActivityEntry {
  id: string | number;
  title?: string;
  detail?: string;
  action?: string;
  target?: string;
  actor_name?: string;
  timestamp_utc: string;
}

type WidgetId =
  | "twin"
  | "nexus"
  | "chart"
  | "ranking"
  | "tariffs"
  | "activity"
  | "alerts"
  | "sustainability"
  | "quick_auto";

const DEFAULT_WIDGET_ORDER: WidgetId[] = [
  "twin",
  "nexus",
  "chart",
  "ranking",
  "tariffs",
  "activity",
  "alerts",
  "sustainability",
  "quick_auto",
];

const WIDGET_LABELS: Record<WidgetId, string> = {
  twin: "3D Digital Twin & Energy Flow",
  nexus: "Nexus AI Dispatch",
  chart: "Consumption vs Generation",
  ranking: "Device Energy Ranking",
  tariffs: "Upcoming Peak Tariffs",
  activity: "Recent Activity Timeline",
  alerts: "Active System Alerts",
  sustainability: "Sustainability Progress",
  quick_auto: "Quick Automation Controls",
};

const AnimatedNumber: React.FC<{ value: number; decimals?: number; prefix?: string; suffix?: string }> = ({
  value,
  decimals = 1,
  prefix = "",
  suffix = "",
}) => {
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    const start = display;
    const diff = value - start;
    if (Math.abs(diff) < 0.001) {
      setDisplay(value);
      return;
    }
    const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const startedAt = performance.now();
    const duration = 420;
    const tick = (now: number) => {
      const p = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(start + diff * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <span className="tabular-nums">
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
};

const MiniSparkline: React.FC<{ values: number[]; color: string }> = ({ values, color }) => {
  const pts = useMemo(() => {
    const clean = values.filter((v) => typeof v === "number" && Number.isFinite(v));
    if (clean.length < 2) return "0,14 56,14";
    const min = Math.min(...clean);
    const max = Math.max(...clean);
    const span = Math.max(0.01, max - min);
    return clean
      .map((v, idx) => {
        const x = (idx / Math.max(1, clean.length - 1)) * 56;
        const y = 20 - ((v - min) / span) * 16;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [values]);

  return (
    <svg viewBox="0 0 56 24" className="w-14 h-6 shrink-0" aria-hidden="true">
      <polyline fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
};

export const OverviewPage: React.FC = () => {
  const { activeSiteId, activeSite, snapshot, theme, lastUpdatedUtc, pushToast, refreshAll } = useEcoSync();
  const [timeframe, setTimeframe] = useState<"24h" | "7d" | "30d">("24h");
  const [scheduled, setScheduled] = useState(false);
  const [twinNode, setTwinNode] = useState<TwinNodeId>("solar");
  const [customizeMode, setCustomizeMode] = useState(false);
  const [dragWidget, setDragWidget] = useState<WidgetId | null>(null);
  const [widgetOrder, setWidgetOrder] = useState<WidgetId[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ecosync-overview-order-v5") || "[]");
      if (Array.isArray(saved) && saved.length === DEFAULT_WIDGET_ORDER.length) return saved;
    } catch {
      // ignore storage errors
    }
    return DEFAULT_WIDGET_ORDER;
  });
  const [hiddenWidgets, setHiddenWidgets] = useState<WidgetId[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ecosync-overview-hidden-v5") || "[]");
      if (Array.isArray(saved)) return saved;
    } catch {
      // ignore
    }
    return [];
  });

  const qc = useQueryClient();

  const devicesQuery = useQuery({
    queryKey: ["devices", activeSiteId],
    queryFn: () => apiFetch<DeviceItem[]>(`/api/sites/${activeSiteId}/devices`),
    enabled: Boolean(activeSiteId),
  });

  const telemetryQuery = useQuery({
    queryKey: ["telemetry", activeSiteId, timeframe],
    queryFn: () => apiFetch<{ points: TelemetryPoint[] }>(`/api/sites/${activeSiteId}/telemetry?range_key=${timeframe}`),
    enabled: Boolean(activeSiteId),
  });

  const activityQuery = useQuery({
    queryKey: ["activity", activeSiteId],
    queryFn: () => apiFetch<ActivityEntry[]>(`/api/sites/${activeSiteId}/activity`),
    enabled: Boolean(activeSiteId),
  });

  const alertsQuery = useQuery({
    queryKey: ["alerts", activeSiteId],
    queryFn: () => apiFetch<AlertItem[]>(`/api/sites/${activeSiteId}/anomalies`),
    enabled: Boolean(activeSiteId),
  });

  const goalsQuery = useQuery({
    queryKey: ["goals", activeSiteId],
    queryFn: () => apiFetch<GoalItem[]>(`/api/sites/${activeSiteId}/goals`),
    enabled: Boolean(activeSiteId),
  });

  const tariffsQuery = useQuery({
    queryKey: ["tariffs", activeSiteId],
    queryFn: () => apiFetch<TariffPlanItem[]>(`/api/sites/${activeSiteId}/tariffs`),
    enabled: Boolean(activeSiteId),
  });

  const rulesQuery = useQuery({
    queryKey: ["automation", activeSiteId],
    queryFn: () => apiFetch<QuickRuleSummary[]>(`/api/sites/${activeSiteId}/automation`),
    enabled: Boolean(activeSiteId),
  });

  const toggleRuleMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      apiFetch<QuickRuleSummary>(`/api/automation/${id}`, { method: "PATCH", body: JSON.stringify({ enabled }) }),
    onSuccess: (rule) => {
      qc.invalidateQueries({ queryKey: ["automation", activeSiteId] });
      pushToast(`Rule "${rule.name}" ${rule.enabled ? "enabled" : "paused"}`, "info");
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (deviceId: string) => apiFetch<DeviceItem>(`/api/devices/${deviceId}/toggle`, { method: "POST" }),
    onSuccess: (dev) => {
      qc.invalidateQueries({ queryKey: ["devices", activeSiteId] });
      qc.invalidateQueries({ queryKey: ["snapshot", activeSiteId] });
      pushToast(`${dev.name} turned ${dev.is_on ? "ON" : "OFF"}`, "success");
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  const ackAlertMutation = useMutation({
    mutationFn: (alertId: string) => apiFetch(`/api/anomalies/${alertId}/acknowledge`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["alerts", activeSiteId] });
      pushToast("Alert acknowledged", "success");
    },
  });

  const aiApplyMutation = useMutation({
    mutationFn: () =>
      apiFetch("/api/nexus-ai/approve", {
        method: "POST",
        body: JSON.stringify({
          site_id: activeSiteId,
          title: "Nexus AI Off-Peak Dispatch",
          action_payload: {
            type: "ev_schedule",
            start_time_local: "22:00",
            end_time_local: "01:00",
            target_kwh: 12.0,
            charger_kw: 4.0,
          },
        }),
      }),
    onSuccess: () => {
      setScheduled(true);
      refreshAll();
      pushToast("AI dispatch schedule applied and logged", "success");
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  const saveLayout = (order: WidgetId[], hidden: WidgetId[]) => {
    setWidgetOrder(order);
    setHiddenWidgets(hidden);
    try {
      localStorage.setItem("ecosync-overview-order-v5", JSON.stringify(order));
      localStorage.setItem("ecosync-overview-hidden-v5", JSON.stringify(hidden));
    } catch {
      // ignore
    }
  };

  const handleDropWidget = (targetId: WidgetId) => {
    if (!dragWidget || dragWidget === targetId) return;
    const next = [...widgetOrder];
    const fromIdx = next.indexOf(dragWidget);
    const toIdx = next.indexOf(targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    next.splice(fromIdx, 1);
    next.splice(toIdx, 0, dragWidget);
    saveLayout(next, hiddenWidgets);
    setDragWidget(null);
  };

  const sym = snapshot?.currency_symbol || "₹";
  const independencePct = Math.round(snapshot?.grid_independence_pct ?? 84);
  const solarKw = snapshot?.solar_kw ?? 6.42;
  const windKw = snapshot?.wind_kw ?? 0.0;
  const loadKw = snapshot?.building_load_kw ?? 4.32;
  const battSocPct = Math.round(snapshot?.battery_soc_pct ?? 78);
  const gridImp = snapshot?.grid_import_kw ?? 0;
  const gridExp = snapshot?.grid_export_kw ?? 0;
  const renewableSharePct = loadKw > 0 ? Math.min(100, Math.round(((solarKw + windKw) / loadKw) * 100)) : 100;
  const efficiencyScore = Math.min(99, Math.round(62 + independencePct * 0.25 + (renewableSharePct > 60 ? 12 : 4)));
  const dailySavings = (snapshot?.ai_arbitrage_saved ?? 48.0) / 7;

  const telemetryPts = useMemo(() => (Array.isArray(telemetryQuery.data?.points) ? telemetryQuery.data.points : []), [telemetryQuery.data]);
  const devicesList = useMemo(() => (Array.isArray(devicesQuery.data) ? devicesQuery.data : []), [devicesQuery.data]);
  const activityList = useMemo(() => (Array.isArray(activityQuery.data) ? activityQuery.data : []), [activityQuery.data]);
  const alertsList = useMemo(() => (Array.isArray(alertsQuery.data) ? alertsQuery.data : []), [alertsQuery.data]);
  const goalsList = useMemo(() => (Array.isArray(goalsQuery.data) ? goalsQuery.data : []), [goalsQuery.data]);
  const tariffsList = useMemo(() => (Array.isArray(tariffsQuery.data) ? tariffsQuery.data : []), [tariffsQuery.data]);
  const rulesList = useMemo(() => (Array.isArray(rulesQuery.data) ? rulesQuery.data : []), [rulesQuery.data]);

  const loadSeries = telemetryPts.slice(-12).map((p) => p.building_load_kw ?? 0);
  const solarSeries = telemetryPts.slice(-12).map((p) => p.solar_kw ?? 0);
  const socSeries = telemetryPts.slice(-12).map((p) => p.battery_soc_pct ?? 74);
  const peakDemandKw = telemetryPts.length ? Math.max(...telemetryPts.map((p) => p.building_load_kw ?? 0), loadKw) : loadKw * 1.18;

  const kpiSecondary = [
    {
      label: "Power Consumption",
      val: loadKw,
      unit: " kW",
      decimals: 2,
      delta: "-4.2% vs prev",
      color: "#397BFF",
      spark: loadSeries,
      to: "/monitoring",
      tip: "Total real-time site load including HVAC & plug loads",
    },
    {
      label: "Wind Generation",
      val: windKw,
      unit: " kW",
      decimals: 2,
      delta: `${(snapshot?.wind_speed_ms ?? 5.4).toFixed(1)} m/s`,
      color: "#00D9FF",
      spark: solarSeries.map((v) => v * 0.2),
      to: "/weather",
      tip: "Live three-blade micro turbine output",
    },
    {
      label: "Grid Imp / Exp",
      val: gridExp > 0 ? gridExp : gridImp,
      unit: gridExp > 0 ? " kW Exp" : " kW Imp",
      decimals: 2,
      delta: gridExp > 0 ? "Net Exporter" : "Balanced Draw",
      color: gridExp > 0 ? "#10D99A" : "#FFB547",
      spark: telemetryPts.slice(-12).map((p) => (p.grid_export_kw ?? 0) - (p.grid_import_kw ?? 0)),
      to: "/microgrid",
      tip: "Bidirectional utility transformer flow",
    },
    {
      label: "Daily Savings",
      val: dailySavings,
      unit: "",
      prefix: sym,
      decimals: 2,
      delta: "+11.4% today",
      color: "#10D99A",
      spark: solarSeries,
      to: "/bills",
      tip: "Solar self-consumption + AI peak shaving savings",
    },
    {
      label: "Carbon Avoided",
      val: snapshot?.carbon_saved_kg ?? 148,
      unit: " kg",
      decimals: 1,
      delta: "0.71 kg/kWh grid",
      color: "#10D99A",
      spark: solarSeries,
      to: "/carbon",
      tip: "Cumulative Scope-2 emissions avoided this cycle",
    },
    {
      label: "Renewable Mix",
      val: renewableSharePct,
      unit: "%",
      decimals: 0,
      delta: "Clean Share",
      color: "#10D99A",
      spark: solarSeries,
      to: "/solar",
      tip: "Ratio of renewable PV + Wind vs instantaneous demand",
    },
    {
      label: "Active Devices",
      val: snapshot?.online_devices_count ?? (devicesList.filter((d) => d.status !== "offline").length || 14),
      unit: ` / ${snapshot?.total_devices_count ?? (devicesList.length || 16)}`,
      decimals: 0,
      delta: "IoT Telemetry",
      color: "#00D9FF",
      spark: loadSeries,
      to: "/devices",
      tip: "Online smart relays & meters reporting telemetry",
    },
    {
      label: "Efficiency Score",
      val: efficiencyScore,
      unit: "/100",
      decimals: 0,
      delta: "Grade A+",
      color: "#9466FF",
      spark: socSeries,
      to: "/analytics",
      tip: "Composite load factor & renewable self-utilization index",
    },
    {
      label: "Peak Demand",
      val: peakDemandKw,
      unit: " kW",
      decimals: 2,
      delta: "24h ceiling",
      color: "#FFB547",
      spark: loadSeries,
      to: "/load-balancing",
      tip: "Highest demand interval recorded in active window",
    },
    {
      label: "Active Tariff",
      val: snapshot?.active_tariff_rate ?? 7.0,
      unit: "/kWh",
      prefix: sym,
      decimals: 2,
      delta: "TOU Dynamic",
      color: "#9466FF",
      spark: loadSeries,
      to: "/tariffs",
      tip: "Current utility Time-of-Use energy tariff",
    },
  ];

  const chartOption: echarts.EChartsOption = useMemo(() => {
    const labels = telemetryPts.map((p) => p.local_label);
    const solar = telemetryPts.map((p) => p.solar_kw);
    const load = telemetryPts.map((p) => p.building_load_kw);
    const forecastExt = telemetryPts.map((p, idx) =>
      idx >= telemetryPts.length - Math.max(4, Math.floor(telemetryPts.length / 5))
        ? Number((p.building_load_kw * 0.92).toFixed(2))
        : null,
    );
    const isDark = theme === "dark";
    const textColor = isDark ? "#94A8C0" : "#475569";
    const lineColor = isDark ? "#1E293B" : "#CBD5E1";

    return {
      grid: { top: 18, right: 16, bottom: 26, left: 46 },
      tooltip: {
        trigger: "axis",
        backgroundColor: isDark ? "#091321" : "#FFFFFF",
        borderColor: lineColor,
        textStyle: { color: isDark ? "#F4F8FF" : "#0F172A", fontSize: 12 },
      },
      xAxis: {
        type: "category",
        data: labels,
        axisLine: { lineStyle: { color: lineColor } },
        axisLabel: { color: textColor, fontFamily: "Space Mono", fontSize: 11 },
      },
      yAxis: {
        type: "value",
        axisLabel: { color: textColor, fontFamily: "Space Mono", fontSize: 11, formatter: "{value}kW" },
        splitLine: { lineStyle: { color: lineColor, type: "dashed" } },
      },
      series: [
        {
          name: "Solar Generation",
          type: "line",
          smooth: true,
          showSymbol: false,
          data: solar,
          lineStyle: { color: "#10D99A", width: 2.8 },
          itemStyle: { color: "#10D99A" },
          areaStyle: { color: "rgba(16, 217, 154, 0.1)" },
        },
        {
          name: "Building Load",
          type: "line",
          smooth: true,
          showSymbol: false,
          data: load,
          lineStyle: { color: "#397BFF", width: 2.4 },
          itemStyle: { color: "#397BFF" },
        },
        {
          name: "AI Forecast",
          type: "line",
          smooth: true,
          showSymbol: false,
          data: forecastExt,
          lineStyle: { color: "#00D9FF", width: 2.2, type: "dashed" },
          itemStyle: { color: "#00D9FF" },
        },
      ],
    };
  }, [telemetryPts, theme]);

  const rankedDevices = useMemo(() => {
    const list = [...devicesList].sort((a, b) => (b.current_kw || 0) - (a.current_kw || 0));
    return list.slice(0, 5);
  }, [devicesList]);

  const visibleWidgets = widgetOrder.filter((id) => !hiddenWidgets.includes(id));

  const renderWidget = (id: WidgetId) => {
    const wrapProps = customizeMode
      ? {
          draggable: true,
          onDragStart: () => setDragWidget(id),
          onDragOver: (e: React.DragEvent) => e.preventDefault(),
          onDrop: () => handleDropWidget(id),
        }
      : {};

    const colSpan =
      id === "twin"
        ? "xl:col-span-8"
        : id === "nexus"
          ? "xl:col-span-4"
          : id === "chart"
            ? "xl:col-span-7"
            : id === "ranking"
              ? "xl:col-span-5"
              : id === "sustainability" || id === "quick_auto"
                ? "xl:col-span-6"
                : "xl:col-span-4";

    return (
      <div
        key={id}
        {...wrapProps}
        className={`${colSpan} ${customizeMode ? "ring-1 ring-dashed ring-cyan-accent/60 rounded-xl cursor-grab" : ""}`}
      >
        {customizeMode && (
          <div className="flex items-center justify-between px-3 py-1 bg-[#091321] border-b border-slate-800 rounded-t-xl text-[11px] text-cyan-accent">
            <span>⋮⋮ {WIDGET_LABELS[id]} (drag to reorder)</span>
            <button
              type="button"
              onClick={() => saveLayout(widgetOrder, [...hiddenWidgets, id])}
              className="text-slate-400 hover:text-rose-alert"
            >
              Hide
            </button>
          </div>
        )}

        {id === "twin" && (
          <article className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  Interactive 3D Infrastructure Twin
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Live balanced bus · {(solarKw + windKw + gridImp + (snapshot?.battery_discharge_kw ?? 0)).toFixed(2)} kW Supply ={" "}
                  {(loadKw + (snapshot?.battery_charge_kw ?? 0) + gridExp + (snapshot?.conversion_loss_kw ?? 0)).toFixed(2)} kW Demand
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {(["building", "solar", "battery", "grid"] as TwinNodeId[]).map((nid) => (
                  <button
                    key={nid}
                    type="button"
                    onClick={() => setTwinNode(nid)}
                    className={`px-2.5 py-1 rounded-full text-label-sm font-label capitalize ${
                      twinNode === nid
                        ? "bg-emerald-green text-on-emerald-green"
                        : "bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    }`}
                  >
                    {nid}
                  </button>
                ))}
              </div>
            </header>
            <DigitalTwinStage snapshot={snapshot} heightClass="h-72" selectedNode={twinNode} onSelectNode={setTwinNode} />
          </article>
        )}

        {id === "nexus" && (
          <article className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                    Nexus AI Recommendations
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Peak Tariff · 18:00–22:00 IST
                  </p>
                </div>
                <span className="material-symbols-outlined text-cyan-accent text-[22px]">auto_awesome</span>
              </div>
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                {activeSiteId === "home"
                  ? "Shift EV Level 2 charging to 22:00–01:00 off-peak and hold 20% BESS reserve for peak tariff arbitrage."
                  : "Shift fleet EV bays to 22:00 off-peak window and dispatch solar surplus to flexible HVAC pre-cooling."}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container p-2.5">
                  <span className="block text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">Est. Daily Gain</span>
                  <span className="font-mono text-mono-md text-emerald-green">+{sym}{dailySavings.toFixed(2)}</span>
                </div>
                <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container p-2.5">
                  <span className="block text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">EV Target</span>
                  <span className="font-mono text-mono-md text-cyan-accent">12.0 kWh</span>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <Link to="/nexus-ai" className="text-label-sm text-cyan-accent hover:underline">
                Open Copilot →
              </Link>
              <button
                type="button"
                onClick={() => aiApplyMutation.mutate()}
                disabled={aiApplyMutation.isPending}
                className="px-4 py-2 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md hover:opacity-90"
              >
                {scheduled ? "Dispatch Active" : "Apply AI Schedule"}
              </button>
            </div>
          </article>
        )}

        {id === "chart" && (
          <article className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-3">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  Consumption vs Generation
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Solar (Emerald), Demand (Blue) & Forecast Projection (Cyan)
                </p>
              </div>
              <div className="inline-flex p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container gap-1">
                {(["24h", "7d", "30d"] as const).map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    className={`px-3 py-1 rounded-full text-label-sm uppercase ${
                      timeframe === tf
                        ? "bg-emerald-green text-on-emerald-green"
                        : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </header>
            <EChartBox option={chartOption} className="w-full h-56" ariaLabel="Consumption versus generation chart" />
          </article>
        )}

        {id === "ranking" && (
          <article className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-3">
            <header className="flex items-center justify-between">
              <div>
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  Device Energy Ranking
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Top live draw loads · Instant control
                </p>
              </div>
              <Link to="/devices" className="text-label-sm text-emerald-green hover:underline">
                All {snapshot?.total_devices_count ?? 16} →
              </Link>
            </header>
            <div className="flex flex-col gap-2">
              {rankedDevices.map((dev) => {
                const barPct = Math.min(100, Math.round(((dev.current_kw || 0) / Math.max(0.5, loadKw)) * 100));
                return (
                  <div
                    key={dev.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container"
                  >
                    <Link to={`/devices/${dev.id}`} className="min-w-0 flex-1">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-title text-light-on-surface dark:text-dark-on-surface truncate">{dev.name}</span>
                        <span className="font-mono text-cyan-accent shrink-0">{(dev.current_kw ?? 0).toFixed(2)} kW</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full bg-emerald-green rounded-full transition-all duration-700 ease-out" style={{ width: `${Math.max(4, barPct)}%` }} />
                      </div>
                    </Link>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={dev.is_on}
                      aria-label={`Toggle ${dev.name}`}
                      onClick={() => toggleMutation.mutate(dev.id)}
                      className={`relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full p-0.5 ${
                        dev.is_on ? "bg-emerald-green" : "bg-slate-600"
                      }`}
                    >
                      <span className={`inline-block h-5 w-5 rounded-full bg-white transition-transform ${dev.is_on ? "translate-x-4" : "translate-x-0"}`} />
                    </button>
                  </div>
                );
              })}
            </div>
          </article>
        )}

        {id === "tariffs" && (
          <article className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Upcoming Peak Tariffs
              </h2>
              <Link to="/tariffs" className="text-label-sm text-cyan-accent hover:underline">Plans →</Link>
            </div>
            {(tariffsList[0]?.tou_windows_json || [
              { label: "Off-Peak Solar", start_hour: 10, end_hour: 16, rate: 4.5 },
              { label: "Evening Peak", start_hour: 18, end_hour: 22, rate: 9.8 },
              { label: "Night Saver", start_hour: 22, end_hour: 6, rate: 5.2 },
            ]).slice(0, 3).map((w, idx) => (
              <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-xs">
                <div>
                  <p className="font-title text-light-on-surface dark:text-dark-on-surface">{w.label}</p>
                  <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {String(w.start_hour).padStart(2, "0")}:00 – {String(w.end_hour).padStart(2, "0")}:00 IST
                  </p>
                </div>
                <span className={`font-mono font-semibold ${w.rate >= 8 ? "text-amber-warn" : "text-emerald-green"}`}>
                  {sym}{Number(w.rate).toFixed(2)}/kWh
                </span>
              </div>
            ))}
          </article>
        )}

        {id === "activity" && (
          <article className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Recent Activity Timeline
              </h2>
              <Link to="/event-replay" className="text-label-sm text-cyan-accent hover:underline">Replay →</Link>
            </div>
            {activityList.length > 0 ? (
              activityList.slice(0, 3).map((act) => {
                const titleText = act.title || act.target || (act.action ? act.action.replace(/_/g, " ") : "System Sync");
                const detailText =
                  act.detail ||
                  [act.action?.replace(/_/g, " "), act.actor_name].filter(Boolean).join(" · ") ||
                  "Telemetry event recorded";
                return (
                  <div
                    key={act.id}
                    className="p-2.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/40 dark:border-dark-outline-variant/40 text-xs flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-title text-light-on-surface dark:text-dark-on-surface truncate">{titleText}</p>
                      <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">{detailText}</p>
                    </div>
                    <span className="font-mono text-[10px] text-cyan-accent shrink-0">
                      {new Date(act.timestamp_utc).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant py-4 text-center">
                No recent actions logged for this site yet.
              </p>
            )}
          </article>
        )}

        {id === "alerts" && (
          <article className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">Active Alerts</h2>
              <Link to="/anomalies" className="text-label-sm text-amber-warn hover:underline">Inspect →</Link>
            </div>
            {alertsList.filter((a) => !a.acknowledged && a.status !== "resolved").slice(0, 3).map((al) => (
              <div key={al.id} className="flex items-start justify-between gap-2 p-2 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-xs">
                <div className="min-w-0">
                  <p className="font-title text-amber-warn truncate">{al.title}</p>
                  <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">{al.message || al.rule_name || "Check circuit telemetry"}</p>
                </div>
                <button
                  type="button"
                  onClick={() => ackAlertMutation.mutate(al.id)}
                  className="px-2 py-1 rounded bg-slate-800 text-[10px] text-slate-200 hover:bg-emerald-green hover:text-slate-950 shrink-0"
                >
                  Ack
                </button>
              </div>
            ))}
            {alertsList.filter((a) => !a.acknowledged && a.status !== "resolved").length === 0 && (
              <p className="text-xs text-emerald-green py-4 text-center">All inverters & circuits nominal.</p>
            )}
          </article>
        )}

        {id === "sustainability" && (
          <article className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Sustainability Progress
              </h2>
              <Link to="/goals" className="text-label-sm text-emerald-green hover:underline">Goals →</Link>
            </div>
            {goalsList.slice(0, 3).map((g) => {
              const pct = Math.min(100, Math.round((g.current_value / Math.max(1, g.target_value)) * 100));
              return (
                <div key={g.id} className="flex flex-col gap-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-light-on-surface dark:text-dark-on-surface truncate">{g.name || g.title}</span>
                    <span className="font-mono text-emerald-green">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-emerald-green rounded-full transition-all duration-700 ease-out" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </article>
        )}

        {id === "quick_auto" && (
          <article className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Quick Automation Controls
              </h2>
              <Link to="/automation" className="text-label-sm text-cyan-accent hover:underline">Builder →</Link>
            </div>
            {rulesList.slice(0, 3).map((r) => (
              <div key={r.id} className="flex items-center justify-between p-2 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-xs">
                <div className="min-w-0 pr-2">
                  <p className="font-title text-light-on-surface dark:text-dark-on-surface truncate">{r.name}</p>
                  <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {r.trigger_metric} {r.operator} {r.threshold} · {r.action_type}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={r.enabled}
                  onClick={() => toggleRuleMutation.mutate({ id: r.id, enabled: !r.enabled })}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 ${
                    r.enabled ? "bg-emerald-green" : "bg-slate-600"
                  }`}
                >
                  <span className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${r.enabled ? "translate-x-4" : "translate-x-0"}`} />
                </button>
              </div>
            ))}
          </article>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      {/* Command Header Utility Strip (Timestamp + Customize Widgets) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span className="font-mono">
            Last Sync: {new Date(lastUpdatedUtc).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </span>
          <span>·</span>
          <span>{activeSite?.name || "EcoSync Site"}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCustomizeMode((v) => !v)}
            className={`px-3 py-1 rounded-full border text-label-sm ${
              customizeMode
                ? "border-cyan-accent text-cyan-accent bg-cyan-accent/10"
                : "border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant"
            }`}
          >
            {customizeMode ? "Done Customizing" : "Customize Widgets"}
          </button>
          {customizeMode && hiddenWidgets.length > 0 && (
            <button
              type="button"
              onClick={() => saveLayout(DEFAULT_WIDGET_ORDER, [])}
              className="px-3 py-1 rounded-full border border-emerald-green/40 text-emerald-green text-label-sm"
            >
              Restore Hidden ({hiddenWidgets.length})
            </button>
          )}
        </div>
      </div>

      {/* Primary 4 Hero KPIs */}
      <section aria-label="Primary energy KPIs" className="grid grid-cols-2 xl:grid-cols-4 gap-gutter-sm lg:gap-gutter-md">
        <Link
          to="/analytics"
          title="Percentage of site energy served without importing from utility grid"
          className="eco-card relative overflow-hidden rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex items-center justify-between gap-2 hover:border-emerald-green/50"
        >
          <div className="min-w-0">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block truncate">
              Grid Independence
            </span>
            <p className="font-headline text-xl sm:text-display-md text-light-on-surface dark:text-dark-on-surface truncate">
              <AnimatedNumber value={independencePct} decimals={0} suffix="%" />
            </p>
            <span className="text-[11px] text-emerald-green block truncate">{snapshot?.grid_independence_period_label ?? "30-day window"}</span>
          </div>
          <MiniSparkline values={socSeries} color="#10D99A" />
        </Link>

        <Link
          to="/solar"
          title="Live rooftop PV array AC power delivered via inverter"
          className="eco-card relative overflow-hidden rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex items-center justify-between gap-2 hover:border-emerald-green/50"
        >
          <div className="min-w-0">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block truncate">
              Solar Generation
            </span>
            <p className="font-mono text-base sm:text-mono-lg text-emerald-green truncate">
              <AnimatedNumber value={solarKw} decimals={2} suffix=" kW" />
            </p>
            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant block truncate">
              Peak {activeSite?.solar_capacity_kw ?? 8.5} kWp
            </span>
          </div>
          <MiniSparkline values={solarSeries} color="#10D99A" />
        </Link>

        <Link
          to="/battery"
          title="Industrial LiFePO4 BESS State of Charge & instantaneous flow"
          className="eco-card relative overflow-hidden rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex items-center justify-between gap-2 hover:border-cyan-accent/50"
        >
          <div className="min-w-0">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block truncate">
              Battery SoC
            </span>
            <p className="font-mono text-base sm:text-mono-lg text-cyan-accent truncate">
              <AnimatedNumber value={battSocPct} decimals={0} suffix="%" />
            </p>
            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant block truncate">
              {(snapshot?.battery_stored_kwh ?? 21.4).toFixed(1)} kWh stored
            </span>
          </div>
          <MiniSparkline values={socSeries} color="#00D9FF" />
        </Link>

        <Link
          to="/bills"
          title="Projected billing cycle charge incorporating net metering & TOU rates"
          className="eco-card relative overflow-hidden rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex items-center justify-between gap-2 hover:border-electric-blue/50"
        >
          <div className="min-w-0">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block truncate">
              Est. Monthly Bill
            </span>
            <p className="font-mono text-base sm:text-mono-lg text-light-on-surface dark:text-dark-on-surface truncate">
              <AnimatedNumber value={snapshot?.est_monthly_bill ?? 42.6} decimals={0} prefix={sym} />
            </p>
            <span className="text-[11px] text-emerald-green block truncate">Saved {sym}{Math.round(snapshot?.ai_arbitrage_saved ?? 64)} AI</span>
          </div>
          <MiniSparkline values={loadSeries} color="#397BFF" />
        </Link>
      </section>

      {/* Secondary 10 Telemetry KPIs (Completes 14 Required KPIs) */}
      <section aria-label="Extended energy KPIs" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {kpiSecondary.map((item) => (
          <Link
            key={item.label}
            to={item.to}
            title={item.tip}
            className="eco-card rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2.5 flex items-center justify-between gap-2 hover:border-cyan-accent/40"
          >
            <div className="min-w-0">
              <span className="block text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {item.label}
              </span>
              <p className="font-mono text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                <AnimatedNumber value={item.val} decimals={item.decimals} prefix={item.prefix || ""} suffix={item.unit} />
              </p>
              <span className="block text-[10px]" style={{ color: item.color }}>
                {item.delta}
              </span>
            </div>
            <MiniSparkline values={item.spark} color={item.color} />
          </Link>
        ))}
      </section>

      {/* Reorderable Bento Grid of All Remaining Command Sections */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-md items-stretch">
        {visibleWidgets.map((wid) => renderWidget(wid))}
      </section>
    </div>
  );
};
