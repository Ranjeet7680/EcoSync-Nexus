import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import type * as echarts from "echarts";
import { DigitalTwinStage } from "../components/DigitalTwinStage";
import { EChartBox } from "../components/EChartBox";
import { useEcoSync } from "../context/EcoSyncContext";
import { apiFetch } from "../lib/api";
import type { DeviceItem, TelemetryPoint } from "../types/api";
import type { TwinNodeId } from "../components/Microgrid3DScene";

export const OverviewPage: React.FC = () => {
  const { activeSiteId, activeSite, snapshot, theme, isPreviewFallback, demoJson, pushToast, refreshAll } = useEcoSync();
  const [timeframe, setTimeframe] = useState<"24h" | "7d" | "30d">("24h");
  const [scheduled, setScheduled] = useState(false);
  const [twinNode, setTwinNode] = useState<TwinNodeId>("solar");
  const navigate = useNavigate();
  const qc = useQueryClient();

  const devicesQuery = useQuery({
    queryKey: ["devices", activeSiteId],
    queryFn: () => apiFetch<DeviceItem[]>(`/api/sites/${activeSiteId}/devices`),
    enabled: Boolean(activeSiteId) && !isPreviewFallback,
  });

  const telemetryQuery = useQuery({
    queryKey: ["telemetry", activeSiteId, timeframe],
    queryFn: () =>
      apiFetch<{ points: TelemetryPoint[] }>(`/api/sites/${activeSiteId}/telemetry?range_key=${timeframe}`),
    enabled: Boolean(activeSiteId) && !isPreviewFallback,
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

  const sym = snapshot?.currency_symbol || "$";
  const independencePct = Math.round(snapshot?.grid_independence_pct ?? 84);
  const circumference = 201;
  const dashOffset = Math.round(circumference * (1 - independencePct / 100));

  const chartOption: echarts.EChartsOption = useMemo(() => {
    let pts: TelemetryPoint[] = telemetryQuery.data?.points || [];
    if (isPreviewFallback && demoJson) {
      const siteJson = demoJson.sites.find((s) => s.site_id === activeSiteId);
      if (timeframe === "24h" && siteJson?.previous_day_hourly) {
        pts = siteJson.previous_day_hourly.map((h) => ({
          timestamp_utc: h.ts_utc,
          local_label: h.local_hour,
          solar_kw: h.solar_kw,
          building_load_kw: h.load_kw,
          grid_import_kw: h.grid_import_kw,
          grid_export_kw: h.grid_export_kw,
          battery_soc_pct: h.battery_soc_end_pct,
          irradiance_wm2: 0,
          temp_c: 25,
        }));
      } else if (siteJson?.daily) {
        const slice = timeframe === "7d" ? siteJson.daily.slice(-7) : siteJson.daily.slice(-30);
        pts = slice.map((d) => ({
          timestamp_utc: d.local_date,
          local_label: d.local_date.slice(5),
          solar_kw: Number((d.solar_kwh / 24).toFixed(2)),
          building_load_kw: Number((d.load_kwh / 24).toFixed(2)),
          grid_import_kw: Number((d.imported_kwh / 24).toFixed(2)),
          grid_export_kw: Number((d.exported_kwh / 24).toFixed(2)),
          battery_soc_pct: 72,
          irradiance_wm2: 0,
          temp_c: 25,
        }));
      }
    }
    const labels = pts.map((p) => p.local_label);
    const solar = pts.map((p) => p.solar_kw);
    const load = pts.map((p) => p.building_load_kw);
    const forecastExt = pts.map((p, idx) => (idx >= pts.length - Math.max(4, Math.floor(pts.length / 5)) ? Number((p.building_load_kw * 0.92).toFixed(2)) : null));
    const isDark = theme === "dark";
    const textColor = isDark ? "#94A3B8" : "#475569";
    const lineColor = isDark ? "#1E293B" : "#CBD5E1";

    return {
      grid: { top: 18, right: 16, bottom: 26, left: 44 },
      tooltip: {
        trigger: "axis",
        backgroundColor: isDark ? "#121E33" : "#FFFFFF",
        borderColor: lineColor,
        textStyle: { color: isDark ? "#F1F5F9" : "#0F172A", fontSize: 12 },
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
          lineStyle: { color: "#10B981", width: 3 },
          itemStyle: { color: "#10B981" },
          areaStyle: { color: "rgba(16, 185, 129, 0.08)" },
        },
        {
          name: "Building Load",
          type: "line",
          smooth: true,
          showSymbol: false,
          data: load,
          lineStyle: { color: "#2563EB", width: 2.5 },
          itemStyle: { color: "#2563EB" },
        },
        {
          name: "AI Forecast",
          type: "line",
          smooth: true,
          showSymbol: false,
          data: forecastExt,
          lineStyle: { color: "#06B6D4", width: 2.5, type: "dashed" },
          itemStyle: { color: "#06B6D4" },
        },
      ],
    };
  }, [telemetryQuery.data, theme, isPreviewFallback, demoJson, activeSiteId, timeframe]);

  const featuredDevices = useMemo(() => {
    let devices: DeviceItem[] = devicesQuery.data || [];
    if (isPreviewFallback && demoJson) {
      const siteJson = demoJson.sites.find((s) => s.site_id === activeSiteId);
      devices = (siteJson?.devices || []).map((d) => ({
        id: d.device_id,
        site_id: activeSiteId,
        room_id: null,
        room_name: d.zone,
        name: d.device_name,
        category: d.device_id.includes("ev") ? "ev" : d.device_id.includes("hvac") ? "hvac" : d.role,
        rated_kw: Math.max(1, d.snapshot_kw),
        current_kw: d.snapshot_kw,
        reading_available: d.online,
        status: d.online ? (d.snapshot_kw > 0 ? "online" : "standby") : "offline",
        is_on: d.snapshot_kw > 0,
        mode: d.controllable ? "Eco-Smart" : "Monitored",
        priority: 3,
        manual_override: false,
        schedule_json: {},
        telemetry_note: `${d.snapshot_kw.toFixed(2)} kW`,
        last_seen_utc: demoJson.reference_time_utc,
      }));
    }
    const preferredOrder = ["ev", "hvac", "water_heater", "water_pump", "lighting"];
    const picked: DeviceItem[] = [];
    for (const cat of preferredOrder) {
      const match = devices.find((d) => d.category === cat && !picked.some((p) => p.id === d.id));
      if (match) picked.push(match);
    }
    for (const d of devices) {
      if (picked.length >= 3) break;
      if (!picked.some((p) => p.id === d.id) && d.category !== "solar" && d.category !== "battery") {
        picked.push(d);
      }
    }
    return picked;
  }, [devicesQuery.data, isPreviewFallback, demoJson, activeSiteId]);

  const solarPct = Math.min(100, Math.round(((snapshot?.solar_kw ?? 6.42) / Math.max(1, activeSite?.solar_capacity_kw ?? 8.5)) * 100));
  const battPct = Math.min(100, Math.round(snapshot?.battery_soc_pct ?? 78));
  const battFlowLabel =
    (snapshot?.battery_charge_kw ?? 0) > 0
      ? `Charging +${snapshot?.battery_charge_kw.toFixed(1)} kW`
      : (snapshot?.battery_discharge_kw ?? 0) > 0
        ? `Discharging -${snapshot?.battery_discharge_kw.toFixed(1)} kW`
        : "Charging";

  const iconForCategory = (cat: string) => {
    if (cat === "ev") return { icon: "ev_station", cls: "text-emerald-green" };
    if (cat === "hvac") return { icon: "heat_pump", cls: "text-light-secondary dark:text-dark-secondary" };
    return { icon: "water_heater", cls: "text-light-tertiary dark:text-dark-tertiary" };
  };

  return (
    <div className="flex flex-col gap-gutter-md lg:gap-gutter-lg">
      {/* MOBILE HERO GAUGE + 2-COLUMN COMPACT TELEMETRY (Matches Stitch Mobile Home) */}
      <div className="lg:hidden flex flex-col gap-gutter-md">
        <article
          onClick={() => navigate("/analytics")}
          className="cursor-pointer rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex items-center justify-between gap-gutter-md"
        >
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Grid Independence
            </span>
            <span className="font-headline text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {independencePct}%
            </span>
            <span className="font-body text-body-sm text-light-primary dark:text-dark-primary">
              {(snapshot?.grid_export_kw ?? 0) > 0
                ? `Exporting +${snapshot?.grid_export_kw.toFixed(1)} kW to grid`
                : `Importing ${snapshot?.grid_import_kw.toFixed(1) ?? "0.0"} kW from grid`}
            </span>
          </div>
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
              <circle cx="40" cy="40" r="32" stroke="currentColor" strokeWidth="7" fill="none" className="text-light-surface-container-high dark:text-dark-surface-container-high" />
              <circle cx="40" cy="40" r="32" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={dashOffset} fill="none" className="text-emerald-green" />
            </svg>
            <span className="material-symbols-outlined text-emerald-green text-[22px] absolute" aria-hidden="true">
              bolt
            </span>
          </div>
        </article>

        <div className="grid grid-cols-2 gap-gutter-md items-stretch">
          <Link
            to="/solar"
            className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm"
          >
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Solar Output
              </span>
              <span className="material-symbols-outlined text-emerald-green text-[18px]" aria-hidden="true">
                solar_power
              </span>
            </div>
            <span className="font-mono text-mono-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {(snapshot?.solar_kw ?? 6.4).toFixed(1)} kW
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {solarPct}% peak sun
            </span>
          </Link>

          <Link
            to="/battery"
            className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm"
          >
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Battery SoC
              </span>
              <span className="material-symbols-outlined text-light-secondary dark:text-dark-secondary text-[18px]" aria-hidden="true">
                battery_charging_80
              </span>
            </div>
            <span className="font-mono text-mono-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {battPct}%
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {(snapshot?.battery_stored_kwh ?? 21.4).toFixed(1)} kWh stored
            </span>
          </Link>
        </div>

        <DigitalTwinStage snapshot={snapshot} heightClass="h-40" compact />

        <article className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
          <header className="flex items-center justify-between">
            <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Nexus AI · Save {sym}48.00 today
            </span>
            <span className="material-symbols-outlined text-light-tertiary dark:text-dark-tertiary text-[20px]" aria-hidden="true">
              auto_awesome
            </span>
          </header>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Shift EV charging to off-peak window and export surplus battery during peak tariff.
          </p>
          <footer className="pt-gutter-xs">
            <button
              type="button"
              onClick={() => aiApplyMutation.mutate()}
              disabled={aiApplyMutation.isPending}
              className="w-full inline-flex items-center justify-center min-h-[44px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              <span>{scheduled ? "AI Schedule Active" : "Apply AI Schedule"}</span>
            </button>
          </footer>
        </article>
      </div>

      {/* DESKTOP ROW 1: 4-COLUMN KPI & CIRCULAR GAUGE STRIP */}
      <section aria-label="Live energy telemetry" className="hidden lg:grid grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch">
        <Link
          to="/analytics"
          className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex items-center justify-between gap-gutter-md hover:border-emerald-green/50 transition-colors"
        >
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Grid Independence
            </span>
            <span className="font-headline text-display-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {independencePct}%
            </span>
            <span className="font-body text-body-sm text-light-primary dark:text-dark-primary">
              {snapshot?.grid_independence_period_label ?? "Last 30 complete days"}
            </span>
          </div>
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
              <circle cx="40" cy="40" r="32" stroke="currentColor" strokeWidth="7" fill="none" className="text-light-surface-container-high dark:text-dark-surface-container-high" />
              <circle cx="40" cy="40" r="32" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={dashOffset} fill="none" className="text-emerald-green" />
            </svg>
            <span className="material-symbols-outlined text-emerald-green text-[22px] absolute" aria-hidden="true">
              eco
            </span>
          </div>
        </Link>

        <Link
          to="/solar"
          className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-sm hover:border-emerald-green/50 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Solar Generation
            </span>
            <span className="material-symbols-outlined text-emerald-green text-[20px]" aria-hidden="true">
              solar_power
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-mono text-mono-lg text-light-on-surface dark:text-dark-on-surface tabular-nums whitespace-nowrap">
              {(snapshot?.solar_kw ?? 6.42).toFixed(2)} kW
            </span>
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
              {(snapshot?.grid_export_kw ?? 0) > 0
                ? `Exporting ${(snapshot?.grid_export_kw ?? 2.1).toFixed(1)} kW`
                : `Importing ${(snapshot?.grid_import_kw ?? 0).toFixed(1)} kW`}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
            <div className="h-full rounded-full bg-emerald-green transition-all duration-500" style={{ width: `${Math.max(10, solarPct)}%` }} />
          </div>
        </Link>

        <Link
          to="/battery"
          className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-sm hover:border-electric-blue/50 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Battery Storage
            </span>
            <span className="material-symbols-outlined text-light-secondary dark:text-dark-secondary text-[20px]" aria-hidden="true">
              battery_charging_80
            </span>
          </div>
          <div className="flex items-baseline gap-gutter-sm">
            <span className="font-mono text-mono-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {battPct}%
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {(snapshot?.battery_stored_kwh ?? 21.4).toFixed(1)} kWh · {battFlowLabel}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
            <div className="h-full rounded-full bg-electric-blue transition-all duration-500" style={{ width: `${battPct}%` }} />
          </div>
        </Link>

        <Link
          to="/bills"
          className="h-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-sm hover:border-cyan-accent/50 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Est. Monthly Bill
            </span>
            <span className="material-symbols-outlined text-light-tertiary dark:text-dark-tertiary text-[20px]" aria-hidden="true">
              payments
            </span>
          </div>
          <div className="flex items-baseline gap-gutter-sm flex-wrap">
            <span className="font-mono text-mono-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {sym}
              {(snapshot?.est_monthly_bill ?? 42.6).toFixed(2)}
            </span>
            <span className="font-label text-label-sm text-light-tertiary dark:text-dark-tertiary tabular-nums">
              -{Math.round(snapshot?.carbon_saved_kg ?? 148)} kg CO2e
            </span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            AI tariff arbitrage saved {sym}
            {(snapshot?.ai_arbitrage_saved ?? 64.2).toFixed(2)}
          </p>
        </Link>
      </section>

      {/* DESKTOP ROW 2: 12-COL BENTO (3D Digital Twin + Nexus AI Dispatch) */}
      <section className="hidden lg:grid grid-cols-1 xl:grid-cols-12 gap-gutter-md items-stretch">
        <article className="xl:col-span-8 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Interactive 3D Energy Infrastructure
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Select any node on the twin to inspect live power flow and inverter health
              </p>
            </div>
            <div className="flex items-center gap-gutter-xs">
              {(
                [
                  { id: "solar", label: "Solar Array" },
                  { id: "battery", label: "Battery Bank" },
                  { id: "grid", label: "Grid Tie" },
                ] as { id: TwinNodeId; label: string }[]
              ).map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setTwinNode(btn.id)}
                  className={`px-gutter-sm py-1.5 rounded-full font-label text-label-sm ${
                    twinNode === btn.id
                      ? "bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container"
                      : "bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </header>

          <DigitalTwinStage snapshot={snapshot} heightClass="h-72" selectedNode={twinNode} onSelectNode={setTwinNode} />
        </article>

        <article className="xl:col-span-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <header className="flex items-start justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  Nexus AI Dispatch
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Peak Tariff Window · 18:00–22:00
                </p>
              </div>
              <span className="material-symbols-outlined text-light-tertiary dark:text-dark-tertiary text-[24px]" aria-hidden="true">
                auto_awesome
              </span>
            </header>

            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty">
              {activeSiteId === "home"
                ? "Shift EV Level 2 charging to 22:00–01:00 off-peak and reserve 20% battery floor for evening tariff arbitrage."
                : "Shift fleet EV charging to 22:00–01:00 off-peak and dispatch surplus solar to flexible hydro pumps."}
            </p>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <div className="rounded-md bg-light-surface-container dark:bg-dark-surface-container p-gutter-md">
                <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Projected Savings
                </span>
                <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums">
                  +{sym}
                  {snapshot?.currency === "INR" ? "48.00/session" : "14.80/day"}
                </span>
              </div>
              <div className="rounded-md bg-light-surface-container dark:bg-dark-surface-container p-gutter-md">
                <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Active Tariff
                </span>
                <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {sym}
                  {(snapshot?.active_tariff_rate ?? 0.38).toFixed(2)}/kWh
                </span>
              </div>
            </div>
          </div>

          <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {scheduled ? "Schedule Active · Auto-Pilot" : "Ready to automate"}
            </span>
            <button
              type="button"
              onClick={() => aiApplyMutation.mutate()}
              disabled={aiApplyMutation.isPending}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 active:scale-95"
            >
              <span>{scheduled ? "Scheduled" : "Apply Schedule"}</span>
            </button>
          </footer>
        </article>
      </section>

      {/* ROW 3: REAL-TIME LOAD & FORECAST CHART + CONNECTED SMART DEVICES */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-md items-stretch">
        <article className="order-2 xl:order-1 xl:col-span-7 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-md">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Energy Load & AI Forecast
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Solar generation (Emerald) vs. consumption (Electric Blue)
              </p>
            </div>
            <div role="tablist" aria-label="Chart timeframe" className="inline-flex items-center p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-1">
              {(["24h", "7d", "30d"] as const).map((tf) => (
                <button
                  key={tf}
                  role="tab"
                  type="button"
                  aria-selected={timeframe === tf}
                  onClick={() => setTimeframe(tf)}
                  className={`px-gutter-md py-1 rounded-full font-label text-label-sm uppercase ${
                    timeframe === tf
                      ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </header>

          <EChartBox option={chartOption} className="w-full h-56" ariaLabel="Energy load and AI forecast chart" />
        </article>

        <article className="order-1 xl:order-2 xl:col-span-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Connected Smart Devices
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                AI-disaggregated loads · Tap to control
              </p>
            </div>
            <Link
              to="/devices/add"
              className="inline-flex items-center gap-1 px-gutter-md py-1.5 min-h-[40px] rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:border-emerald-green/50"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                add
              </span>
              <span>Add Node</span>
            </Link>
          </header>

          <div className="flex flex-col gap-gutter-sm">
            {featuredDevices.map((dev) => {
              const meta = iconForCategory(dev.category);
              return (
                <div
                  key={dev.id}
                  className="flex items-center justify-between gap-gutter-md p-gutter-md rounded-lg bg-light-surface-container dark:bg-dark-surface-container"
                >
                  <Link to={`/devices/${dev.id}`} className="flex items-center gap-gutter-sm min-w-0 flex-1">
                    <span className={`material-symbols-outlined ${meta.cls} text-[22px] shrink-0`} aria-hidden="true">
                      {meta.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {dev.name}
                      </p>
                      <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums truncate">
                        {dev.reading_available
                          ? `${(dev.current_kw ?? 0).toFixed(2)} kW · ${dev.mode}`
                          : "Unavailable · Offline"}
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={dev.is_on}
                    aria-label={`Toggle ${dev.name}`}
                    disabled={toggleMutation.isPending}
                    onClick={() => toggleMutation.mutate(dev.id)}
                    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors duration-state-change ${
                      dev.is_on
                        ? "bg-light-primary dark:bg-dark-primary"
                        : "bg-light-outline-variant dark:bg-dark-outline-variant"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 rounded-full transition-transform duration-state-change ${
                        dev.is_on
                          ? "translate-x-5 bg-light-on-primary dark:bg-dark-on-primary"
                          : "translate-x-0 bg-light-surface-container-low dark:bg-dark-on-surface"
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="pt-1 flex items-center justify-between text-label-sm">
            <Link to="/devices" className="text-emerald-green hover:underline">
              View all {snapshot?.total_devices_count ?? 16} devices →
            </Link>
            <Link to="/ev" className="text-cyan-accent hover:underline">
              EV Smart Schedule →
            </Link>
          </div>
        </article>
      </section>
    </div>
  );
};
