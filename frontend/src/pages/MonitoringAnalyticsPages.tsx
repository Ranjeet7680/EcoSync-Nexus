import React, { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type * as echarts from "echarts";
import { EChartBox } from "../components/EChartBox";
import { useEcoSync } from "../context/EcoSyncContext";
import { apiFetch } from "../lib/api";
import type { DeviceItem, TelemetryPoint } from "../types/api";

export const MonitoringPage: React.FC = () => {
  const { activeSiteId, snapshot, theme, pushToast } = useEcoSync();
  const [rangeKey, setRangeKey] = useState<"15m" | "1h" | "6h" | "24h">("6h");
  const [paused, setPaused] = useState(false);
  const qc = useQueryClient();

  const telQuery = useQuery({
    queryKey: ["monitoring-tel", activeSiteId, rangeKey],
    queryFn: () =>
      apiFetch<{
        points: (TelemetryPoint & { voltage_ln_v?: number; frequency_hz?: number; power_factor?: number; rate_inr_per_kwh?: number })[];
      }>(`/api/sites/${activeSiteId}/telemetry?range_key=${rangeKey}`),
  });

  const devQuery = useQuery({
    queryKey: ["devices", activeSiteId],
    queryFn: () => apiFetch<DeviceItem[]>(`/api/sites/${activeSiteId}/devices`),
  });

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(async () => {
      try {
        await apiFetch(`/api/sites/${activeSiteId}/tick?seconds=5`, { method: "POST" });
        qc.invalidateQueries({ queryKey: ["snapshot", activeSiteId] });
        qc.invalidateQueries({ queryKey: ["monitoring-tel", activeSiteId, rangeKey] });
      } catch {
        // ignore transient tick errors
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [activeSiteId, rangeKey, paused, qc]);

  const option: echarts.EChartsOption = useMemo(() => {
    const pts = telQuery.data?.points || [];
    const isDark = theme === "dark";
    const textColor = isDark ? "#94A3B8" : "#475569";
    const lineColor = isDark ? "#1E293B" : "#CBD5E1";
    return {
      tooltip: { trigger: "axis" },
      legend: { data: ["Solar kW", "Load kW", "Grid Export kW", "Grid Import kW"], textStyle: { color: textColor } },
      grid: { top: 36, right: 18, bottom: 28, left: 46 },
      xAxis: { type: "category", data: pts.map((p) => p.local_label), axisLabel: { color: textColor } },
      yAxis: { type: "value", axisLabel: { color: textColor, formatter: "{value} kW" }, splitLine: { lineStyle: { color: lineColor, type: "dashed" } } },
      series: [
        { name: "Solar kW", type: "line", smooth: true, data: pts.map((p) => p.solar_kw), lineStyle: { color: "#10B981", width: 2.5 }, itemStyle: { color: "#10B981" } },
        { name: "Load kW", type: "line", smooth: true, data: pts.map((p) => p.building_load_kw), lineStyle: { color: "#2563EB", width: 2.5 }, itemStyle: { color: "#2563EB" } },
        { name: "Grid Export kW", type: "bar", data: pts.map((p) => p.grid_export_kw), itemStyle: { color: "rgba(6,182,212,0.45)" } },
        { name: "Grid Import kW", type: "bar", data: pts.map((p) => p.grid_import_kw), itemStyle: { color: "rgba(245,158,11,0.55)" } },
      ],
    };
  }, [telQuery.data, theme]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className={`px-3 py-1 rounded-full text-label-sm font-label ${paused ? "bg-warning/20 text-warning" : "bg-dark-primary-container text-dark-on-primary-container"}`}>
            {paused ? "Stream Paused" : "Live 5s Simulation"}
          </span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Local Time: {snapshot?.local_time_str || "—"} | Balance Error: {(snapshot?.power_balance_error_kw ?? 0).toFixed(4)} kW
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {(["15m", "1h", "6h", "24h"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRangeKey(r)}
              className={`px-3 py-1.5 rounded-full text-label-sm ${rangeKey === r ? "bg-emerald-green text-on-emerald-green" : "bg-light-surface-container dark:bg-dark-surface-container"}`}
            >
              {r}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setPaused((p) => !p);
              pushToast(paused ? "Live telemetry resumed" : "Live telemetry paused", "info");
            }}
            className="px-4 py-1.5 min-h-[40px] rounded-full bg-electric-blue text-white font-label text-label-sm"
          >
            {paused ? "Resume Stream" : "Pause Stream"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {[
          { label: "Solar", val: `${(snapshot?.solar_kw ?? 0).toFixed(2)} kW`, cls: "text-emerald-green" },
          { label: "Building Load", val: `${(snapshot?.building_load_kw ?? 0).toFixed(2)} kW`, cls: "text-dark-secondary" },
          { label: "Battery Chg / Dis", val: `${(snapshot?.battery_charge_kw ?? 0).toFixed(1)} / ${(snapshot?.battery_discharge_kw ?? 0).toFixed(1)} kW`, cls: "text-cyan-accent" },
          { label: "Grid Import / Export", val: `${(snapshot?.grid_import_kw ?? 0).toFixed(1)} / ${(snapshot?.grid_export_kw ?? 0).toFixed(1)} kW`, cls: "text-emerald-green" },
          { label: "L-N Voltage / Freq", val: `${(telQuery.data?.points?.slice(-1)[0]?.voltage_ln_v ?? 230.0).toFixed(1)} V · ${(telQuery.data?.points?.slice(-1)[0]?.frequency_hz ?? 50.0).toFixed(2)} Hz`, cls: "text-light-on-surface dark:text-dark-on-surface" },
          { label: "Power Factor / Rate", val: `PF ${(telQuery.data?.points?.slice(-1)[0]?.power_factor ?? 0.95).toFixed(2)} · ₹${telQuery.data?.points?.slice(-1)[0]?.rate_inr_per_kwh ?? 7}/kWh`, cls: "text-warning" },
        ].map((m) => (
          <div key={m.label} className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
            <span className="block text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{m.label}</span>
            <span className={`font-mono text-mono-lg tabular-nums ${m.cls}`}>{m.val}</span>
          </div>
        ))}
      </div>

      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
        <h2 className="font-headline text-headline-sm mb-3">Live Power Balance & Meter Telemetry</h2>
        <EChartBox option={option} className="w-full h-72" ariaLabel="Live power balance chart" />
      </div>

      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 overflow-x-auto">
        <h2 className="font-headline text-headline-sm mb-3">Meter & Sub-Circuit Readings</h2>
        <table className="w-full text-left text-body-sm">
          <thead>
            <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <th className="py-2 pr-3">Device / Meter</th>
              <th className="py-2 pr-3">Room</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3">Live kW</th>
              <th className="py-2">Notes</th>
            </tr>
          </thead>
          <tbody>
            {(devQuery.data || []).map((d) => (
              <tr key={d.id} className="border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                <td className="py-2.5 pr-3 font-medium">{d.name}</td>
                <td className="py-2.5 pr-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">{d.room_name}</td>
                <td className="py-2.5 pr-3">
                  <span className={`px-2 py-0.5 rounded-full text-label-sm ${d.status === "offline" ? "bg-error/20 text-error" : d.status === "online" ? "bg-emerald-green/20 text-emerald-green" : "bg-dark-surface-container text-dark-on-surface-variant"}`}>
                    {d.status}
                  </span>
                </td>
                <td className="py-2.5 pr-3 font-mono tabular-nums">{d.reading_available ? `${(d.current_kw ?? 0).toFixed(2)} kW` : "Unavailable"}</td>
                <td className="py-2.5 text-light-on-surface-variant dark:text-dark-on-surface-variant">{d.telemetry_note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AnalyticsPage: React.FC = () => {
  const { activeSiteId, theme } = useEcoSync();
  const [days, setDays] = useState(30);

  const query = useQuery({
    queryKey: ["analytics", activeSiteId, days],
    queryFn: () =>
      apiFetch<{
        heatmap: [number, number, number][];
        category_breakdown: { category: string; kw: number }[];
        comparison: {
          current_load_kwh: number;
          previous_load_kwh: number;
          load_delta_pct: number;
          current_solar_kwh: number;
          previous_solar_kwh: number;
          solar_delta_pct: number;
        };
      }>(`/api/sites/${activeSiteId}/analytics?days=${days}`),
  });

  const isDark = theme === "dark";
  const textColor = isDark ? "#94A3B8" : "#475569";

  const donutOption: echarts.EChartsOption = useMemo(() => {
    const items = query.data?.category_breakdown || [];
    return {
      tooltip: { trigger: "item" },
      series: [
        {
          type: "pie",
          radius: ["45%", "72%"],
          label: { color: textColor, formatter: "{b}: {c} kW" },
          data: items.map((i) => ({ name: i.category.toUpperCase(), value: i.kw })),
        },
      ],
    };
  }, [query.data, textColor]);

  const heatmapOption: echarts.EChartsOption = useMemo(() => {
    const data = query.data?.heatmap || [];
    const maxVal = Math.max(1, ...data.map((d) => d[2]));
    return {
      tooltip: { position: "top" },
      grid: { top: 14, right: 20, bottom: 32, left: 48 },
      xAxis: { type: "category", data: Array.from({ length: 24 }, (_, i) => `${i}h`), axisLabel: { color: textColor } },
      yAxis: { type: "category", data: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], axisLabel: { color: textColor } },
      visualMap: { min: 0, max: maxVal, show: false, inRange: { color: ["#0D1627", "#1D4ED8", "#06B6D4", "#10B981"] } },
      series: [{ type: "heatmap", data }],
    };
  }, [query.data, textColor]);

  const cmp = query.data?.comparison;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 flex-1">
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Current Load</span>
            <p className="font-mono text-mono-lg">{cmp?.current_load_kwh ?? 0} kWh</p>
          </div>
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Prior Period Load</span>
            <p className="font-mono text-mono-lg">{cmp?.previous_load_kwh ?? 0} kWh</p>
          </div>
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Load Delta</span>
            <p className="font-mono text-mono-lg text-cyan-accent">{cmp?.load_delta_pct ?? 0}%</p>
          </div>
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Solar Delta</span>
            <p className="font-mono text-mono-lg text-emerald-green">{cmp?.solar_delta_pct ?? 0}%</p>
          </div>
        </div>
        <div className="flex gap-2">
          {[14, 30, 90].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-full text-label-sm ${days === d ? "bg-emerald-green text-on-emerald-green" : "bg-light-surface-container dark:bg-dark-surface-container"}`}
            >
              {d}D
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <h2 className="font-headline text-headline-sm mb-2">Device Category Breakdown</h2>
          <EChartBox option={donutOption} className="w-full h-72" ariaLabel="Device category breakdown donut" />
        </div>
        <div className="lg:col-span-7 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <h2 className="font-headline text-headline-sm mb-2">Weekday × Hour Consumption Heatmap</h2>
          <EChartBox option={heatmapOption} className="w-full h-72" ariaLabel="Weekday hour heatmap" />
        </div>
      </div>
    </div>
  );
};

export const ForecastPage: React.FC = () => {
  const { activeSiteId, theme } = useEcoSync();
  const [horizon, setHorizon] = useState<"24h" | "7d" | "30d">("24h");

  const fcQuery = useQuery({
    queryKey: ["forecast", activeSiteId, horizon],
    queryFn: () =>
      apiFetch<{
        mode: string;
        fallback_reason: string | null;
        history_hours: number;
        holdout_hours: number;
        baseline_metrics: { mae_kw: number; rmse_kw: number; mape_pct: number };
        regression_metrics: { mae_kw: number; rmse_kw: number; mape_pct: number };
        holdout_comparison?: { timestamp_utc: string; actual_kw: number; baseline_kw: number; regression_kw: number }[];
        forecast: { step_hour: number; timestamp_utc?: string; baseline_kw: number; regression_kw: number; solar_forecast_kw?: number }[];
      }>(`/api/sites/${activeSiteId}/forecast?horizon=${horizon}`),
  });

  const isDark = theme === "dark";
  const textColor = isDark ? "#94A3B8" : "#475569";
  const lineColor = isDark ? "#1E293B" : "#CBD5E1";

  const chartOption: echarts.EChartsOption = useMemo(() => {
    const pts = fcQuery.data?.forecast || [];
    const step = pts.length > 48 ? Math.ceil(pts.length / 48) : 1;
    const sampled = pts.filter((_, i) => i % step === 0);
    return {
      tooltip: { trigger: "axis" },
      legend: { data: ["Regression Forecast", "Last-Week Baseline", "Expected Solar"], textStyle: { color: textColor } },
      grid: { top: 36, right: 16, bottom: 28, left: 46 },
      xAxis: { type: "category", data: sampled.map((p) => `+${p.step_hour}h`), axisLabel: { color: textColor } },
      yAxis: { type: "value", axisLabel: { color: textColor, formatter: "{value} kW" }, splitLine: { lineStyle: { color: lineColor, type: "dashed" } } },
      series: [
        { name: "Regression Forecast", type: "line", smooth: true, data: sampled.map((p) => p.regression_kw), lineStyle: { color: "#06B6D4", width: 2.5 } },
        { name: "Last-Week Baseline", type: "line", smooth: true, data: sampled.map((p) => p.baseline_kw), lineStyle: { color: "#2563EB", width: 2, type: "dashed" } },
        { name: "Expected Solar", type: "line", smooth: true, data: sampled.map((p) => p.solar_forecast_kw ?? 0), lineStyle: { color: "#10B981", width: 2 } },
      ],
    };
  }, [fcQuery.data, textColor, lineColor]);

  const reg = fcQuery.data?.regression_metrics;
  const base = fcQuery.data?.baseline_metrics;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
        <div>
          <h2 className="font-headline text-headline-sm">Local Chronological Demand Forecast</h2>
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Evaluated strictly on {fcQuery.data?.holdout_hours ?? 168}h chronological holdout from {fcQuery.data?.history_hours ?? 2160}h history ({fcQuery.data?.mode})
          </p>
        </div>
        <div className="flex gap-2">
          {(["24h", "7d", "30d"] as const).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHorizon(h)}
              className={`px-3 py-1.5 rounded-full text-label-sm uppercase ${horizon === h ? "bg-emerald-green text-on-emerald-green" : "bg-light-surface-container dark:bg-dark-surface-container"}`}
            >
              {h}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
          <h3 className="font-title text-title-md text-cyan-accent mb-2">Ridge Regression (Local Features Only)</h3>
          <div className="grid grid-cols-3 gap-2 font-mono text-mono-md">
            <div>MAE: {reg?.mae_kw ?? "—"} kW</div>
            <div>RMSE: {reg?.rmse_kw ?? "—"} kW</div>
            <div>MAPE: {reg?.mape_pct ?? "—"}%</div>
          </div>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
          <h3 className="font-title text-title-md text-dark-secondary mb-2">Same-Time-Last-Week Baseline</h3>
          <div className="grid grid-cols-3 gap-2 font-mono text-mono-md">
            <div>MAE: {base?.mae_kw ?? "—"} kW</div>
            <div>RMSE: {base?.rmse_kw ?? "—"} kW</div>
            <div>MAPE: {base?.mape_pct ?? "—"}%</div>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
        <EChartBox option={chartOption} className="w-full h-72" ariaLabel="Forecast comparison chart" />
      </div>
    </div>
  );
};
