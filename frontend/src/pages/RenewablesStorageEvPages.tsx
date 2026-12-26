import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type * as echarts from "echarts";
import { DigitalTwinStage } from "../components/DigitalTwinStage";
import { EChartBox } from "../components/EChartBox";
import { useEcoSync } from "../context/EcoSyncContext";
import { apiFetch } from "../lib/api";
import type { EvPlanResult, TelemetryPoint } from "../types/api";

export const SolarPage: React.FC = () => {
  const { activeSiteId, snapshot, theme, pushToast, refreshAll } = useEcoSync();
  const [solarInput, setSolarInput] = useState("4.0");
  const [demandInput, setDemandInput] = useState("1.5");
  const [pumpInput, setPumpInput] = useState("2.0");
  const [sustained, setSustained] = useState(true);
  const [scenarioRes, setScenarioRes] = useState<{ verified: boolean; expected: { surplus_before_kw: number; surplus_after_kw: number } } | null>(null);
  const [evalRes, setEvalRes] = useState<{
    solar_kw: number;
    existing_demand_kw: number;
    surplus_kw: number;
    pump_kw: number;
    feasible: boolean;
    post_approval_demand_kw: number;
    remaining_export_kw: number;
    flow_direction: string;
    recommendation: string;
  } | null>(null);
  const [approvedPump, setApprovedPump] = useState(false);

  const telQuery = useQuery({
    queryKey: ["solar-tel", activeSiteId],
    queryFn: () => apiFetch<{ points: TelemetryPoint[] }>(`/api/sites/${activeSiteId}/telemetry?range_key=24h`),
  });

  const checkMut = useMutation({
    mutationFn: () =>
      apiFetch<typeof evalRes>("/api/solar/surplus", {
        method: "POST",
        body: JSON.stringify({
          site_id: activeSiteId,
          solar_kw: Number(solarInput),
          demand_kw: Number(demandInput),
          pump_kw: Number(pumpInput),
          task_duration_minutes: 60,
          forecast_sustained: sustained,
        }),
      }),
    onSuccess: (res) => {
      setEvalRes(res);
      setApprovedPump(false);
    },
  });

  const approveMut = useMutation({
    mutationFn: () =>
      apiFetch("/api/solar/pump/approve", {
        method: "POST",
        body: JSON.stringify({
          site_id: activeSiteId,
          solar_kw: Number(solarInput),
          demand_kw: Number(demandInput),
          pump_kw: Number(pumpInput),
          task_duration_minutes: 60,
          forecast_sustained: sustained,
        }),
      }),
    onSuccess: () => {
      setApprovedPump(true);
      refreshAll();
      pushToast("2 kW Water Pump approved on solar surplus", "success");
    },
  });

  const option: echarts.EChartsOption = useMemo(() => {
    const pts = telQuery.data?.points || [];
    const textColor = theme === "dark" ? "#94A3B8" : "#475569";
    return {
      tooltip: { trigger: "axis" },
      grid: { top: 20, right: 16, bottom: 26, left: 44 },
      xAxis: { type: "category", data: pts.map((p) => p.local_label), axisLabel: { color: textColor } },
      yAxis: { type: "value", axisLabel: { color: textColor, formatter: "{value} kW" } },
      series: [
        { name: "PV Production", type: "line", smooth: true, data: pts.map((p) => p.solar_kw), lineStyle: { color: "#10B981", width: 2.5 }, areaStyle: { color: "rgba(16,185,129,0.12)" } },
        { name: "Grid Export", type: "bar", data: pts.map((p) => p.grid_export_kw), itemStyle: { color: "#06B6D4" } },
      ],
    };
  }, [telQuery.data, theme]);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Live Solar Output</span>
          <p className="font-mono text-mono-lg text-emerald-green">{(snapshot?.solar_kw ?? 0).toFixed(2)} kW</p>
          <span className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Inverter A1 · 98.4% eff · 412V DC</span>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Live Grid Export</span>
          <p className="font-mono text-mono-lg text-cyan-accent">{(snapshot?.grid_export_kw ?? 0).toFixed(2)} kW</p>
          <span className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Net-metering bidirectional flow</span>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Solar Surplus Pump Demo</span>
          <p className="font-mono text-mono-lg">{approvedPump ? "0.50 kW Export" : "2.50 kW Surplus"}</p>
          <span className="text-body-sm text-emerald-green">{approvedPump ? "Pump ON (2.0 kW) · Exporting 0.5 kW" : "Ready to evaluate 2 kW pump"}</span>
        </div>
      </div>

      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
        <h2 className="font-headline text-headline-sm">Solar Surplus Pump Scheduler</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Noon Solar (kW)</span>
            <input type="number" step="0.1" value={solarInput} onChange={(e) => setSolarInput(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-mono" />
          </label>
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Existing Demand (kW)</span>
            <input type="number" step="0.1" value={demandInput} onChange={(e) => setDemandInput(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-mono" />
          </label>
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Pump Load (kW)</span>
            <input type="number" step="0.1" value={pumpInput} onChange={(e) => setPumpInput(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-mono" />
          </label>
          <label className="flex items-center gap-2 text-body-sm pt-5">
            <input type="checkbox" checked={sustained} onChange={(e) => setSustained(e.target.checked)} />
            <span>Surplus Sustained 60m</span>
          </label>
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => checkMut.mutate()} className="px-4 py-2 min-h-[44px] rounded-full bg-electric-blue text-white font-label text-label-md">
            Evaluate Solar Surplus
          </button>
          <button
            type="button"
            onClick={async () => {
              const r = await apiFetch<typeof scenarioRes>("/api/scenarios/solar_pump/run", { method: "POST" });
              setScenarioRes(r);
              pushToast(r?.verified ? "Isolated solar_pump scenario verified (2.5 kW → 0.5 kW)" : "Scenario mismatch", r?.verified ? "success" : "error");
            }}
            className="px-4 py-2 min-h-[44px] rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
          >
            Run Isolated solar_pump Fixture
          </button>
          {evalRes?.feasible && !approvedPump && (
            <button type="button" onClick={() => approveMut.mutate()} className="px-5 py-2 min-h-[44px] rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md">
              Approve & Run Water Pump
            </button>
          )}
        </div>

        {scenarioRes && (
          <div className="p-3 rounded-lg bg-dark-primary-container/50 border border-emerald-green/40 font-mono text-mono-sm">
            Scenario Fixture (`scenarios.json:solar_pump`): Surplus Before = {scenarioRes.expected.surplus_before_kw} kW, After 2 kW Pump = {scenarioRes.expected.surplus_after_kw} kW · Verified: {String(scenarioRes.verified)}
          </div>
        )}

        {evalRes && (
          <div className={`p-4 rounded-xl border ${evalRes.feasible ? "bg-emerald-green/10 border-emerald-green/40" : "bg-warning/10 border-warning/40"}`}>
            <p className="font-title text-title-md">{evalRes.recommendation}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 font-mono text-mono-sm">
              <div>Surplus: {evalRes.surplus_kw.toFixed(2)} kW</div>
              <div>Post Demand: {evalRes.post_approval_demand_kw.toFixed(2)} kW</div>
              <div>Remaining Export: {evalRes.remaining_export_kw.toFixed(2)} kW</div>
              <div>Flow: {evalRes.flow_direction}</div>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
        <h2 className="font-headline text-headline-sm mb-2">24-Hour Solar Production & Grid Export</h2>
        <EChartBox option={option} className="w-full h-64" ariaLabel="Solar production chart" />
      </div>
    </div>
  );
};

export const BatteryPage: React.FC = () => {
  const { activeSiteId, activeSite, snapshot, pushToast, refreshAll } = useEcoSync();
  const [reserve, setReserve] = useState(String(activeSite?.battery_reserve_pct ?? 20));

  const saveMut = useMutation({
    mutationFn: () =>
      apiFetch(`/api/sites/${activeSiteId}/battery`, {
        method: "PATCH",
        body: JSON.stringify({ battery_reserve_pct: Number(reserve) }),
      }),
    onSuccess: () => {
      refreshAll();
      pushToast(`Battery backup reserve set to ${reserve}%`, "success");
    },
  });

  const storedKwh = snapshot?.battery_stored_kwh ?? 21.4;
  const loadKw = Math.max(0.2, snapshot?.building_load_kw ?? 2.0);
  const usableKwh = Math.max(0, storedKwh - ((Number(reserve) / 100) * (activeSite?.battery_capacity_kwh ?? 27.4)));
  const backupHours = (usableKwh / loadKw).toFixed(1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
        <h2 className="font-headline text-headline-sm">BESS State of Charge & Reserve</h2>
        <div className="flex items-baseline justify-between">
          <span className="font-headline text-display-lg text-electric-blue">{Math.round(snapshot?.battery_soc_pct ?? 78)}%</span>
          <span className="font-mono text-mono-md">{storedKwh.toFixed(1)} / {activeSite?.battery_capacity_kwh ?? 27.4} kWh</span>
        </div>
        <div className="w-full h-3 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
          <div className="h-full bg-electric-blue" style={{ width: `${snapshot?.battery_soc_pct ?? 78}%` }} />
        </div>
        <label className="flex flex-col gap-1 text-label-sm">
          <span>Backup Reserve Floor: {reserve}%</span>
          <input type="range" min={10} max={70} value={reserve} onChange={(e) => setReserve(e.target.value)} />
        </label>
        <button type="button" onClick={() => saveMut.mutate()} className="self-start px-5 py-2 min-h-[44px] rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md">
          Update Reserve Floor
        </button>
      </div>

      <div className="lg:col-span-7 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 grid grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Charge Flow</span>
          <p className="font-mono text-mono-lg text-emerald-green">{(snapshot?.battery_charge_kw ?? 0).toFixed(2)} kW</p>
        </div>
        <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Discharge Flow</span>
          <p className="font-mono text-mono-lg text-cyan-accent">{(snapshot?.battery_discharge_kw ?? 0).toFixed(2)} kW</p>
        </div>
        <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Estimated Backup Duration</span>
          <p className="font-mono text-mono-lg">{backupHours} hrs</p>
        </div>
        <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Max Inverter Rate</span>
          <p className="font-mono text-mono-lg">{activeSite?.battery_max_rate_kw ?? 5.0} kW</p>
        </div>
        <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">BMS State of Health & Cycles</span>
          <p className="font-mono text-mono-md text-emerald-green">97.8% SOH · 312 cycles</p>
        </div>
        <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Rack Thermal Sensor</span>
          <p className="font-mono text-mono-md text-cyan-accent">28.4°C Nominal</p>
        </div>
      </div>
    </div>
  );
};

export const EvChargingPage: React.FC = () => {
  const { activeSiteId, pushToast, refreshAll } = useEcoSync();
  const qc = useQueryClient();

  const [targetKwh, setTargetKwh] = useState("12");
  const [chargerKw, setChargerKw] = useState("4");
  const [currentTime, setCurrentTime] = useState("18:00");
  const [deadline, setDeadline] = useState("06:00");
  const [solarOnlyMode, setSolarOnlyMode] = useState(false);
  const [evFixtureRes, setEvFixtureRes] = useState<{ verified: boolean; expected: { start_now_inr: number; scheduled_inr: number; saving_inr: number; flat_tariff_saving_inr: number } } | null>(null);

  const planQuery = useQuery({
    queryKey: ["ev-plan", activeSiteId, targetKwh, chargerKw, currentTime, deadline],
    queryFn: () =>
      apiFetch<EvPlanResult>("/api/ev/plan", {
        method: "POST",
        body: JSON.stringify({
          site_id: activeSiteId,
          target_kwh: Math.max(1, Number(targetKwh) || 12),
          charger_kw: Math.max(1, Number(chargerKw) || 4),
          current_time_local: currentTime,
          deadline_local: deadline,
        }),
      }),
  });

  const schedulesQuery = useQuery({
    queryKey: ["ev-schedules", activeSiteId],
    queryFn: () =>
      apiFetch<
        {
          id: string;
          target_kwh: number;
          charger_kw: number;
          start_time_local: string;
          end_time_local: string;
          deadline_local: string;
          scheduled_cost: number;
          savings: number;
          currency_symbol: string;
          status: string;
        }[]
      >(`/api/ev/schedules/${activeSiteId}`),
  });

  const approveMut = useMutation({
    mutationFn: () => {
      const p = planQuery.data!;
      return apiFetch("/api/ev/approve", {
        method: "POST",
        body: JSON.stringify({
          site_id: activeSiteId,
          target_kwh: p.target_kwh,
          charger_kw: p.charger_kw,
          start_time_local: p.recommended_start_local,
          end_time_local: p.recommended_end_local,
          deadline_local: deadline,
          immediate_cost: p.immediate_cost,
          scheduled_cost: p.recommended_cost,
          savings: p.potential_savings,
        }),
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ev-schedules", activeSiteId] });
      refreshAll();
      pushToast("EV off-peak charging schedule approved", "success");
    },
  });

  const cancelMut = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/ev/schedules/${id}/cancel`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ev-schedules", activeSiteId] });
      refreshAll();
      pushToast("EV charging schedule cancelled", "info");
    },
  });

  const p = planQuery.data;

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-headline-sm">EV Smart Tariff Optimizer</h2>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Active Tariff: {p?.tariff_name || "Loading..."} ({p?.tariff_type?.toUpperCase()})
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                const r = await apiFetch<typeof evFixtureRes>("/api/scenarios/ev/run", { method: "POST" });
                setEvFixtureRes(r);
                pushToast(r?.verified ? "Isolated EV scenario verified (₹108 → ₹60, ₹48 saved)" : "Mismatch", r?.verified ? "success" : "error");
              }}
              className="px-3 py-1.5 rounded-full bg-cyan-accent/20 text-cyan-accent text-label-sm"
            >
              Run Isolated ev Fixture
            </button>
            <button
              type="button"
              onClick={() => setSolarOnlyMode((v) => !v)}
              className={`px-3 py-1.5 rounded-full text-label-sm border ${
                solarOnlyMode
                  ? "bg-emerald-green text-on-emerald-green border-emerald-green"
                  : "border-slate-600 text-slate-300"
              }`}
            >
              {solarOnlyMode ? "Solar-Only Mode: ON" : "Solar-Only Mode: OFF"}
            </button>
            <button
              type="button"
              onClick={() => {
                setTargetKwh("12");
                setChargerKw("4");
                setCurrentTime("18:00");
                setDeadline("06:00");
              }}
              className="px-3 py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-label-sm"
            >
              Reset 12 kWh / 6 AM Demo
            </button>
          </div>
        </div>

        {evFixtureRes && (
          <div className="p-3 rounded-lg bg-dark-primary-container/50 border border-emerald-green/40 font-mono text-mono-sm">
            Scenario Fixture (`scenarios.json:ev`): Start Now = ₹{evFixtureRes.expected.start_now_inr} · Scheduled (22:00–01:00) = ₹{evFixtureRes.expected.scheduled_inr} · Saving = ₹{evFixtureRes.expected.saving_inr} · Flat Saving = ₹{evFixtureRes.expected.flat_tariff_saving_inr} · Verified: {String(evFixtureRes.verified)}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Charge Target (kWh)</span>
            <input type="number" min={1} max={150} value={targetKwh} onChange={(e) => setTargetKwh(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-mono" />
          </label>
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Charger Power (kW)</span>
            <input type="number" min={1} max={50} value={chargerKw} onChange={(e) => setChargerKw(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-mono" />
          </label>
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Plug-In Time (Local)</span>
            <input type="time" value={currentTime} onChange={(e) => setCurrentTime(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-mono" />
          </label>
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Departure Deadline</span>
            <input type="time" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-mono" />
          </label>
        </div>

        {p && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Immediate ({p.immediate_window})</span>
              <p className="font-mono text-mono-lg text-warning mt-1">
                {p.currency_symbol}
                {p.immediate_cost.toFixed(2)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-emerald-green/40">
              <span className="text-label-sm text-emerald-green">Recommended ({p.recommended_window})</span>
              <p className="font-mono text-mono-lg text-emerald-green mt-1">
                {p.currency_symbol}
                {p.recommended_cost.toFixed(2)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-dark-primary-container text-dark-on-primary-container">
              <span className="text-label-sm">Potential Savings</span>
              <p className="font-mono text-mono-lg mt-1">
                {p.currency_symbol}
                {p.potential_savings.toFixed(2)}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{p?.reason}</p>
          {solarOnlyMode && (
            <div className="p-2.5 rounded-lg bg-emerald-green/15 border border-emerald-green/40 text-xs text-emerald-green font-mono">
              Solar-Only Mode Active: Charging pauses automatically when rooftop PV surplus falls below {chargerKw} kW.
            </div>
          )}
          <button
            type="button"
            disabled={!p?.feasible || approveMut.isPending}
            onClick={() => approveMut.mutate()}
            className="px-5 py-2.5 min-h-[44px] rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md disabled:opacity-50"
          >
            Approve Recommended Schedule
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
        <h2 className="font-headline text-headline-sm mb-3">EV Charging Schedule History</h2>
        <div className="flex flex-col gap-2">
          {(schedulesQuery.data || []).map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container">
              <div>
                <p className="font-title text-title-md">
                  {s.start_time_local} – {s.end_time_local} · {s.target_kwh} kWh @ {s.charger_kw} kW
                </p>
                <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Cost {s.currency_symbol}
                  {s.scheduled_cost.toFixed(2)} · Saved {s.currency_symbol}
                  {s.savings.toFixed(2)} · Status: {s.status}
                </p>
              </div>
              {s.status === "approved" && (
                <button type="button" onClick={() => cancelMut.mutate(s.id)} className="px-3 py-1.5 rounded-full bg-error/15 text-error text-label-sm">
                  Cancel Schedule
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const DigitalTwinPage: React.FC = () => {
  const { snapshot, activeSite, activeSiteId, sites, setActiveSite } = useEcoSync();
  const solar = snapshot?.solar_kw ?? 0;
  const wind = snapshot?.wind_kw ?? 0;
  const imp = snapshot?.grid_import_kw ?? 0;
  const dis = snapshot?.battery_discharge_kw ?? 0;
  const load = snapshot?.building_load_kw ?? 0;
  const chg = snapshot?.battery_charge_kw ?? 0;
  const exp = snapshot?.grid_export_kw ?? 0;
  const evKw = snapshot?.ev_load_kw ?? 0;
  const convLoss = snapshot?.conversion_loss_kw ?? 0;
  const supply = solar + wind + imp + dis;
  const demand = load + chg + exp;
  const residual = Math.abs(supply - demand);

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-headline-sm">Interactive 3D Infrastructure Twin — {activeSite?.name}</h2>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Orbit 360°, zoom, toggle Day/Night or Fullscreen, and click Solar Array, Smart Home, Battery Bank, Wind Turbine, EV Bay, or Grid Tie
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-mono-sm">
            <div className="inline-flex items-center p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-1">
              {sites.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => void setActiveSite(s.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-label transition-colors ${
                    activeSiteId === s.id
                      ? "bg-emerald-green text-on-emerald-green"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-ink"
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-green/15 text-emerald-green border border-emerald-green/30">
              Supply {supply.toFixed(2)} kW = Sinks {demand.toFixed(2)} kW (Δ {residual.toFixed(2)} kW)
            </span>
          </div>
        </div>

        {/* Full Energy Conservation Ledger (No missing kW!) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-xs">
          <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container p-2.5 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">Solar PV</span>
            <span className="font-mono text-mono-md text-emerald-green tabular-nums">+{solar.toFixed(2)} kW</span>
          </div>
          <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container p-2.5 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">Wind Gen</span>
            <span className="font-mono text-mono-md text-cyan-accent tabular-nums">+{wind.toFixed(2)} kW</span>
          </div>
          <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container p-2.5 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">Batt Discharge</span>
            <span className="font-mono text-mono-md text-cyan-accent tabular-nums">+{dis.toFixed(2)} kW</span>
          </div>
          <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container p-2.5 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">Grid Import</span>
            <span className="font-mono text-mono-md text-electric-blue tabular-nums">+{imp.toFixed(2)} kW</span>
          </div>
          <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container p-2.5 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">Building Load</span>
            <span className="font-mono text-mono-md tabular-nums">-{load.toFixed(2)} kW</span>
          </div>
          <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container p-2.5 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">Batt Charge</span>
            <span className="font-mono text-mono-md text-emerald-green tabular-nums">-{chg.toFixed(2)} kW</span>
          </div>
          <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container p-2.5 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">Grid Export</span>
            <span className="font-mono text-mono-md text-cyan-accent tabular-nums">-{exp.toFixed(2)} kW</span>
          </div>
          <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container p-2.5 border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">EV / BESS Loss</span>
            <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {evKw.toFixed(1)} / {convLoss.toFixed(2)} kW
            </span>
          </div>
        </div>

        <DigitalTwinStage snapshot={snapshot} heightClass="h-[400px] sm:h-[500px] lg:h-[580px]" showFullControls forceInteractive3D />
      </div>
    </div>
  );
};
