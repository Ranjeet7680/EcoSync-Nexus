import React, { useState } from "react";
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

export const AutomationPage: React.FC = () => {
  const { activeSiteId, pushToast } = useEcoSync();
  const qc = useQueryClient();

  const rulesQuery = useQuery({
    queryKey: ["automation", activeSiteId],
    queryFn: () => apiFetch<RuleItem[]>(`/api/sites/${activeSiteId}/automation`),
  });
  const devicesQuery = useQuery({
    queryKey: ["devices", activeSiteId],
    queryFn: () => apiFetch<DeviceItem[]>(`/api/sites/${activeSiteId}/devices`),
  });

  const [name, setName] = useState("High Solar Surplus Pump Trigger");
  const [metric, setMetric] = useState("solar_surplus_kw");
  const [operator, setOperator] = useState(">=");
  const [threshold, setThreshold] = useState("2.0");
  const [actionType, setActionType] = useState("turn_on");
  const [deviceId, setDeviceId] = useState("");
  const [testOutput, setTestOutput] = useState<string | null>(null);

  const createMut = useMutation({
    mutationFn: () =>
      apiFetch(`/api/sites/${activeSiteId}/automation`, {
        method: "POST",
        body: JSON.stringify({
          site_id: activeSiteId,
          name,
          trigger_metric: metric,
          operator,
          threshold: Number(threshold),
          action_device_id: deviceId || devicesQuery.data?.[0]?.id || null,
          action_type: actionType,
          schedule_window: "09:00–16:00",
          enabled: true,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["automation", activeSiteId] });
      pushToast("Automation rule created", "success");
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
      pushToast("Rule deleted", "info");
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
        `Evaluated live metric = ${res.metric_value} vs threshold ${res.threshold} -> ${
          res.condition_matched ? "TRIGGERED" : "NOT MET"
        }`,
      );
    },
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-3">
        <h2 className="font-headline text-headline-sm">Create Conditional Rule</h2>
        <label className="flex flex-col gap-1 text-label-sm">
          <span>Rule Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2" />
        </label>
        <div className="grid grid-cols-3 gap-2">
          <select value={metric} onChange={(e) => setMetric(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-2 py-2 text-body-sm">
            <option value="solar_surplus_kw">Solar Surplus kW</option>
            <option value="tariff_rate">Tariff Rate</option>
            <option value="building_load_kw">Load kW</option>
            <option value="battery_soc_pct">Battery SoC %</option>
          </select>
          <select value={operator} onChange={(e) => setOperator(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-2 py-2 font-mono">
            <option value=">=">&gt;=</option>
            <option value=">">&gt;</option>
            <option value="<=">&lt;=</option>
            <option value="<">&lt;</option>
          </select>
          <input type="number" step="0.1" value={threshold} onChange={(e) => setThreshold(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-2 py-2 font-mono" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select value={deviceId || devicesQuery.data?.[0]?.id || ""} onChange={(e) => setDeviceId(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-2 py-2 text-body-sm">
            {(devicesQuery.data || []).map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <select value={actionType} onChange={(e) => setActionType(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-2 py-2 text-body-sm">
            <option value="turn_on">Turn On</option>
            <option value="turn_off">Turn Off</option>
            <option value="set_eco">Set Eco-Smart</option>
            <option value="shed">Shed Load</option>
          </select>
        </div>
        <button type="button" onClick={() => createMut.mutate()} className="mt-1 px-5 py-2.5 min-h-[44px] rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md">
          Save Automation Rule
        </button>
      </div>

      <div className="lg:col-span-7 flex flex-col gap-3">
        {testOutput && (
          <div className="p-3 rounded-xl bg-dark-primary-container text-dark-on-primary-container border border-emerald-green/40 font-mono text-mono-sm">
            {testOutput}
          </div>
        )}
        {(rulesQuery.data || []).map((r) => (
          <div key={r.id} className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-title text-title-md">{r.name}</h3>
              <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                IF {r.trigger_metric} {r.operator} {r.threshold} THEN {r.action_type} ({r.schedule_window}) · Runs: {r.trigger_count}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => testMut.mutate(r.id)} className="px-3 py-1.5 rounded-full bg-cyan-accent/20 text-cyan-accent text-label-sm">
                Test Rule
              </button>
              <button type="button" onClick={() => toggleMut.mutate({ id: r.id, enabled: !r.enabled })} className={`px-3 py-1.5 rounded-full text-label-sm ${r.enabled ? "bg-emerald-green/20 text-emerald-green" : "bg-dark-surface-container text-dark-on-surface-variant"}`}>
                {r.enabled ? "Enabled" : "Disabled"}
              </button>
              <button type="button" onClick={() => deleteMut.mutate(r.id)} className="px-3 py-1.5 rounded-full bg-error/15 text-error text-label-sm">
                Delete
              </button>
            </div>
          </div>
        ))}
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
                <span className={`px-2.5 py-0.5 rounded-full text-label-sm uppercase ${a.severity === "critical" ? "bg-error/20 text-error" : "bg-warning/20 text-warning"}`}>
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
