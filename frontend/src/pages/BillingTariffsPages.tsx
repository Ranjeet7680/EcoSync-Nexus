import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEcoSync } from "../context/EcoSyncContext";
import { apiFetch } from "../lib/api";
import type { EvPlanResult, TariffPlanItem } from "../types/api";

export const BillsPage: React.FC = () => {
  const { activeSiteId } = useEcoSync();
  const billsQuery = useQuery({
    queryKey: ["bills", activeSiteId],
    queryFn: () =>
      apiFetch<{
        currency: string;
        currency_symbol: string;
        running_cost_today: number;
        projected: {
          total_import_kwh: number;
          total_export_kwh: number;
          total_load_kwh: number;
          total_solar_kwh: number;
          energy_charge: number;
          feed_in_credit: number;
          fixed_charge: number;
          net_amount: number;
        };
        past_bills: {
          id: string;
          period_label: string;
          total_kwh: number;
          solar_offset_kwh: number;
          energy_charge: number;
          fixed_charge: number;
          feed_in_credit: number;
          net_amount: number;
          currency_symbol: string;
          status: string;
        }[];
      }>(`/api/sites/${activeSiteId}/bills`),
  });

  const data = billsQuery.data;
  const sym = data?.currency_symbol || "$";

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Projected Monthly Net</span>
          <p className="font-mono text-mono-lg text-emerald-green mt-1">
            {sym}
            {(data?.projected.net_amount ?? 0).toFixed(2)}
          </p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Running Cost / Day</span>
          <p className="font-mono text-mono-lg mt-1">
            {sym}
            {(data?.running_cost_today ?? 0).toFixed(2)}
          </p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Energy Charge + Fixed</span>
          <p className="font-mono text-mono-lg mt-1">
            {sym}
            {((data?.projected.energy_charge ?? 0) + (data?.projected.fixed_charge ?? 0)).toFixed(2)}
          </p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Feed-In Export Credit</span>
          <p className="font-mono text-mono-lg text-cyan-accent mt-1">
            -{sym}
            {(data?.projected.feed_in_credit ?? 0).toFixed(2)}
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
        <h2 className="font-headline text-headline-sm mb-3">Itemized 30-Day Billing Breakdown</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-body-sm">
          <div className="p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container">
            <span className="block text-light-on-surface-variant dark:text-dark-on-surface-variant">Grid Import</span>
            <span className="font-mono text-mono-md">{data?.projected.total_import_kwh ?? 0} kWh</span>
          </div>
          <div className="p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container">
            <span className="block text-light-on-surface-variant dark:text-dark-on-surface-variant">Grid Export</span>
            <span className="font-mono text-mono-md">{data?.projected.total_export_kwh ?? 0} kWh</span>
          </div>
          <div className="p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container">
            <span className="block text-light-on-surface-variant dark:text-dark-on-surface-variant">Fixed Service Fee</span>
            <span className="font-mono text-mono-md">
              {sym}
              {(data?.projected.fixed_charge ?? 0).toFixed(2)}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container">
            <span className="block text-light-on-surface-variant dark:text-dark-on-surface-variant">Solar Generation</span>
            <span className="font-mono text-mono-md">{data?.projected.total_solar_kwh ?? 0} kWh</span>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 overflow-x-auto">
        <h2 className="font-headline text-headline-sm mb-3">Past Billing History</h2>
        <table className="w-full text-left text-body-sm">
          <thead>
            <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <th className="py-2 pr-3">Period</th>
              <th className="py-2 pr-3">Load kWh</th>
              <th className="py-2 pr-3">Solar kWh</th>
              <th className="py-2 pr-3">Energy Charge</th>
              <th className="py-2 pr-3">Feed-In Credit</th>
              <th className="py-2 pr-3">Net Bill</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {(data?.past_bills || []).map((b) => (
              <tr key={b.id} className="border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                <td className="py-2.5 pr-3 font-medium">{b.period_label}</td>
                <td className="py-2.5 pr-3 font-mono">{b.total_kwh}</td>
                <td className="py-2.5 pr-3 font-mono">{b.solar_offset_kwh}</td>
                <td className="py-2.5 pr-3 font-mono">
                  {b.currency_symbol}
                  {b.energy_charge.toFixed(2)}
                </td>
                <td className="py-2.5 pr-3 font-mono text-emerald-green">
                  -{b.currency_symbol}
                  {b.feed_in_credit.toFixed(2)}
                </td>
                <td className="py-2.5 pr-3 font-mono font-bold">
                  {b.currency_symbol}
                  {b.net_amount.toFixed(2)}
                </td>
                <td className="py-2.5">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-green/20 text-emerald-green text-label-sm">
                    {b.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const TariffsPage: React.FC = () => {
  const { activeSiteId, pushToast, refreshAll } = useEcoSync();
  const qc = useQueryClient();

  const tariffQuery = useQuery({
    queryKey: ["tariffs", activeSiteId],
    queryFn: () => apiFetch<TariffPlanItem[]>(`/api/sites/${activeSiteId}/tariffs`),
  });

  const plan = tariffQuery.data?.[0];
  const [planType, setPlanType] = useState<"tou" | "flat" | "slab">("tou");
  const [flatRate, setFlatRate] = useState("7.0");
  const [feedIn, setFeedIn] = useState("4.2");
  const [windows, setWindows] = useState<TariffPlanItem["tou_windows_json"]>([]);
  const [slabs, setSlabs] = useState<TariffPlanItem["slabs_json"]>([]);
  const [calcKwh, setCalcKwh] = useState("12");

  useEffect(() => {
    if (!plan) return;
    setPlanType(plan.plan_type);
    setFlatRate(String(plan.flat_rate));
    setFeedIn(String(plan.feed_in_rate));
    setWindows(plan.tou_windows_json);
    setSlabs(plan.slabs_json);
  }, [plan]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/tariffs/${plan?.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          plan_type: planType,
          flat_rate: Number(flatRate),
          feed_in_rate: Number(feedIn),
          tou_windows_json: windows,
          slabs_json: slabs,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tariffs", activeSiteId] });
      refreshAll();
      pushToast("Tariff structure updated", "success");
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  const simQuery = useQuery({
    queryKey: ["tariff-calc", activeSiteId, calcKwh, plan?.plan_type, plan?.flat_rate],
    queryFn: () =>
      apiFetch<EvPlanResult>("/api/ev/plan", {
        method: "POST",
        body: JSON.stringify({
          site_id: activeSiteId,
          target_kwh: Math.max(1, Number(calcKwh) || 12),
          charger_kw: 4.0,
          current_time_local: "18:00",
          deadline_local: "06:00",
        }),
      }),
    enabled: Boolean(plan),
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-7 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="font-headline text-headline-sm">{plan?.name || "Active Site Tariff"}</h2>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Edit TOU windows (supports midnight wrap) or switch to Flat / Slab rates
            </p>
          </div>
          <div className="flex gap-1">
            {(["tou", "flat", "slab"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setPlanType(t)}
                className={`px-3 py-1.5 rounded-full text-label-sm uppercase ${
                  planType === t ? "bg-emerald-green text-on-emerald-green" : "bg-light-surface-container dark:bg-dark-surface-container"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Flat Rate ({plan?.currency_symbol}/kWh)</span>
            <input
              type="number"
              step="0.01"
              value={flatRate}
              onChange={(e) => setFlatRate(e.target.value)}
              className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-mono"
            />
          </label>
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Feed-In Export Rate ({plan?.currency_symbol}/kWh)</span>
            <input
              type="number"
              step="0.01"
              value={feedIn}
              onChange={(e) => setFeedIn(e.target.value)}
              className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-mono"
            />
          </label>
        </div>

        <div>
          <h3 className="font-title text-title-md mb-2">Time-of-Use Windows</h3>
          <div className="flex flex-col gap-2">
            {windows.map((w, idx) => (
              <div key={idx} className="grid grid-cols-4 gap-2 items-center p-2 rounded-lg bg-light-surface-container dark:bg-dark-surface-container">
                <input
                  value={w.label}
                  onChange={(e) => setWindows((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))}
                  className="bg-transparent border-b border-dark-outline-variant text-body-sm px-1 py-1"
                />
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={w.start_hour}
                  onChange={(e) => setWindows((prev) => prev.map((x, i) => (i === idx ? { ...x, start_hour: Number(e.target.value) } : x)))}
                  className="bg-transparent border-b border-dark-outline-variant font-mono text-body-sm px-1 py-1"
                />
                <input
                  type="number"
                  min={0}
                  max={24}
                  value={w.end_hour}
                  onChange={(e) => setWindows((prev) => prev.map((x, i) => (i === idx ? { ...x, end_hour: Number(e.target.value) } : x)))}
                  className="bg-transparent border-b border-dark-outline-variant font-mono text-body-sm px-1 py-1"
                />
                <input
                  type="number"
                  step="0.01"
                  value={w.rate}
                  onChange={(e) => setWindows((prev) => prev.map((x, i) => (i === idx ? { ...x, rate: Number(e.target.value) } : x)))}
                  className="bg-transparent border-b border-dark-outline-variant font-mono text-body-sm px-1 py-1"
                />
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="font-title text-title-md mb-2">Consumption Slabs</h3>
          <div className="grid grid-cols-3 gap-2">
            {slabs.map((s, idx) => (
              <div key={idx} className="p-2.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-body-sm">
                <span className="block text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {s.up_to_kwh ? `Up to ${s.up_to_kwh} kWh` : "Above tier"}
                </span>
                <input
                  type="number"
                  step="0.01"
                  value={s.rate}
                  onChange={(e) => setSlabs((prev) => prev.map((x, i) => (i === idx ? { ...x, rate: Number(e.target.value) } : x)))}
                  className="mt-1 w-full bg-transparent border-b border-dark-outline-variant font-mono"
                />
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          className="self-start px-5 py-2.5 min-h-[44px] rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md"
        >
          Save Tariff Changes
        </button>
      </div>

      <div className="lg:col-span-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
        <h2 className="font-headline text-headline-sm">Side-by-Side Cost Calculator</h2>
        <label className="flex flex-col gap-1 text-label-sm">
          <span>Session Energy (kWh @ 4 kW, 18:00 start, 06:00 deadline)</span>
          <input
            type="number"
            min={1}
            max={100}
            value={calcKwh}
            onChange={(e) => setCalcKwh(e.target.value)}
            className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-mono"
          />
        </label>

        {simQuery.data && (
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Immediate ({simQuery.data.immediate_window})</span>
              <p className="font-mono text-mono-lg text-warning mt-1">
                {simQuery.data.currency_symbol}
                {simQuery.data.immediate_cost.toFixed(2)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-emerald-green/40">
              <span className="text-label-sm text-emerald-green">Optimal ({simQuery.data.recommended_window})</span>
              <p className="font-mono text-mono-lg text-emerald-green mt-1">
                {simQuery.data.currency_symbol}
                {simQuery.data.recommended_cost.toFixed(2)}
              </p>
            </div>
          </div>
        )}

        <div className="p-4 rounded-xl bg-light-primary-container/30 dark:bg-dark-primary-container/50 border border-emerald-green/30">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Calculated Arbitrage Savings</span>
          <p className="font-mono text-mono-lg text-emerald-green">
            {simQuery.data?.currency_symbol}
            {(simQuery.data?.potential_savings ?? 0).toFixed(2)}
          </p>
          <p className="text-body-sm mt-1">{simQuery.data?.reason}</p>
        </div>
      </div>
    </div>
  );
};
