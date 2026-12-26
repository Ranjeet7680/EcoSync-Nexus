import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type * as echarts from "echarts";
import { EChartBox } from "../components/EChartBox";
import { useEcoSync } from "../context/EcoSyncContext";
import { apiFetch } from "../lib/api";

export const MicrogridPage: React.FC = () => {
  const { activeSiteId } = useEcoSync();
  const mgQuery = useQuery({
    queryKey: ["microgrid", activeSiteId],
    queryFn: () =>
      apiFetch<{
        community_generation_kw: number;
        community_demand_kw: number;
        community_net_kw: number;
        frequency_hz: number;
        contributions: { site_id: string; name: string; solar_kw: number; load_kw: number; net_export_kw: number; battery_soc_pct: number }[];
      }>(`/api/sites/${activeSiteId}/microgrid`),
  });

  const d = mgQuery.data;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Community Generation</span>
          <p className="font-mono text-mono-lg text-emerald-green">{d?.community_generation_kw ?? 0} kW</p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Community Demand</span>
          <p className="font-mono text-mono-lg text-electric-blue">{d?.community_demand_kw ?? 0} kW</p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Net Grid Balance</span>
          <p className="font-mono text-mono-lg text-cyan-accent">{d?.community_net_kw ?? 0} kW</p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">DERMS Bus Frequency</span>
          <p className="font-mono text-mono-lg">{(d?.frequency_hz ?? 50).toFixed(2)} Hz</p>
        </div>
      </div>

      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 overflow-x-auto">
        <h2 className="font-headline text-headline-sm mb-3">Site Contributions to Community Microgrid</h2>
        <table className="w-full text-left text-body-sm">
          <thead>
            <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <th className="py-2 pr-3">Prosumer Site</th>
              <th className="py-2 pr-3">Solar Gen (kW)</th>
              <th className="py-2 pr-3">Demand (kW)</th>
              <th className="py-2 pr-3">Net Balance (kW)</th>
              <th className="py-2">Battery SoC</th>
            </tr>
          </thead>
          <tbody>
            {(d?.contributions || []).map((c) => (
              <tr key={c.site_id} className="border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                <td className="py-2.5 pr-3 font-medium">{c.name}</td>
                <td className="py-2.5 pr-3 font-mono text-emerald-green">{c.solar_kw.toFixed(2)}</td>
                <td className="py-2.5 pr-3 font-mono">{c.load_kw.toFixed(2)}</td>
                <td className={`py-2.5 pr-3 font-mono ${c.net_export_kw >= 0 ? "text-emerald-green" : "text-warning"}`}>
                  {c.net_export_kw >= 0 ? `+${c.net_export_kw.toFixed(2)}` : c.net_export_kw.toFixed(2)}
                </td>
                <td className="py-2.5 font-mono">{c.battery_soc_pct.toFixed(0)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const EnergyTradingPage: React.FC = () => {
  const { activeSiteId, pushToast } = useEcoSync();
  const qc = useQueryClient();
  const [peer, setPeer] = useState("Solar Block D Prosumer");
  const [side, setSide] = useState<"sell" | "buy">("sell");
  const [kwh, setKwh] = useState("15");
  const [price, setPrice] = useState("5.8");

  const tradesQuery = useQuery({
    queryKey: ["trades", activeSiteId],
    queryFn: () =>
      apiFetch<{ id: string; peer_name: string; side: string; energy_kwh: number; price_per_kwh: number; currency_symbol: string; status: string }[]>(
        `/api/sites/${activeSiteId}/trades`,
      ),
  });

  const createMut = useMutation({
    mutationFn: () =>
      apiFetch(`/api/sites/${activeSiteId}/trades`, {
        method: "POST",
        body: JSON.stringify({ peer_name: peer, side, energy_kwh: Number(kwh), price_per_kwh: Number(price) }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trades", activeSiteId] });
      pushToast("Simulated P2P energy offer posted", "success");
    },
  });

  const matchMut = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/trades/${id}/match`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trades", activeSiteId] });
      pushToast("Order matched in simulated settlement ledger", "success");
    },
  });

  const cancelMut = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/trades/${id}/cancel`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trades", activeSiteId] });
      pushToast("Trade offer cancelled", "info");
    },
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-3">
        <h2 className="font-headline text-headline-sm">Create Simulated P2P Offer</h2>
        <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Sandbox market only — no real funds or utility settlement occurs.
        </p>
        <input value={peer} onChange={(e) => setPeer(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-sm" />
        <div className="grid grid-cols-3 gap-2">
          <select value={side} onChange={(e) => setSide(e.target.value as "sell" | "buy")} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-2 py-2 text-body-sm">
            <option value="sell">Sell</option>
            <option value="buy">Buy</option>
          </select>
          <input type="number" value={kwh} onChange={(e) => setKwh(e.target.value)} placeholder="kWh" className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-2 py-2 font-mono text-body-sm" />
          <input type="number" step="0.1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Rate" className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-2 py-2 font-mono text-body-sm" />
        </div>
        <button type="button" onClick={() => createMut.mutate()} className="px-4 py-2.5 min-h-[44px] rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md">
          Post Offer
        </button>
      </div>

      <div className="lg:col-span-8 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-3">
        <h2 className="font-headline text-headline-sm">Order Book & Mock Settlement Ledger</h2>
        {(tradesQuery.data || []).map((t) => (
          <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container">
            <div>
              <span className={`px-2 py-0.5 rounded-full text-label-sm uppercase mr-2 ${t.side === "sell" ? "bg-emerald-green/20 text-emerald-green" : "bg-electric-blue/20 text-dark-secondary"}`}>
                {t.side}
              </span>
              <span className="font-title text-title-md">{t.peer_name}</span>
              <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                {t.energy_kwh} kWh @ {t.currency_symbol}
                {t.price_per_kwh.toFixed(2)}/kWh · Status: {t.status}
              </p>
            </div>
            {t.status === "open" && (
              <div className="flex gap-2">
                <button type="button" onClick={() => matchMut.mutate(t.id)} className="px-3 py-1.5 rounded-full bg-emerald-green text-on-emerald-green text-label-sm">
                  Match Order
                </button>
                <button type="button" onClick={() => cancelMut.mutate(t.id)} className="px-3 py-1.5 rounded-full bg-error/15 text-error text-label-sm">
                  Cancel
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const LoadBalancingPage: React.FC = () => {
  const { activeSiteId, activeSite } = useEcoSync();
  const [limitKw, setLimitKw] = useState(String(Math.round((activeSite?.feeder_limit_kw ?? 12) * 0.6)));

  const lbQuery = useQuery({
    queryKey: ["load-balancing", activeSiteId, limitKw],
    queryFn: () =>
      apiFetch<{
        feeder_limit_kw: number;
        before_kw: number;
        after_kw: number;
        within_limit: boolean;
        shed_devices: { id: string; name: string; priority: number; saved_kw: number }[];
      }>(`/api/sites/${activeSiteId}/load-balancing?feeder_limit_kw=${Math.max(1, Number(limitKw) || 5)}`),
  });

  const d = lbQuery.data;

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
        <h2 className="font-headline text-headline-sm">Priority-Based Feeder Capacity Simulation</h2>
        <label className="flex flex-col gap-1 text-label-sm max-w-sm">
          <span>Simulated Feeder Ceiling (kW): {limitKw} kW</span>
          <input type="range" min={1} max={Math.max(20, Math.round(activeSite?.feeder_limit_kw ?? 300))} value={limitKw} onChange={(e) => setLimitKw(e.target.value)} />
        </label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container">
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Before Shedding</span>
            <p className="font-mono text-mono-lg text-warning">{d?.before_kw ?? 0} kW</p>
          </div>
          <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container">
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">After Priority Shedding</span>
            <p className="font-mono text-mono-lg text-emerald-green">{d?.after_kw ?? 0} kW</p>
          </div>
          <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container">
            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Feeder Constraint</span>
            <p className={`font-mono text-mono-lg ${d?.within_limit ? "text-emerald-green" : "text-error"}`}>
              {d?.within_limit ? "Compliant" : "Over Limit"}
            </p>
          </div>
        </div>

        <div>
          <h3 className="font-title text-title-md mb-2">Recommended Deferral Queue (Lowest Priority First)</h3>
          {d?.shed_devices.length ? (
            <div className="flex flex-col gap-2">
              {d.shed_devices.map((s) => (
                <div key={s.id} className="flex justify-between p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-body-sm">
                  <span>{s.name} (Priority {s.priority})</span>
                  <span className="font-mono text-emerald-green">-{s.saved_kw} kW</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Current demand is within feeder capacity. No shedding required.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export const WeatherPage: React.FC = () => {
  const { activeSiteId, snapshot, theme } = useEcoSync();
  const wQuery = useQuery({
    queryKey: ["weather", activeSiteId],
    queryFn: () =>
      apiFetch<{
        location: string;
        current_temp_c: number;
        current_irradiance_wm2: number;
        condition: string;
        hourly: { hour: string; irradiance_wm2: number; temp_c: number; cloud_cover_pct: number; expected_solar_kw: number }[];
      }>(`/api/sites/${activeSiteId}/weather`),
  });

  const option: echarts.EChartsOption = useMemo(() => {
    const pts = wQuery.data?.hourly || [];
    const textColor = theme === "dark" ? "#94A3B8" : "#475569";
    return {
      tooltip: { trigger: "axis" },
      legend: { data: ["Irradiance W/m²", "Expected Solar kW"], textStyle: { color: textColor } },
      grid: { top: 36, right: 48, bottom: 26, left: 48 },
      xAxis: { type: "category", data: pts.map((p) => p.hour), axisLabel: { color: textColor } },
      yAxis: [
        { type: "value", name: "W/m²", axisLabel: { color: textColor } },
        { type: "value", name: "kW", axisLabel: { color: textColor } },
      ],
      series: [
        { name: "Irradiance W/m²", type: "bar", data: pts.map((p) => p.irradiance_wm2), itemStyle: { color: "rgba(245,158,11,0.5)" } },
        { name: "Expected Solar kW", type: "line", yAxisIndex: 1, smooth: true, data: pts.map((p) => p.expected_solar_kw), lineStyle: { color: "#10B981", width: 2.5 } },
      ],
    };
  }, [wQuery.data, theme]);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Site Weather Station</span>
          <p className="font-headline text-headline-sm mt-1">{wQuery.data?.location || "—"}</p>
          <p className="text-body-sm text-emerald-green">{wQuery.data?.condition}</p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Solar Irradiance (GHI)</span>
          <p className="font-mono text-mono-lg text-amber-warn mt-1">{wQuery.data?.current_irradiance_wm2 ?? 0} W/m²</p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Ambient Temperature</span>
          <p className="font-mono text-mono-lg text-cyan-accent mt-1">{wQuery.data?.current_temp_c ?? 24}°C</p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Wind Velocity & Cloud</span>
          <p className="font-mono text-mono-lg text-emerald-green mt-1">
            {(snapshot?.wind_speed_ms ?? 5.4).toFixed(1)} m/s · {wQuery.data?.hourly?.[0]?.cloud_cover_pct ?? 18}%
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
        <h2 className="font-headline text-headline-sm mb-2">Irradiance Impact on Expected Solar Output</h2>
        <EChartBox option={option} className="w-full h-72" ariaLabel="Weather irradiance solar chart" />
      </div>
    </div>
  );
};
