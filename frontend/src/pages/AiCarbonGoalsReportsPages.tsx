import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEcoSync } from "../context/EcoSyncContext";
import { apiFetch } from "../lib/api";

export { NexusAiWorkspacePage as NexusAiPage } from "./NexusAiWorkspacePage";

export const OptimizationPage: React.FC = () => {
  const { activeSiteId, pushToast, refreshAll } = useEcoSync();
  const qc = useQueryClient();

  const optQuery = useQuery({
    queryKey: ["optimizations", activeSiteId],
    queryFn: () =>
      apiFetch<
        {
          id: string;
          title: string;
          category: string;
          description: string;
          schedule_summary: string;
          cost_assumptions: string;
          estimated_daily_savings: number;
          currency_symbol: string;
          status: string;
        }[]
      >(`/api/sites/${activeSiteId}/optimizations`),
  });

  const actMut = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "approve" | "dismiss" | "undo" }) =>
      apiFetch(`/api/optimizations/${id}/${action}`, { method: "POST" }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["optimizations", activeSiteId] });
      refreshAll();
      pushToast(`Optimization ${vars.action} completed`, "success");
    },
  });

  return (
    <div className="flex flex-col gap-4">
      {(optQuery.data || []).map((o) => (
        <article key={o.id} className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-accent/20 text-cyan-accent text-label-sm uppercase">{o.category}</span>
              <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-label-sm">{o.status}</span>
            </div>
            <h2 className="font-headline text-headline-sm">{o.title}</h2>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">{o.description}</p>
            <p className="font-mono text-mono-sm text-emerald-green mt-1">
              {o.schedule_summary} · {o.cost_assumptions} · Est. Savings {o.currency_symbol}
              {o.estimated_daily_savings.toFixed(2)}/day
            </p>
          </div>
          <div className="flex gap-2">
            {o.status === "pending" ? (
              <>
                <button type="button" onClick={() => actMut.mutate({ id: o.id, action: "approve" })} className="px-4 py-2 rounded-full bg-emerald-green text-on-emerald-green text-label-sm">
                  Approve
                </button>
                <button type="button" onClick={() => actMut.mutate({ id: o.id, action: "dismiss" })} className="px-4 py-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-label-sm">
                  Dismiss
                </button>
              </>
            ) : (
              <button type="button" onClick={() => actMut.mutate({ id: o.id, action: "undo" })} className="px-4 py-2 rounded-full bg-warning/20 text-warning text-label-sm">
                Undo
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
};

export const CarbonPage: React.FC = () => {
  const { activeSiteId } = useEcoSync();
  const cQuery = useQuery({
    queryKey: ["carbon", activeSiteId],
    queryFn: () =>
      apiFetch<{
        grid_emission_factor_kg_per_kwh: number;
        assumptions: string[];
        current_period_emissions_kg: number;
        current_period_avoided_kg: number;
        previous_period_emissions_kg: number;
        previous_period_avoided_kg: number;
        net_intensity_kg_per_sqm: number;
      }>(`/api/sites/${activeSiteId}/carbon`),
  });

  const d = cQuery.data;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Avoided Carbon (15d)</span>
          <p className="font-mono text-mono-lg text-emerald-green">{d?.current_period_avoided_kg ?? 0} kg</p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Scope-2 Grid Emissions (15d)</span>
          <p className="font-mono text-mono-lg text-warning">{d?.current_period_emissions_kg ?? 0} kg</p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Grid Emission Factor</span>
          <p className="font-mono text-mono-lg text-cyan-accent">{d?.grid_emission_factor_kg_per_kwh ?? 0} kg/kWh</p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Intensity / m²</span>
          <p className="font-mono text-mono-lg">{d?.net_intensity_kg_per_sqm ?? 0} kg/m²</p>
        </div>
      </div>

      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
        <h2 className="font-headline text-headline-sm mb-2">Visible Methodology & Emission Assumptions</h2>
        <ul className="list-disc pl-5 text-body-md flex flex-col gap-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {(d?.assumptions || []).map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export const GoalsPage: React.FC = () => {
  const { activeSiteId, pushToast } = useEcoSync();
  const qc = useQueryClient();
  const [name, setName] = useState("Peak Solar Offset Goal");
  const [target, setTarget] = useState("90");

  const goalsQuery = useQuery({
    queryKey: ["goals", activeSiteId],
    queryFn: () =>
      apiFetch<{ id: string; name: string; goal_type: string; target_value: number; current_value: number; unit: string; progress_pct: number }[]>(
        `/api/sites/${activeSiteId}/goals`,
      ),
  });

  const addMut = useMutation({
    mutationFn: () =>
      apiFetch(`/api/sites/${activeSiteId}/goals`, {
        method: "POST",
        body: JSON.stringify({ name, goal_type: "grid_independence", target_value: Number(target), unit: "%" }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["goals", activeSiteId] });
      pushToast("Energy goal added", "success");
    },
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-wrap gap-3 items-center">
        <input value={name} onChange={(e) => setName(e.target.value)} className="flex-1 min-w-[200px] rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2 text-body-sm" />
        <input type="number" value={target} onChange={(e) => setTarget(e.target.value)} className="w-28 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2 font-mono text-body-sm" />
        <button type="button" onClick={() => addMut.mutate()} className="px-4 py-2 min-h-[42px] rounded-full bg-emerald-green text-on-emerald-green text-label-sm">
          Add Goal
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(goalsQuery.data || []).map((g) => {
          const pct = Math.min(100, Math.round(g.progress_pct));
          const ringOffset = Math.round(150 * (1 - pct / 100));
          const badge = pct >= 90 ? "Eco Champion Badge" : pct >= 60 ? "Milestone Track" : "In Progress";
          return (
            <div key={g.id} className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex items-center justify-between gap-4">
              <div className="flex-1 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-title text-title-lg">{g.name}</h3>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-green/15 text-emerald-green text-[10px] font-label">{badge}</span>
                </div>
                <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Measured: {g.current_value} {g.unit} / Target: {g.target_value} {g.unit}
                </p>
                <div className="w-full h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                  <div className="h-full bg-emerald-green" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
                  <circle cx="28" cy="28" r="24" stroke="currentColor" strokeWidth="5" fill="none" className="text-slate-800" />
                  <circle cx="28" cy="28" r="24" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeDasharray={150} strokeDashoffset={ringOffset} fill="none" className="text-emerald-green" />
                </svg>
                <span className="font-mono text-xs text-emerald-green absolute">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ReportsPage: React.FC = () => {
  const { activeSiteId, sites, setActiveSite } = useEcoSync();
  const [startDate, setStartDate] = useState("2026-11-24");
  const [endDate, setEndDate] = useState("2026-12-23");

  const previewQuery = useQuery({
    queryKey: ["report-preview", activeSiteId, startDate, endDate],
    queryFn: () =>
      apiFetch<{
        summary: {
          site_name: string;
          currency: string;
          currency_symbol: string;
          interval_count: number;
          total_solar_kwh: number;
          total_load_kwh: number;
          total_import_kwh: number;
          total_export_kwh: number;
          net_amount: number;
          carbon_saved_kg: number;
        };
        sample_rows: { timestamp_utc: string; solar_kw: number; building_load_kw: number; grid_import_kw: number; grid_export_kw: number; battery_soc_pct: number }[];
      }>(`/api/sites/${activeSiteId}/reports/preview?start_date=${startDate}&end_date=${endDate}`),
  });

  const s = previewQuery.data?.summary;

  const handleDownload = async (fmt: "csv" | "xlsx" | "pdf" | "json" | "png") => {
    if (fmt === "json") {
      const payload = {
        brand: "EcoSync Nexus v5.0 — Nexora Team",
        generated_utc: new Date().toISOString(),
        timezone: "Asia/Kolkata",
        site_id: activeSiteId,
        range: { startDate, endDate },
        report: previewQuery.data,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8;" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `ecosync-backup-${activeSiteId}-${startDate}.json`;
      a.click();
      return;
    }
    if (fmt === "png") {
      const c = document.createElement("canvas");
      c.width = 960;
      c.height = 420;
      const ctx = c.getContext("2d");
      if (ctx && s) {
        ctx.fillStyle = "#050B14";
        ctx.fillRect(0, 0, 960, 420);
        ctx.fillStyle = "#10D99A";
        ctx.font = "bold 26px sans-serif";
        ctx.fillText(`EcoSync Nexus Report · ${s.site_name}`, 36, 52);
        ctx.fillStyle = "#94A8C0";
        ctx.font = "16px monospace";
        ctx.fillText(`Period (IST/UTC): ${startDate} -> ${endDate} · Generated: ${new Date().toISOString()}`, 36, 86);
        ctx.fillStyle = "#F4F8FF";
        ctx.font = "20px monospace";
        ctx.fillText(`Solar: ${s.total_solar_kwh} kWh   |   Load: ${s.total_load_kwh} kWh`, 36, 150);
        ctx.fillText(`Grid Imp/Exp: ${s.total_import_kwh} / ${s.total_export_kwh} kWh`, 36, 196);
        ctx.fillText(`Net Amount: ${s.currency_symbol}${s.net_amount}   |   CO2e Saved: ${s.carbon_saved_kg} kg`, 36, 242);
        ctx.fillStyle = "#00D9FF";
        ctx.font = "15px sans-serif";
        ctx.fillText("Developed by Nexora Team · Team Leader — Ranjeet Kumar", 36, 376);
        const a = document.createElement("a");
        a.href = c.toDataURL("image/png");
        a.download = `ecosync-summary-${activeSiteId}-${startDate}.png`;
        a.click();
      }
      return;
    }

    const exportUrl = `/api/sites/${activeSiteId}/reports/export?format=${fmt}&start_date=${startDate}&end_date=${endDate}`;
    try {
      const res = await fetch(exportUrl);
      const ct = res.headers.get("content-type") || "";
      if (res.ok && !ct.includes("text/html")) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `ecosync-${activeSiteId}-${startDate}-to-${endDate}.${fmt}`;
        a.click();
        URL.revokeObjectURL(url);
        return;
      }
    } catch {
      // fall through to client-side report export
    }

    const rows = previewQuery.data?.sample_rows || [];
    if (fmt === "pdf") {
      window.print();
      return;
    }
    const header = "timestamp_utc,solar_kw,building_load_kw,grid_import_kw,grid_export_kw,battery_soc_pct";
    const lines = rows.map(
      (r) => `${r.timestamp_utc},${r.solar_kw},${r.building_load_kw},${r.grid_import_kw},${r.grid_export_kw},${r.battery_soc_pct}`,
    );
    const content = [header, ...lines].join("\n");
    const mime = fmt === "csv" ? "text/csv;charset=utf-8;" : "application/vnd.ms-excel;charset=utf-8;";
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ecosync-${activeSiteId}-${startDate}-to-${endDate}.${fmt === "csv" ? "csv" : "xls"}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap gap-3">
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Site</span>
            <select value={activeSiteId} onChange={(e) => setActiveSite(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2">
              {sites.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Start Date (UTC)</span>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-mono" />
          </label>
          <label className="flex flex-col gap-1 text-label-sm">
            <span>End Date (IST)</span>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-mono" />
          </label>
          <div className="flex items-end gap-1.5">
            <button type="button" onClick={() => { setStartDate("2026-12-01"); setEndDate("2026-12-23"); }} className="px-3 py-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-label-sm border border-light-outline-variant dark:border-dark-outline-variant">
              Dec 1–23
            </button>
            <button type="button" onClick={() => { setStartDate("2026-11-24"); setEndDate("2026-12-23"); }} className="px-3 py-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-label-sm border border-light-outline-variant dark:border-dark-outline-variant">
              30D
            </button>
            <button type="button" onClick={() => { setStartDate("2026-09-25"); setEndDate("2026-12-23"); }} className="px-3 py-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-label-sm border border-light-outline-variant dark:border-dark-outline-variant">
              Full 90D
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void handleDownload("csv")} className="px-4 py-2.5 min-h-[44px] inline-flex items-center rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:border-emerald-green/60">
            Download CSV
          </button>
          <button type="button" onClick={() => void handleDownload("xlsx")} className="px-4 py-2.5 min-h-[44px] inline-flex items-center rounded-full bg-electric-blue text-white font-label text-label-sm hover:opacity-90">
            Download XLSX
          </button>
          <button type="button" onClick={() => void handleDownload("pdf")} className="px-4 py-2.5 min-h-[44px] inline-flex items-center rounded-full bg-emerald-green text-on-emerald-green font-label text-label-sm hover:opacity-90">
            Download PDF
          </button>
          <button type="button" onClick={() => void handleDownload("png")} className="px-4 py-2.5 min-h-[44px] inline-flex items-center rounded-full border border-cyan-accent/40 text-cyan-accent font-label text-label-sm">
            Summary PNG
          </button>
          <button type="button" onClick={() => void handleDownload("json")} className="px-4 py-2.5 min-h-[44px] inline-flex items-center rounded-full border border-purple-accent/40 text-purple-accent font-label text-label-sm">
            JSON Backup
          </button>
        </div>
      </div>

      {s && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Solar Total</span>
            <p className="font-mono text-mono-lg text-emerald-green">{s.total_solar_kwh} kWh</p>
          </div>
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Load Total</span>
            <p className="font-mono text-mono-lg">{s.total_load_kwh} kWh</p>
          </div>
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Import / Export</span>
            <p className="font-mono text-mono-md">{s.total_import_kwh} / {s.total_export_kwh} kWh</p>
          </div>
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Net Bill</span>
            <p className="font-mono text-mono-lg text-cyan-accent">
              {s.currency_symbol}
              {s.net_amount}
            </p>
          </div>
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Avoided CO2e</span>
            <p className="font-mono text-mono-lg text-emerald-green">{s.carbon_saved_kg} kg</p>
          </div>
        </div>
      )}

      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 overflow-x-auto">
        <h3 className="font-headline text-headline-sm mb-3">Report Preview ({s?.interval_count ?? 0} filtered intervals)</h3>
        <table className="w-full text-left text-body-sm font-mono">
          <thead>
            <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <th className="py-2 pr-3">UTC Timestamp</th>
              <th className="py-2 pr-3">Solar kW</th>
              <th className="py-2 pr-3">Load kW</th>
              <th className="py-2 pr-3">Import kW</th>
              <th className="py-2 pr-3">Export kW</th>
              <th className="py-2">SoC %</th>
            </tr>
          </thead>
          <tbody>
            {(previewQuery.data?.sample_rows || []).map((r) => (
              <tr key={r.timestamp_utc} className="border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                <td className="py-2 pr-3">{r.timestamp_utc.slice(0, 16)}</td>
                <td className="py-2 pr-3 text-emerald-green">{r.solar_kw.toFixed(2)}</td>
                <td className="py-2 pr-3">{r.building_load_kw.toFixed(2)}</td>
                <td className="py-2 pr-3">{r.grid_import_kw.toFixed(2)}</td>
                <td className="py-2 pr-3 text-cyan-accent">{r.grid_export_kw.toFixed(2)}</td>
                <td className="py-2">{r.battery_soc_pct.toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
