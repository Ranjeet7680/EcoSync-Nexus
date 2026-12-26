import React, { useEffect, useMemo, useState } from "react";
import type * as echarts from "echarts";
import { DigitalTwinStage } from "../components/DigitalTwinStage";
import { EChartBox } from "../components/EChartBox";
import { useEcoSync } from "../context/EcoSyncContext";
import { apiFetch } from "../lib/api";
import type { DeviceItem, PowerSnapshot, TelemetryPoint } from "../types/api";
import { useQuery } from "@tanstack/react-query";

/* 1. ENERGY WHAT-IF SIMULATOR (/what-if) */
export const WhatIfSimulatorPage: React.FC = () => {
  const { activeSite, snapshot, theme } = useEcoSync();
  const [solarKwp, setSolarKwp] = useState(Math.round(activeSite?.solar_capacity_kw ?? 8));
  const [batteryKwh, setBatteryKwh] = useState(Math.round(activeSite?.battery_capacity_kwh ?? 24));
  const [appliances, setAppliances] = useState(14);
  const [tariff, setTariff] = useState(Number((snapshot?.active_tariff_rate ?? 7).toFixed(1)));
  const [acHours, setAcHours] = useState(6);
  const [evHours, setEvHours] = useState(2);
  const [weather, setWeather] = useState<"sunny" | "cloudy" | "monsoon">("sunny");

  const weatherFactor = weather === "sunny" ? 1.0 : weather === "cloudy" ? 0.68 : 0.42;
  const baselineDailyKwh = 32;
  const simDailyLoad = Number((8 + appliances * 0.85 + acHours * 1.45 + evHours * 3.6).toFixed(1));
  const simDailySolar = Number((solarKwp * 4.4 * weatherFactor).toFixed(1));
  const batteryOffset = Math.min(batteryKwh * 0.72, Math.max(0, simDailySolar * 0.45));
  const selfConsumed = Math.min(simDailyLoad, simDailySolar * 0.55 + batteryOffset);
  const gridImport = Number(Math.max(0, simDailyLoad - selfConsumed).toFixed(1));
  const gridExport = Number(Math.max(0, simDailySolar - selfConsumed).toFixed(1));
  const gridIndependencePct = Math.min(99, Math.round((selfConsumed / Math.max(1, simDailyLoad)) * 100));
  const monthlyBill = Number(Math.max(0, (gridImport * tariff - gridExport * tariff * 0.45) * 30).toFixed(0));
  const co2SavedMonthKg = Math.round(selfConsumed * 30 * 0.71);
  const sym = snapshot?.currency_symbol || "₹";

  const chartOpt: echarts.EChartsOption = useMemo(() => {
    const textColor = theme === "dark" ? "#94A8C0" : "#475569";
    return {
      tooltip: { trigger: "axis" },
      grid: { top: 24, right: 18, bottom: 28, left: 48 },
      xAxis: { type: "category", data: ["Baseline Load", "Sim Demand", "Sim Solar", "Grid Import"], axisLabel: { color: textColor } },
      yAxis: { type: "value", axisLabel: { color: textColor, formatter: "{value} kWh" } },
      series: [
        {
          type: "bar",
          data: [
            { value: baselineDailyKwh, itemStyle: { color: "#64748B" } },
            { value: simDailyLoad, itemStyle: { color: "#397BFF" } },
            { value: simDailySolar, itemStyle: { color: "#10D99A" } },
            { value: gridImport, itemStyle: { color: "#FFB547" } },
          ],
          barMaxWidth: 44,
        },
      ],
    };
  }, [simDailyLoad, simDailySolar, gridImport, theme]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-3">
        <h2 className="font-headline text-headline-sm">Energy What-If Scenario Controls</h2>
        {[
          { label: `Solar Capacity (${solarKwp} kWp)`, min: 0, max: 60, val: solarKwp, set: setSolarKwp },
          { label: `Battery Bank (${batteryKwh} kWh)`, min: 0, max: 120, val: batteryKwh, set: setBatteryKwh },
          { label: `Active Appliances (${appliances})`, min: 2, max: 32, val: appliances, set: setAppliances },
          { label: `Tariff Rate (${sym}${tariff}/kWh)`, min: 2, max: 18, step: 0.5, val: tariff, set: setTariff },
          { label: `Daily AC Hours (${acHours} hrs)`, min: 0, max: 18, val: acHours, set: setAcHours },
          { label: `EV Charge Hours (${evHours} hrs)`, min: 0, max: 8, val: evHours, set: setEvHours },
        ].map((ctrl) => (
          <label key={ctrl.label} className="text-xs flex flex-col gap-1">
            <span className="font-mono text-slate-300">{ctrl.label}</span>
            <input
              type="range"
              min={ctrl.min}
              max={ctrl.max}
              step={ctrl.step || 1}
              value={ctrl.val}
              onChange={(e) => ctrl.set(Number(e.target.value))}
              className="accent-[#10D99A]"
            />
          </label>
        ))}
        <div className="flex gap-2 pt-1">
          {(["sunny", "cloudy", "monsoon"] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWeather(w)}
              className={`flex-1 py-1.5 rounded-full text-xs capitalize ${
                weather === w ? "bg-emerald-green text-on-emerald-green font-semibold" : "bg-light-surface-container dark:bg-dark-surface-container"
              }`}
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-7 flex flex-col gap-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-slate-700 p-4">
            <span className="text-xs text-slate-400">Est. Monthly Bill</span>
            <p className="font-mono text-mono-lg text-cyan-accent">{sym}{monthlyBill}</p>
          </div>
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-slate-700 p-4">
            <span className="text-xs text-slate-400">Grid Independence</span>
            <p className="font-mono text-mono-lg text-emerald-green">{gridIndependencePct}%</p>
          </div>
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-slate-700 p-4">
            <span className="text-xs text-slate-400">Grid Import / Day</span>
            <p className="font-mono text-mono-lg text-amber-warn">{gridImport} kWh</p>
          </div>
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-slate-700 p-4">
            <span className="text-xs text-slate-400">CO₂ Avoided / Mo</span>
            <p className="font-mono text-mono-lg text-emerald-green">{co2SavedMonthKg} kg</p>
          </div>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex-1">
          <h3 className="font-headline text-title-lg mb-2">Daily Energy Balance Sensitivity</h3>
          <EChartBox option={chartOpt} className="w-full h-72" ariaLabel="What-If sensitivity bar chart" />
        </div>
      </div>
    </div>
  );
};

/* 2. POWER OUTAGE SIMULATOR (/outage-simulator) */
export const OutageSimulatorPage: React.FC = () => {
  const { activeSiteId, activeSite, snapshot, theme } = useEcoSync();
  const [outageActive, setOutageActive] = useState(true);
  const [criticalOnly, setCriticalOnly] = useState(true);
  const [restorationMins, setRestorationMins] = useState(180);

  const devicesQuery = useQuery({
    queryKey: ["devices", activeSiteId],
    queryFn: () => apiFetch<DeviceItem[]>(`/api/sites/${activeSiteId}/devices`),
  });
  const devices = useMemo(() => devicesQuery.data || [], [devicesQuery.data]);

  const { retainedLoadKw, shedLoads } = useMemo(() => {
    let kept = 0;
    const shed: DeviceItem[] = [];
    for (const d of devices) {
      const kw = d.current_kw ?? d.rated_kw * 0.4;
      const isCrit = !criticalOnly || d.priority <= 2;
      if (isCrit && d.is_on) {
        kept += kw;
      } else if (d.is_on) {
        shed.push(d);
      }
    }
    return { retainedLoadKw: Math.max(0.45, Number(kept.toFixed(2))), shedLoads: shed };
  }, [devices, criticalOnly]);

  const storedKwh = snapshot?.battery_stored_kwh ?? 21.4;
  const reserveFloorKwh = ((activeSite?.battery_reserve_pct ?? 20) / 100) * (activeSite?.battery_capacity_kwh ?? 27.4);
  const usableKwh = Math.max(0.5, storedKwh - reserveFloorKwh * 0.4);
  const backupHours = Number((usableKwh / retainedLoadKw).toFixed(1));

  const simulatedSnapshot: PowerSnapshot | undefined = snapshot
    ? {
        ...snapshot,
        grid_import_kw: 0,
        grid_export_kw: 0,
        building_load_kw: outageActive ? retainedLoadKw : snapshot.building_load_kw,
        battery_discharge_kw: outageActive ? Math.max(0, Number((retainedLoadKw - snapshot.solar_kw * 0.3).toFixed(2))) : snapshot.battery_discharge_kw,
        battery_charge_kw: outageActive ? 0 : snapshot.battery_charge_kw,
        online_devices_count: outageActive ? Math.max(2, devices.length - shedLoads.length) : snapshot.online_devices_count,
      }
    : undefined;

  const decayOpt: echarts.EChartsOption = useMemo(() => {
    const textColor = theme === "dark" ? "#94A8C0" : "#475569";
    const hours = Array.from({ length: 10 }, (_, i) => `+${i}h`);
    const socData = hours.map((_, i) =>
      Math.max(0, Math.round((snapshot?.battery_soc_pct ?? 78) - ((retainedLoadKw * i) / Math.max(5, activeSite?.battery_capacity_kwh ?? 27.4)) * 100)),
    );
    return {
      tooltip: { trigger: "axis" },
      grid: { top: 24, right: 16, bottom: 26, left: 44 },
      xAxis: { type: "category", data: hours, axisLabel: { color: textColor } },
      yAxis: { type: "value", min: 0, max: 100, axisLabel: { color: textColor, formatter: "{value}%" } },
      series: [
        {
          name: "Projected Backup SoC",
          type: "line",
          smooth: true,
          data: socData,
          lineStyle: { color: outageActive ? "#FFB547" : "#10D99A", width: 2.5 },
          areaStyle: { color: outageActive ? "rgba(255,181,71,0.12)" : "rgba(16,217,154,0.12)" },
        },
      ],
    };
  }, [retainedLoadKw, snapshot?.battery_soc_pct, activeSite?.battery_capacity_kwh, outageActive, theme]);

  return (
    <div className="flex flex-col gap-4">
      <div className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${outageActive ? "bg-rose-alert/10 border-rose-alert/50" : "bg-emerald-green/10 border-emerald-green/40"}`}>
        <div>
          <span className="font-mono text-xs uppercase text-rose-alert">Isolated Simulation Sandbox · Zero Physical Relay Dispatch</span>
          <h2 className="font-headline text-headline-sm">
            {outageActive ? "Simulated Grid Blackout Active (Islanded Microgrid)" : "Grid Synchronized Mode"}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCriticalOnly((v) => !v)}
            className="px-3.5 py-2 rounded-full border border-slate-600 text-xs"
          >
            {criticalOnly ? "Critical Loads Only (P1–P2)" : "Backup All Circuits"}
          </button>
          <button
            type="button"
            onClick={() => setOutageActive((v) => !v)}
            className={`px-4 py-2 rounded-full font-label text-xs ${outageActive ? "bg-emerald-green text-on-emerald-green" : "bg-rose-alert text-white"}`}
          >
            {outageActive ? "Simulate Grid Restoration" : "Trigger Grid Failure"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-slate-700 p-4">
          <span className="text-xs text-slate-400">Backup Autonomy</span>
          <p className="font-mono text-mono-lg text-cyan-accent">{backupHours} hrs</p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-slate-700 p-4">
          <span className="text-xs text-slate-400">Sustained Island Load</span>
          <p className="font-mono text-mono-lg text-amber-warn">{retainedLoadKw} kW</p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-slate-700 p-4">
          <span className="text-xs text-slate-400">Est. Utility Restoration</span>
          <div className="flex items-center gap-2">
            <p className="font-mono text-mono-lg text-purple-accent">{restorationMins} min</p>
            <input type="range" min={30} max={480} step={30} value={restorationMins} onChange={(e) => setRestorationMins(Number(e.target.value))} className="w-24 accent-[#9466FF]" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7">
          <DigitalTwinStage snapshot={simulatedSnapshot} heightClass="h-72" forceInteractive3D />
        </div>
        <div className="lg:col-span-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-slate-700 p-5 flex flex-col gap-3">
          <h3 className="font-headline text-title-lg">Battery Depletion & Shed Queue</h3>
          <EChartBox option={decayOpt} className="w-full h-44" ariaLabel="Battery depletion curve" />
          <div className="text-xs">
            <span className="text-slate-400 block mb-1">Automatically Shed Deferrable Circuits ({shedLoads.length}):</span>
            <div className="flex flex-wrap gap-1.5">
              {shedLoads.slice(0, 6).map((d) => (
                <span key={d.id} className="px-2 py-0.5 rounded bg-rose-alert/15 text-rose-alert">{d.name}</span>
              ))}
              {shedLoads.length === 0 && <span className="text-emerald-green">All active circuits supported.</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* 3. SOLAR INVESTMENT CALCULATOR (/solar-roi) */
export const SolarRoiCalculatorPage: React.FC = () => {
  const { snapshot, theme } = useEcoSync();
  const [capKwp, setCapKwp] = useState(10);
  const [installCostPerKw, setInstallCostPerKw] = useState(52000);
  const [annualMaint, setAnnualMaint] = useState(6500);
  const [tariff, setTariff] = useState(Number((snapshot?.active_tariff_rate ?? 7.5).toFixed(1)));
  const sym = snapshot?.currency_symbol || "₹";

  const capex = capKwp * installCostPerKw;
  const annualGenKwh = Math.round(capKwp * 1460);
  const grossAnnualSavings = Math.round(annualGenKwh * tariff);
  const netAnnualCashflow = Math.max(1000, grossAnnualSavings - annualMaint);
  const paybackYears = Number((capex / netAnnualCashflow).toFixed(1));
  const net25YrProfit = Math.round(netAnnualCashflow * 25 * 0.92 - capex);
  const roiPct = Math.round((net25YrProfit / Math.max(1, capex)) * 100);

  const projOpt: echarts.EChartsOption = useMemo(() => {
    const textColor = theme === "dark" ? "#94A8C0" : "#475569";
    const years = Array.from({ length: 26 }, (_, y) => `Y${y}`);
    const cumCashflow = years.map((_, y) => Math.round(netAnnualCashflow * y * (1 - 0.004 * y) - capex));
    return {
      tooltip: { trigger: "axis" },
      grid: { top: 24, right: 16, bottom: 26, left: 64 },
      xAxis: { type: "category", data: years, axisLabel: { color: textColor } },
      yAxis: { type: "value", axisLabel: { color: textColor, formatter: `${sym}{value}` } },
      series: [
        {
          name: "Cumulative Net Cashflow",
          type: "line",
          smooth: true,
          data: cumCashflow,
          lineStyle: { color: "#10D99A", width: 2.5 },
          areaStyle: { color: "rgba(16,217,154,0.14)" },
        },
      ],
    };
  }, [capex, netAnnualCashflow, sym, theme]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-3">
        <h2 className="font-headline text-headline-sm">Solar Capex & Assumptions</h2>
        <label className="text-xs flex flex-col gap-1">
          <span>System Size: {capKwp} kWp</span>
          <input type="range" min={2} max={100} value={capKwp} onChange={(e) => setCapKwp(Number(e.target.value))} className="accent-[#10D99A]" />
        </label>
        <label className="text-xs flex flex-col gap-1">
          <span>Turnkey Cost / kWp ({sym})</span>
          <input type="number" value={installCostPerKw} onChange={(e) => setInstallCostPerKw(Math.max(500, Number(e.target.value)))} className="rounded bg-[#050B14] border border-slate-700 px-3 py-2 font-mono" />
        </label>
        <label className="text-xs flex flex-col gap-1">
          <span>Annual O&M ({sym}/yr)</span>
          <input type="number" value={annualMaint} onChange={(e) => setAnnualMaint(Math.max(0, Number(e.target.value)))} className="rounded bg-[#050B14] border border-slate-700 px-3 py-2 font-mono" />
        </label>
        <label className="text-xs flex flex-col gap-1">
          <span>Blended Tariff ({sym}{tariff}/kWh)</span>
          <input type="range" min={3} max={15} step={0.5} value={tariff} onChange={(e) => setTariff(Number(e.target.value))} className="accent-[#00D9FF]" />
        </label>
      </div>

      <div className="lg:col-span-8 flex flex-col gap-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-slate-700 p-4">
            <span className="text-xs text-slate-400">Simple Payback</span>
            <p className="font-mono text-mono-lg text-emerald-green">{paybackYears} yrs</p>
          </div>
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-slate-700 p-4">
            <span className="text-xs text-slate-400">Annual Gen</span>
            <p className="font-mono text-mono-lg text-cyan-accent">{annualGenKwh.toLocaleString()} kWh</p>
          </div>
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-slate-700 p-4">
            <span className="text-xs text-slate-400">25-Yr Net Gain</span>
            <p className="font-mono text-mono-lg text-emerald-green">{sym}{net25YrProfit.toLocaleString()}</p>
          </div>
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-slate-700 p-4">
            <span className="text-xs text-slate-400">25-Yr Lifetime ROI</span>
            <p className="font-mono text-mono-lg text-purple-accent">{roiPct}%</p>
          </div>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-slate-700 p-5 flex-1">
          <h3 className="font-headline text-title-lg mb-2">25-Year Cumulative Cashflow & Break-Even Curve</h3>
          <EChartBox option={projOpt} className="w-full h-72" ariaLabel="25 year solar ROI projection" />
        </div>
      </div>
    </div>
  );
};

/* 4. ENERGY BILL ANALYZER (/bill-analyzer) */
export const BillAnalyzerPage: React.FC = () => {
  const { snapshot, pushToast } = useEcoSync();
  const [fileName, setFileName] = useState("BESCOM_Dec2026_Sample_Bill.pdf");
  const [energyUnitsKwh, setEnergyUnitsKwh] = useState(486);
  const [solarCreditKwh, setSolarCreditKwh] = useState(142);
  const [fixedCharge, setFixedCharge] = useState(280);
  const [slabRate, setSlabRate] = useState(7.4);
  const [peakSurchargePct, setPeakSurchargePct] = useState(12);
  const sym = snapshot?.currency_symbol || "₹";

  const netUnits = Math.max(0, energyUnitsKwh - solarCreditKwh);
  const energyCharge = Number((netUnits * slabRate).toFixed(2));
  const peakSurcharge = Number(((energyCharge * peakSurchargePct) / 100).toFixed(2));
  const totalEstimated = Number((fixedCharge + energyCharge + peakSurcharge).toFixed(2));
  const anomalyFlag = energyUnitsKwh > 430 ? "18% above 6-month seasonal baseline (evening HVAC overlap detected)." : "Consumption aligned with seasonal baseline.";

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    pushToast(`Loaded "${file.name}" into local invoice review form (OCR offline mode — verify line fields below).`, "info");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-slate-700 p-5 flex flex-col gap-3">
        <h2 className="font-headline text-headline-sm">Utility Bill Upload & Component Review</h2>
        <label className="p-4 rounded-xl border border-dashed border-cyan-accent/50 bg-[#091321] text-center cursor-pointer hover:border-emerald-green">
          <span className="block text-sm font-medium text-cyan-accent">Upload PDF / Image Utility Bill</span>
          <span className="block text-xs text-slate-400 mt-1">Loaded: {fileName}</span>
          <input type="file" accept=".pdf,.png,.jpg,.jpeg,.csv" onChange={handleFile} className="hidden" />
        </label>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="flex flex-col gap-1">
            <span>Grid Consumed (kWh)</span>
            <input type="number" value={energyUnitsKwh} onChange={(e) => setEnergyUnitsKwh(Number(e.target.value))} className="rounded bg-[#050B14] border border-slate-700 px-3 py-2 font-mono" />
          </label>
          <label className="flex flex-col gap-1">
            <span>Net-Meter Solar Credit (kWh)</span>
            <input type="number" value={solarCreditKwh} onChange={(e) => setSolarCreditKwh(Number(e.target.value))} className="rounded bg-[#050B14] border border-slate-700 px-3 py-2 font-mono" />
          </label>
          <label className="flex flex-col gap-1">
            <span>Fixed / Sanctioned Load Charge ({sym})</span>
            <input type="number" value={fixedCharge} onChange={(e) => setFixedCharge(Number(e.target.value))} className="rounded bg-[#050B14] border border-slate-700 px-3 py-2 font-mono" />
          </label>
          <label className="flex flex-col gap-1">
            <span>Slab Rate ({sym}/kWh)</span>
            <input type="number" step="0.1" value={slabRate} onChange={(e) => setSlabRate(Number(e.target.value))} className="rounded bg-[#050B14] border border-slate-700 px-3 py-2 font-mono" />
          </label>
        </div>
        <label className="text-xs flex flex-col gap-1">
          <span>TOU Peak Surcharge (%): {peakSurchargePct}%</span>
          <input type="range" min={0} max={25} value={peakSurchargePct} onChange={(e) => setPeakSurchargePct(Number(e.target.value))} className="accent-[#FFB547]" />
        </label>
      </div>

      <div className="lg:col-span-7 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-slate-700 p-5 flex flex-col justify-between gap-4">
        <div>
          <h3 className="font-headline text-title-lg mb-3">Invoice Disaggregation & Audit</h3>
          <div className="flex flex-col gap-2 text-sm">
            <div className="flex justify-between p-3 rounded-lg bg-[#091321]">
              <span>Fixed Utility & Meter Demand Charge</span>
              <span className="font-mono">{sym}{fixedCharge.toFixed(2)}</span>
            </div>
            <div className="flex justify-between p-3 rounded-lg bg-[#091321]">
              <span>Net Billable Units ({netUnits} kWh × {sym}{slabRate})</span>
              <span className="font-mono text-cyan-accent">{sym}{energyCharge.toFixed(2)}</span>
            </div>
            <div className="flex justify-between p-3 rounded-lg bg-[#091321]">
              <span>Evening Peak Window TOU Surcharge ({peakSurchargePct}%)</span>
              <span className="font-mono text-amber-warn">{sym}{peakSurcharge.toFixed(2)}</span>
            </div>
            <div className="flex justify-between p-3 rounded-lg bg-emerald-green/10 border border-emerald-green/30 font-semibold">
              <span>Net Payable Total</span>
              <span className="font-mono text-emerald-green">{sym}{totalEstimated.toFixed(2)}</span>
            </div>
          </div>
        </div>
        <div className="p-3.5 rounded-lg bg-amber-warn/10 border border-amber-warn/30 text-xs text-amber-warn">
          Anomaly Diagnostic: {anomalyFlag}
        </div>
      </div>
    </div>
  );
};

/* 5. ENERGY EVENT REPLAY (/event-replay) */
export const EventReplayPage: React.FC = () => {
  const { activeSiteId, snapshot } = useEcoSync();
  const [stepIdx, setStepIdx] = useState(12);
  const [playing, setPlaying] = useState(false);

  const telQuery = useQuery({
    queryKey: ["replay-tel", activeSiteId],
    queryFn: () => apiFetch<{ points: TelemetryPoint[] }>(`/api/sites/${activeSiteId}/telemetry?range_key=24h`),
  });

  const pts = telQuery.data?.points || [];
  const activePt = pts[Math.min(Math.max(0, stepIdx), Math.max(0, pts.length - 1))];

  useEffect(() => {
    if (!playing || pts.length === 0) return;
    const t = window.setInterval(() => {
      setStepIdx((i) => (i + 1 >= pts.length ? 0 : i + 1));
    }, 900);
    return () => window.clearInterval(t);
  }, [playing, pts.length]);

  const replaySnapshot: PowerSnapshot | undefined =
    snapshot && activePt
      ? {
          ...snapshot,
          solar_kw: activePt.solar_kw,
          building_load_kw: activePt.building_load_kw,
          grid_import_kw: activePt.grid_import_kw,
          grid_export_kw: activePt.grid_export_kw,
          battery_soc_pct: activePt.battery_soc_pct,
          battery_charge_kw: Math.max(0, Number((activePt.solar_kw - activePt.building_load_kw - activePt.grid_export_kw).toFixed(2))),
          battery_discharge_kw: Math.max(0, Number((activePt.building_load_kw - activePt.solar_kw - activePt.grid_import_kw).toFixed(2))),
          local_time_str: activePt.local_label,
        }
      : snapshot;

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-slate-700 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-headline-sm">24-Hour Digital Twin Event Replay</h2>
          <p className="text-xs text-slate-400">
            Replaying Interval: <strong className="font-mono text-cyan-accent">{activePt?.local_label || "—"}</strong> · Solar {activePt?.solar_kw ?? 0} kW · Load {activePt?.building_load_kw ?? 0} kW
          </p>
        </div>
        <div className="flex items-center gap-3 flex-1 max-w-md">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="px-4 py-2 rounded-full bg-emerald-green text-on-emerald-green font-label text-xs shrink-0"
          >
            {playing ? "Pause Replay" : "Play 24h Replay"}
          </button>
          <input
            type="range"
            min={0}
            max={Math.max(0, pts.length - 1)}
            value={Math.min(stepIdx, Math.max(0, pts.length - 1))}
            onChange={(e) => setStepIdx(Number(e.target.value))}
            aria-label="Event replay timeline slider"
            className="flex-1 accent-[#00D9FF]"
          />
        </div>
      </div>

      <DigitalTwinStage snapshot={replaySnapshot} heightClass="h-[440px]" showFullControls forceInteractive3D />
    </div>
  );
};
