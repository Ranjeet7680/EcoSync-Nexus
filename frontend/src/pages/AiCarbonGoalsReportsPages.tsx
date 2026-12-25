import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEcoSync } from "../context/EcoSyncContext";
import { apiFetch } from "../lib/api";

interface AiReply {
  site_id: string;
  language: "en" | "hi";
  engine_mode: string;
  answer: string;
  proposal: {
    title: string;
    category: string;
    schedule_summary: string;
    cost_assumptions: string;
    affected_device_names: string[];
    estimated_savings: number;
    currency: string;
    action_payload: Record<string, unknown>;
  } | null;
}

export const NexusAiPage: React.FC = () => {
  const { activeSiteId, language, setLanguage, pushToast, refreshAll } = useEcoSync();
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState<{ q: string; res: AiReply }[]>([]);
  const [decisionStatus, setDecisionStatus] = useState<Record<number, "approved" | "dismissed">>({});

  const askMut = useMutation({
    mutationFn: (qText: string) =>
      apiFetch<AiReply>("/api/nexus-ai/query", {
        method: "POST",
        body: JSON.stringify({ site_id: activeSiteId, question: qText, language }),
      }),
    onSuccess: (res, qText) => {
      setHistory((prev) => [...prev, { q: qText, res }]);
      setQuestion("");
    },
  });

  const approveMut = useMutation({
    mutationFn: ({ idx, prop }: { idx: number; prop: NonNullable<AiReply["proposal"]> }) =>
      apiFetch("/api/nexus-ai/approve", {
        method: "POST",
        body: JSON.stringify({ site_id: activeSiteId, title: prop.title, action_payload: prop.action_payload }),
      }).then(() => idx),
    onSuccess: (idx) => {
      setDecisionStatus((prev) => ({ ...prev, [idx]: "approved" }));
      refreshAll();
      pushToast("Proposal approved and recorded in activity log", "success");
    },
  });

  const dismissMut = useMutation({
    mutationFn: ({ idx, prop }: { idx: number; prop: NonNullable<AiReply["proposal"]> }) =>
      apiFetch("/api/nexus-ai/dismiss", {
        method: "POST",
        body: JSON.stringify({ site_id: activeSiteId, title: prop.title, action_payload: prop.action_payload }),
      }).then(() => idx),
    onSuccess: (idx) => {
      setDecisionStatus((prev) => ({ ...prev, [idx]: "dismissed" }));
      pushToast("Proposal dismissed — no site state changed", "info");
    },
  });

  const quickPrompts =
    language === "hi"
      ? [
          "सबसे सस्ता EV चार्जिंग समय क्या है?",
          "इस समय सबसे ज्यादा बिजली कौन सा उपकरण खर्च कर रहा है?",
          "अनुमानित मासिक बिल क्या है?",
          "क्या सोलर अधिशेष से पंप चला सकते हैं?",
        ]
      : [
          "What is the cheapest feasible EV charging time?",
          "Which device has the highest consumption right now?",
          "What is my projected monthly bill?",
          "How much available solar surplus do we have for the water pump?",
        ];

  return (
    <div className="flex flex-col gap-4 max-w-4xl mx-auto w-full">
      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-headline-sm">Nexus AI Site-Aware Assistant</h2>
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Mode: Local Rules-Based Engine (Zero API Key) · Bilingual English / हिन्दी
          </p>
        </div>
        <div className="flex gap-1 p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container">
          <button
            type="button"
            onClick={() => setLanguage("en")}
            className={`px-3 py-1 rounded-full text-label-sm ${language === "en" ? "bg-emerald-green text-on-emerald-green" : ""}`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLanguage("hi")}
            className={`px-3 py-1 rounded-full text-label-sm ${language === "hi" ? "bg-emerald-green text-on-emerald-green" : ""}`}
          >
            हिन्दी (Hindi)
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {quickPrompts.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => askMut.mutate(p)}
            className="px-3.5 py-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm hover:border-emerald-green/60"
          >
            {p}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (question.trim()) askMut.mutate(question.trim());
        }}
        className="flex gap-2"
      >
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={language === "hi" ? "साइट ऊर्जा के बारे में पूछें..." : "Ask Nexus AI about live load, top device, bill, solar, or EV charging..."}
          className="flex-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2.5 text-body-md"
        />
        <button
          type="submit"
          disabled={askMut.isPending}
          className="px-5 py-2.5 min-h-[44px] rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md"
        >
          Ask
        </button>
      </form>

      <div className="flex flex-col gap-3">
        {history.map((item, idx) => (
          <div key={idx} className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-3">
            <p className="font-title text-title-md text-cyan-accent">Q: {item.q}</p>
            <p className="font-body text-body-md">{item.res.answer}</p>
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Engine: {item.res.engine_mode}
            </span>

            {item.res.proposal && (
              <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-emerald-green/30 flex flex-col gap-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="font-title text-title-md">{item.res.proposal.title}</h3>
                  <span className="font-mono text-mono-sm text-emerald-green">
                    Save {item.res.proposal.currency}
                    {item.res.proposal.estimated_savings.toFixed(2)}
                  </span>
                </div>
                <p className="text-body-sm">Schedule: {item.res.proposal.schedule_summary}</p>
                <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Assumptions: {item.res.proposal.cost_assumptions} · Affected: {item.res.proposal.affected_device_names.join(", ")}
                </p>

                {decisionStatus[idx] ? (
                  <span className={`text-label-sm font-label ${decisionStatus[idx] === "approved" ? "text-emerald-green" : "text-light-on-surface-variant"}`}>
                    Status: {decisionStatus[idx].toUpperCase()}
                  </span>
                ) : (
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => approveMut.mutate({ idx, prop: item.res.proposal! })}
                      className="px-4 py-1.5 rounded-full bg-emerald-green text-on-emerald-green text-label-sm"
                    >
                      Approve & Apply
                    </button>
                    <button
                      type="button"
                      onClick={() => dismissMut.mutate({ idx, prop: item.res.proposal! })}
                      className="px-4 py-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-label-sm"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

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
        {(goalsQuery.data || []).map((g) => (
          <div key={g.id} className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <h3 className="font-title text-title-lg">{g.name}</h3>
              <span className="font-mono text-mono-md text-emerald-green">{g.progress_pct}%</span>
            </div>
            <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Measured: {g.current_value} {g.unit} / Target: {g.target_value} {g.unit}
            </p>
            <div className="w-full h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
              <div className="h-full bg-emerald-green" style={{ width: `${Math.min(100, g.progress_pct)}%` }} />
            </div>
          </div>
        ))}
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

  const handleDownload = async (fmt: "csv" | "xlsx" | "pdf") => {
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
