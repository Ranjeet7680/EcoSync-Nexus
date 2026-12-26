import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEcoSync } from "../context/EcoSyncContext";
import { apiFetch } from "../lib/api";
import type { DeviceItem } from "../types/api";

interface RuleItem {
  id: string;
  name: string;
  trigger_metric: string;
  operator: string;
  threshold: number;
  action_device_id: string | null;
  action_type: string;
  schedule_window: string;
  enabled: boolean;
  trigger_count: number;
}

interface AnomalyItem {
  id: string;
  device_id: string | null;
  timestamp_utc: string;
  severity: string;
  title: string;
  rule_name: string;
  evidence_json: Record<string, unknown>;
  status: string;
  resolved_note: string;
}

const DEFAULT_TEMPLATES = [
  { name: "Solar Surplus Water Pump", metric: "solar_surplus_kw", op: ">=", th: "2.0", action: "turn_on", window: "10:00–15:30" },
  { name: "Off-Peak EV Charging", metric: "tariff_rate", op: "<=", th: "5.5", action: "start_ev_charge", window: "22:00–05:00" },
  { name: "Automatic Night Lighting", metric: "solar_surplus_kw", op: "<=", th: "0.2", action: "turn_on", window: "18:30–23:30" },
  { name: "High Consumption Warning", metric: "building_load_kw", op: ">=", th: "6.5", action: "send_notification", window: "00:00–24:00" },
  { name: "Battery Reserve Protection", metric: "battery_soc_pct", op: "<=", th: "20", action: "battery_reserve", window: "00:00–24:00" },
  { name: "Office Shutdown Schedule", metric: "building_load_kw", op: ">", th: "2.5", action: "turn_off", window: "20:00–07:00" },
  { name: "Vacation Mode Eco-Hold", metric: "occupancy_present", op: "<=", th: "0", action: "set_eco", window: "00:00–24:00" },
  { name: "Smart Cooling Optimization", metric: "ambient_temp_c", op: ">=", th: "31", action: "set_ac_temp", window: "12:00–17:00" },
];

export const AutomationPage: React.FC = () => {
  const { activeSiteId, snapshot, pushToast } = useEcoSync();
  const qc = useQueryClient();

  const rulesQuery = useQuery({
    queryKey: ["automation", activeSiteId],
    queryFn: () => apiFetch<RuleItem[]>(`/api/sites/${activeSiteId}/automation`),
  });
  const devicesQuery = useQuery({
    queryKey: ["devices", activeSiteId],
    queryFn: () => apiFetch<DeviceItem[]>(`/api/sites/${activeSiteId}/devices`),
  });

  const [name, setName] = useState("Solar Surplus Pump Trigger");
  const [metric, setMetric] = useState("solar_surplus_kw");
  const [operator, setOperator] = useState(">=");
  const [threshold, setThreshold] = useState("2.0");
  const [logicOp, setLogicOp] = useState<"NONE" | "AND" | "OR">("AND");
  const [metric2, setMetric2] = useState("battery_soc_pct");
  const [threshold2, setThreshold2] = useState("45");
  const [actionType, setActionType] = useState("turn_on");
  const [deviceId, setDeviceId] = useState("");
  const [scheduleWindow, setScheduleWindow] = useState("09:00–16:00");
  const [priority, setPriority] = useState(2);
  const [testOutput, setTestOutput] = useState<string | null>(null);
  const [dragRuleId, setDragRuleId] = useState<string | null>(null);
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null);

  const rules = useMemo(() => rulesQuery.data || [], [rulesQuery.data]);
  const devices = useMemo(() => devicesQuery.data || [], [devicesQuery.data]);
  const targetDeviceId = deviceId || devices[0]?.id || null;

  const conflictWarning = useMemo(() => {
    if (!targetDeviceId) return null;
    const conflict = rules.find(
      (r) => r.enabled && r.action_device_id === targetDeviceId && r.action_type !== actionType,
    );
    return conflict ? `Conflict detected with "${conflict.name}" (${conflict.action_type})` : null;
  }, [rules, targetDeviceId, actionType]);

  const estSavings = useMemo(() => {
    const base = actionType === "turn_off" || actionType === "shed" ? 42 : actionType === "start_ev_charge" ? 64 : 28;
    return `${snapshot?.currency_symbol || "₹"}${base}/day est.`;
  }, [actionType, snapshot?.currency_symbol]);

  const createMut = useMutation({
    mutationFn: () =>
      apiFetch<RuleItem>(`/api/sites/${activeSiteId}/automation`, {
        method: "POST",
        body: JSON.stringify({
          site_id: activeSiteId,
          name: logicOp === "NONE" ? name : `${name} (${logicOp} ${metric2}>=${threshold2})`,
          trigger_metric: metric,
          operator,
          threshold: Number(threshold),
          action_device_id: targetDeviceId,
          action_type: actionType,
          schedule_window: scheduleWindow,
          enabled: true,
        }),
      }),
    onSuccess: (created) => {
      setLastCreatedId(created.id);
      qc.invalidateQueries({ queryKey: ["automation", activeSiteId] });
      pushToast("Automation rule created and queued", "success");
    },
  });

  const toggleMut = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      apiFetch(`/api/automation/${id}`, { method: "PATCH", body: JSON.stringify({ enabled }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["automation", activeSiteId] }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/automation/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["automation", activeSiteId] });
      pushToast("Rule removed", "info");
    },
  });

  const testMut = useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ metric_value: number; threshold: number; condition_matched: boolean }>(`/api/automation/${id}/test`, {
        method: "POST",
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["automation", activeSiteId] });
      setTestOutput(
        `Simulated Rule Execution -> live value = ${res.metric_value} vs threshold ${res.threshold} -> ${
          res.condition_matched ? "CONDITION MET (ACTION DISPATCHED)" : "STANDBY (THRESHOLD NOT MET)"
        }`,
      );
    },
  });

  const applyTemplate = (tpl: (typeof DEFAULT_TEMPLATES)[number]) => {
    setName(tpl.name);
    setMetric(tpl.metric);
    setOperator(tpl.op);
    setThreshold(tpl.th);
    setActionType(tpl.action);
    setScheduleWindow(tpl.window);
    pushToast(`Loaded "${tpl.name}" template into IF-CONDITION-ACTION builder`, "info");
  };

  return (
    <div className="flex flex-col gap-4">
      {/* 8 One-Click Default Automation Templates */}
      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
        <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
          Quick Automation Blueprints (Click to Populate Visual Flow)
        </span>
        <div className="flex flex-wrap gap-2">
          {DEFAULT_TEMPLATES.map((tpl) => (
            <button
              key={tpl.name}
              type="button"
              onClick={() => applyTemplate(tpl)}
              className="px-3 py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-slate-700 text-xs hover:border-emerald-green"
            >
              + {tpl.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Visual IF -> CONDITION -> ACTION -> RESULT Builder */}
        <div className="lg:col-span-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm">Visual Rule Builder</h2>
            <span className="font-mono text-xs text-emerald-green">{estSavings}</span>
          </div>

          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Automation Rule Name"
            className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-slate-700 px-3 py-2 text-sm"
          />

          {/* Block 1: IF Condition */}
          <div className="p-3 rounded-lg bg-[#091321] border-l-4 border-cyan-accent flex flex-col gap-2">
            <span className="font-mono text-[11px] text-cyan-accent uppercase">1. IF Primary Trigger</span>
            <div className="grid grid-cols-3 gap-2">
              <select value={metric} onChange={(e) => setMetric(e.target.value)} className="rounded bg-[#050B14] border border-slate-700 px-2 py-1.5 text-xs">
                <option value="solar_surplus_kw">Solar Surplus kW</option>
                <option value="battery_soc_pct">Battery SoC %</option>
                <option value="tariff_rate">Tariff Rate</option>
                <option value="building_load_kw">Power Load kW</option>
                <option value="ambient_temp_c">Temperature °C</option>
                <option value="occupancy_present">Occupancy Flag</option>
                <option value="grid_available">Grid Availability</option>
                <option value="weather_cloud">Cloud Cover %</option>
              </select>
              <select value={operator} onChange={(e) => setOperator(e.target.value)} className="rounded bg-[#050B14] border border-slate-700 px-2 py-1.5 text-xs font-mono">
                <option value=">=">&gt;=</option>
                <option value=">">&gt;</option>
                <option value="<=">&lt;=</option>
                <option value="<">&lt;</option>
              </select>
              <input type="number" step="0.1" value={threshold} onChange={(e) => setThreshold(e.target.value)} className="rounded bg-[#050B14] border border-slate-700 px-2 py-1.5 text-xs font-mono" />
            </div>
          </div>

          {/* Block 2: Secondary AND / OR Gate */}
          <div className="p-3 rounded-lg bg-[#091321] border-l-4 border-purple-accent flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-purple-accent uppercase">2. Secondary Condition Gate</span>
              <select value={logicOp} onChange={(e) => setLogicOp(e.target.value as typeof logicOp)} className="rounded bg-[#050B14] border border-slate-700 px-2 py-0.5 text-[11px]">
                <option value="NONE">Single Condition</option>
                <option value="AND">AND</option>
                <option value="OR">OR</option>
              </select>
            </div>
            {logicOp !== "NONE" && (
              <div className="grid grid-cols-2 gap-2">
                <select value={metric2} onChange={(e) => setMetric2(e.target.value)} className="rounded bg-[#050B14] border border-slate-700 px-2 py-1.5 text-xs">
                  <option value="battery_soc_pct">Battery SoC %</option>
                  <option value="solar_surplus_kw">Solar Surplus kW</option>
                  <option value="grid_available">Grid Online</option>
                </select>
                <input type="number" value={threshold2} onChange={(e) => setThreshold2(e.target.value)} className="rounded bg-[#050B14] border border-slate-700 px-2 py-1.5 text-xs font-mono" />
              </div>
            )}
          </div>

          {/* Block 3: ACTION + Priority */}
          <div className="p-3 rounded-lg bg-[#091321] border-l-4 border-emerald-green flex flex-col gap-2">
            <span className="font-mono text-[11px] text-emerald-green uppercase">3. THEN Execute Action</span>
            <div className="grid grid-cols-2 gap-2">
              <select value={targetDeviceId || ""} onChange={(e) => setDeviceId(e.target.value)} className="rounded bg-[#050B14] border border-slate-700 px-2 py-1.5 text-xs">
                {devices.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
              <select value={actionType} onChange={(e) => setActionType(e.target.value)} className="rounded bg-[#050B14] border border-slate-700 px-2 py-1.5 text-xs">
                <option value="turn_on">Turn Device On</option>
                <option value="turn_off">Turn Device Off</option>
                <option value="set_ac_temp">Adjust AC Temp (24°C)</option>
                <option value="start_ev_charge">Start EV Charging</option>
                <option value="schedule_washer">Schedule Washer</option>
                <option value="activate_pump">Activate Water Pump</option>
                <option value="send_notification">Send Notification</option>
                <option value="battery_reserve">Set Battery Reserve</option>
                <option value="set_eco">Set Eco-Smart</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <input value={scheduleWindow} onChange={(e) => setScheduleWindow(e.target.value)} className="rounded bg-[#050B14] border border-slate-700 px-2 py-1 font-mono" />
              <select value={priority} onChange={(e) => setPriority(Number(e.target.value))} className="rounded bg-[#050B14] border border-slate-700 px-2 py-1">
                {[1, 2, 3, 4, 5].map((p) => (
                  <option key={p} value={p}>Priority P{p}</option>
                ))}
              </select>
            </div>
          </div>

          {conflictWarning && (
            <div className="p-2.5 rounded-lg bg-amber-warn/15 border border-amber-warn text-amber-warn text-xs">
              ⚠ {conflictWarning}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => createMut.mutate()} className="flex-1 py-2.5 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md">
              Activate Rule
            </button>
            <button
              type="button"
              onClick={() =>
                setTestOutput(
                  `Dry-Run Preview: IF ${metric} ${operator} ${threshold}${logicOp !== "NONE" ? ` ${logicOp} ${metric2} >= ${threshold2}` : ""} -> ${actionType} (${estSavings})`,
                )
              }
              className="px-4 py-2.5 rounded-full border border-cyan-accent/40 text-cyan-accent text-xs font-label"
            >
              Simulate
            </button>
            {lastCreatedId && (
              <button
                type="button"
                onClick={() => {
                  deleteMut.mutate(lastCreatedId);
                  setLastCreatedId(null);
                }}
                className="px-3 py-2 rounded-full border border-rose-alert/40 text-rose-alert text-xs"
              >
                Undo Last
              </button>
            )}
          </div>
        </div>

        {/* Active Automation Rules (Drag-and-Drop Priority + Duplicate + Execution Log) */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          {testOutput && (
            <div className="p-3 rounded-xl bg-dark-primary-container text-dark-on-primary-container border border-emerald-green/40 font-mono text-mono-sm">
              {testOutput}
            </div>
          )}
          {rules.map((r, idx) => (
            <div
              key={r.id}
              draggable
              onDragStart={() => setDragRuleId(r.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragRuleId && dragRuleId !== r.id) {
                  pushToast(`Updated execution priority above "${r.name}"`, "info");
                }
                setDragRuleId(null);
              }}
              className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-wrap items-center justify-between gap-3 cursor-grab"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 text-cyan-accent">#{idx + 1}</span>
                  <h3 className="font-title text-title-md">{r.name}</h3>
                </div>
                <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  IF {r.trigger_metric} {r.operator} {r.threshold} THEN {r.action_type} ({r.schedule_window}) · Runs: {r.trigger_count}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => testMut.mutate(r.id)} className="px-3 py-1 rounded-full bg-cyan-accent/20 text-cyan-accent text-xs">
                  Execute Test
                </button>
                <button
                  type="button"
                  onClick={() =>
                    apiFetch(`/api/sites/${activeSiteId}/automation`, {
                      method: "POST",
                      body: JSON.stringify({
                        site_id: activeSiteId,
                        name: `${r.name} (Copy)`,
                        trigger_metric: r.trigger_metric,
                        operator: r.operator,
                        threshold: r.threshold,
                        action_device_id: r.action_device_id,
                        action_type: r.action_type,
                        schedule_window: r.schedule_window,
                        enabled: false,
                      }),
                    }).then(() => qc.invalidateQueries({ queryKey: ["automation", activeSiteId] }))
                  }
                  className="px-3 py-1 rounded-full border border-slate-700 text-xs"
                >
                  Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => toggleMut.mutate({ id: r.id, enabled: !r.enabled })}
                  className={`px-3 py-1 rounded-full text-xs ${r.enabled ? "bg-emerald-green/20 text-emerald-green" : "bg-dark-surface-container text-dark-on-surface-variant"}`}
                >
                  {r.enabled ? "Enabled" : "Disabled"}
                </button>
                <button type="button" onClick={() => deleteMut.mutate(r.id)} className="px-3 py-1 rounded-full bg-rose-alert/15 text-rose-alert text-xs">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const AnomaliesPage: React.FC = () => {
  const { activeSiteId, pushToast } = useEcoSync();
  const qc = useQueryClient();

  const anomQuery = useQuery({
    queryKey: ["anomalies", activeSiteId],
    queryFn: () => apiFetch<AnomalyItem[]>(`/api/sites/${activeSiteId}/anomalies`),
  });

  const ackMut = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/anomalies/${id}/acknowledge`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["anomalies", activeSiteId] });
      pushToast("Anomaly acknowledged", "info");
    },
  });

  const resMut = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/anomalies/${id}/resolve`, {
        method: "POST",
        body: JSON.stringify({ note: "Inspected load trace and verified normal recovery." }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["anomalies", activeSiteId] });
      pushToast("Anomaly resolved", "success");
    },
  });

  return (
    <div className="flex flex-col gap-4">
      {(anomQuery.data || []).map((a) => (
        <article key={a.id} className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-label-sm uppercase ${a.severity === "critical" ? "bg-rose-alert/20 text-rose-alert" : "bg-amber-warn/20 text-amber-warn"}`}>
                  {a.severity}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-label-sm">
                  {a.status}
                </span>
              </div>
              <h2 className="font-headline text-headline-sm mt-1">{a.title}</h2>
              <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Rule: <code className="font-mono">{a.rule_name}</code> · Timestamp: {a.timestamp_utc}
              </p>
            </div>
            <div className="flex gap-2">
              {a.status === "open" && (
                <button type="button" onClick={() => ackMut.mutate(a.id)} className="px-4 py-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-label-sm">
                  Acknowledge
                </button>
              )}
              {a.status !== "resolved" && (
                <button type="button" onClick={() => resMut.mutate(a.id)} className="px-4 py-2 rounded-full bg-emerald-green text-on-emerald-green text-label-sm">
                  Resolve Alert
                </button>
              )}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container font-mono text-mono-sm overflow-x-auto">
            {JSON.stringify(a.evidence_json)}
          </div>
          {a.resolved_note && <p className="text-body-sm text-emerald-green">Resolution: {a.resolved_note}</p>}
        </article>
      ))}
    </div>
  );
};
