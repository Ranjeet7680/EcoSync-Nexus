import React, { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useEcoSync } from "../context/EcoSyncContext";
import type { PowerSnapshot } from "../types/api";
import type { TwinNodeId } from "./Microgrid3DScene";

const LazyMicrogrid3DScene = lazy(() =>
  import("./Microgrid3DScene").then((m) => ({ default: m.Microgrid3DScene })),
);

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(window.WebGLRenderingContext && (canvas.getContext("webgl2") || canvas.getContext("webgl")));
  } catch {
    return false;
  }
}

class SceneErrorBoundary extends Component<{ fallback: React.ReactNode; children: React.ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

interface DigitalTwinStageProps {
  snapshot: PowerSnapshot | undefined;
  heightClass?: string;
  compact?: boolean;
  showFullControls?: boolean;
  forceInteractive3D?: boolean;
  selectedNode?: TwinNodeId;
  onSelectNode?: (node: TwinNodeId) => void;
}

export const DigitalTwinStage: React.FC<DigitalTwinStageProps> = ({
  snapshot,
  heightClass = "h-72",
  compact = false,
  showFullControls = false,
  forceInteractive3D = false,
  selectedNode: controlledNode,
  onSelectNode: controlledOnSelect,
}) => {
  const { activeSiteId, activeSite } = useEcoSync();
  const [internalNode, setInternalNode] = useState<TwinNodeId>("solar");
  const selectedNode = controlledNode ?? internalNode;
  const setSelectedNode = controlledOnSelect ?? setInternalNode;

  const [reducedMotion, setReducedMotion] = useState(false);
  const [nightMode, setNightMode] = useState(true);
  const [webglOk, setWebglOk] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFloatingCard, setShowFloatingCard] = useState(true);
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [resetTrigger, setResetTrigger] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useEffect(() => {
    setWebglOk(detectWebGL());
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const solarKw = snapshot?.solar_kw ?? 6.42;
  const windKw = snapshot?.wind_kw ?? 0.0;
  const windSpeedMs = snapshot?.wind_speed_ms ?? 5.4;
  const loadKw = snapshot?.building_load_kw ?? 4.32;
  const evLoadKw = snapshot?.ev_load_kw ?? 0.0;
  const battChgKw = snapshot?.battery_charge_kw ?? 2.1;
  const battDisKw = snapshot?.battery_discharge_kw ?? 0.0;
  const battSocPct = snapshot?.battery_soc_pct ?? 78;
  const gridExpKw = snapshot?.grid_export_kw ?? 0.0;
  const gridImpKw = snapshot?.grid_import_kw ?? 0.0;

  const nodeMeta: Record<
    TwinNodeId,
    { title: string; status: string; desc: string; metric: string; route: string; label: string; icon: string }
  > = {
    solar: {
      title: "Rooftop Solar Array · Inverter A1",
      status: solarKw > 0.05 ? "Generating · MPPT Locked" : "Standby · Night",
      desc: "8x Monocrystalline PV · Tilted 22° Al-Frame · 98.4% Eff.",
      metric: `+${solarKw.toFixed(2)} kW`,
      route: "/solar",
      label: "Solar",
      icon: "solar_power",
    },
    battery: {
      title: "Industrial BESS Cabinet · Pack 01",
      status: battChgKw > 0.05 ? "Charging from Solar Surplus" : battDisKw > 0.05 ? "Discharging to Load" : "Float Standby",
      desc: `LiFePO4 Rack · ${(snapshot?.battery_stored_kwh ?? 21.4).toFixed(1)} kWh · ${Math.round(battSocPct)}% SoC`,
      metric:
        battChgKw > 0.05
          ? `-${battChgKw.toFixed(2)} kW Chg`
          : battDisKw > 0.05
            ? `+${battDisKw.toFixed(2)} kW Dis`
            : `${Math.round(battSocPct)}% Hold`,
      route: "/battery",
      label: "Battery",
      icon: "battery_charging_full",
    },
    building: {
      title:
        activeSiteId === "office"
          ? "Orchid Offices · Commercial Envelope"
          : activeSiteId === "microgrid"
            ? `${activeSite?.name || "Suryanagar Community"} · Microgrid Campus`
            : "Neem House Smart Envelope",
      status: `${snapshot?.online_devices_count ?? 14}/${snapshot?.total_devices_count ?? 16} Nodes Active`,
      desc:
        activeSiteId === "office"
          ? "3-Storey Glass Corporate Campus · Chillers, Atrium, LED Bays"
          : activeSiteId === "microgrid"
            ? "Community Microgrid Cluster · Shared PV, BESS & EV Fleet"
            : "2-Storey Luxury Home · HVAC, Appliances, Smart Lighting",
      metric: `${loadKw.toFixed(2)} kW Load`,
      route: "/devices",
      label: activeSiteId === "office" ? "Orchid" : activeSiteId === "microgrid" ? "Campus" : "House",
      icon: activeSiteId === "office" ? "apartment" : "home",
    },
    ev: {
      title: "EV Fastback & Level-2 Charger",
      status: evLoadKw > 0.05 ? "Active Charging · OCPP 2.0.1" : "Connected · TOU Off-Peak Ready",
      desc: "Tethered Type-2 Cable · Target 12 kWh by 06:00",
      metric: evLoadKw > 0.05 ? `${evLoadKw.toFixed(2)} kW Chg` : "0.00 kW (Ready)",
      route: "/ev",
      label: "EV Bay",
      icon: "ev_station",
    },
    wind: {
      title: "Three-Blade Micro Wind Turbine",
      status: windKw > 0.05 ? `Generating · ${windSpeedMs.toFixed(1)} m/s` : `Spinning Sensor · ${windSpeedMs.toFixed(1)} m/s`,
      desc: windKw > 0.05 ? "Active Aero Rotor -> AC Sync Bus" : "Anemometer Online · Auxiliary / Wind Standby",
      metric: `+${windKw.toFixed(2)} kW`,
      route: "/weather",
      label: "Wind",
      icon: "air",
    },
    grid: {
      title: "Utility Pole, Transformer & Smart Meter",
      status: gridExpKw > 0.05 ? "Exporting Surplus" : gridImpKw > 0.05 ? "Importing Deficit" : "Balanced Net-Zero Grid Tie",
      desc: `${snapshot?.timezone || "Asia/Kolkata"} · 11kV/415V Transformer · Bidirectional`,
      metric:
        gridExpKw > 0.05
          ? `-${gridExpKw.toFixed(2)} kW Exp`
          : gridImpKw > 0.05
            ? `+${gridImpKw.toFixed(2)} kW Imp`
            : "0.00 kW Net",
      route: "/microgrid",
      label: "Grid",
      icon: "electrical_services",
    },
  };

  const activeInfo = nodeMeta[selectedNode];

  const handleSelectAsset = useCallback(
    (nid: TwinNodeId, shouldFocus = false) => {
      setSelectedNode(nid);
      setShowFloatingCard(true);
      if (shouldFocus) {
        setFocusTrigger((n) => n + 1);
      }
    },
    [setSelectedNode],
  );

  const handleResetView = () => {
    setResetTrigger((n) => n + 1);
  };

  const handleToggleFullscreen = async () => {
    if (!stageRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await stageRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  };

  const fallbackView = (
    <div className={`relative w-full ${heightClass} bg-dark-surface overflow-hidden`}>
      <img
        src="/assets/microgrid-twin.png"
        alt="Interactive isometric 3D energy microgrid twin showing solar panels, battery bank, wind turbine and EV bay"
        className="w-full h-full object-cover"
      />
      {!compact && (
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {(["building", "solar", "battery", "wind", "ev", "grid"] as TwinNodeId[]).map((nid) => (
            <button
              key={nid}
              type="button"
              onClick={() => handleSelectAsset(nid)}
              className={`px-2.5 py-1 rounded-full text-label-sm backdrop-blur-md border ${
                selectedNode === nid
                  ? "bg-dark-primary text-dark-on-primary border-dark-primary"
                  : "bg-dark-surface/75 text-dark-on-surface border-dark-outline-variant"
              }`}
            >
              {nodeMeta[nid].label}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  // Render live interactive 3D whenever WebGL is available (Overview & Digital Twin)
  const useLive3D = (forceInteractive3D || webglOk) && webglOk;

  return (
    <div
      ref={stageRef}
      className={`relative rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-dark-surface ${
        isFullscreen ? "fixed inset-0 z-50 rounded-none flex flex-col" : ""
      }`}
    >
      {useLive3D ? (
        <SceneErrorBoundary fallback={fallbackView}>
          <Suspense fallback={fallbackView}>
            <div className={`relative w-full ${isFullscreen ? "flex-1 min-h-0" : heightClass}`}>
              <LazyMicrogrid3DScene
                siteId={activeSiteId}
                selectedNode={selectedNode}
                onSelectNode={(nid) => handleSelectAsset(nid, showFullControls)}
                solarKw={solarKw}
                windKw={windKw}
                windSpeedMs={windSpeedMs}
                loadKw={loadKw}
                evLoadKw={evLoadKw}
                gridExportKw={gridExpKw}
                gridImportKw={gridImpKw}
                batteryChargeKw={battChgKw}
                batteryDischargeKw={battDisKw}
                batterySocPct={battSocPct}
                nightMode={nightMode}
                reducedMotion={reducedMotion}
                focusTrigger={focusTrigger}
                resetTrigger={resetTrigger}
                controlsRef={controlsRef}
              />

              {/* Single Non-Overlapping Overlay Toolbar (Asset Chips + Camera/Day/Fullscreen Controls) */}
              {(!compact || showFullControls) && (
                <div className="absolute top-2.5 inset-x-2.5 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                  {!compact ? (
                    <div className="flex flex-wrap gap-1.5 pointer-events-auto">
                      {(["building", "solar", "battery", "wind", "ev", "grid"] as TwinNodeId[]).map((nid) => (
                        <button
                          key={nid}
                          type="button"
                          onClick={() => handleSelectAsset(nid, true)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-label backdrop-blur-md border transition-colors ${
                            selectedNode === nid
                              ? "bg-emerald-green text-on-emerald-green border-emerald-green"
                              : "bg-[#091121]/85 text-slate-100 border-slate-700 hover:border-emerald-green/60"
                          }`}
                        >
                          <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                            {nodeMeta[nid].icon}
                          </span>
                          <span>{nodeMeta[nid].label}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div />
                  )}

                  {showFullControls && (
                    <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto ml-auto">
                      <button
                        type="button"
                        onClick={() => setNightMode((v) => !v)}
                        className="px-2.5 py-1 rounded-full bg-[#091121]/85 backdrop-blur-md border border-slate-700 text-slate-100 text-[11px] font-label hover:border-emerald-green/60"
                      >
                        {nightMode ? "Night" : "Day"}
                      </button>
                      <button
                        type="button"
                        onClick={handleResetView}
                        className="px-2.5 py-1 rounded-full bg-[#091121]/85 backdrop-blur-md border border-slate-700 text-slate-100 text-[11px] font-label hover:border-emerald-green/60"
                      >
                        Reset View
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleFullscreen}
                        className="px-2.5 py-1 rounded-full bg-[#091121]/85 backdrop-blur-md border border-slate-700 text-slate-100 text-[11px] font-label hover:border-emerald-green/60"
                      >
                        {isFullscreen ? "Exit Full" : "Fullscreen"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setReducedMotion((v) => !v)}
                        className="px-2.5 py-1 rounded-full bg-[#091121]/85 backdrop-blur-md border border-slate-700 text-slate-100 text-[11px] font-label"
                      >
                        {reducedMotion ? "Motion: Reduced" : "Motion: Live"}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Compact Floating Asset Inspection Overlay (High-Contrast Solid-Glass Surface) */}
              {!compact && showFullControls && showFloatingCard && (
                <div className="hidden sm:flex absolute bottom-3 left-3 z-10 max-w-xs w-full rounded-lg bg-[#091121]/95 backdrop-blur-md border border-emerald-green/45 p-3 flex-col gap-2 shadow-2xl">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="material-symbols-outlined text-emerald-green text-[18px] shrink-0" aria-hidden="true">
                        {activeInfo.icon}
                      </span>
                      <span className="font-title text-label-md text-slate-100 truncate">{activeInfo.title}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowFloatingCard(false)}
                      aria-label="Hide floating telemetry card"
                      className="text-slate-400 hover:text-slate-100"
                    >
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-body text-[11px] text-cyan-accent truncate">{activeInfo.status}</span>
                    <span className="font-mono text-mono-sm text-emerald-green shrink-0">{activeInfo.metric}</span>
                  </div>
                  <p className="font-body text-[11px] text-slate-300">{activeInfo.desc}</p>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-700/80">
                    <button
                      type="button"
                      onClick={() => setFocusTrigger((n) => n + 1)}
                      className="text-[11px] font-label text-slate-100 hover:text-emerald-green"
                    >
                      Focus Camera
                    </button>
                    <Link to={activeInfo.route} className="text-[11px] font-label text-cyan-accent hover:underline">
                      Open Module →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </Suspense>
        </SceneErrorBoundary>
      ) : (
        fallbackView
      )}

      {compact ? (
        <div className="absolute inset-x-0 bottom-0 bg-dark-surface/90 backdrop-blur-md px-gutter-md py-gutter-sm flex items-center justify-between">
          <span className="font-title text-title-md text-dark-on-surface">3D Energy Twin · Live</span>
          <span className="font-mono text-mono-sm text-cyan-accent tabular-nums">
            Net {loadKw.toFixed(2)} kW
          </span>
        </div>
      ) : (
        <div className="bg-dark-surface/95 backdrop-blur-md border-t border-dark-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <span className="material-symbols-outlined text-emerald-green text-[22px] shrink-0" aria-hidden="true">
              {activeInfo.icon}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-title text-title-md text-dark-on-surface truncate">{activeInfo.title}</p>
                <span className="px-2 py-0.5 rounded-full bg-emerald-green/15 text-emerald-green text-[11px] font-label">
                  {activeInfo.status}
                </span>
                <Link to={activeInfo.route} className="text-label-sm text-cyan-accent hover:underline font-label">
                  Inspect →
                </Link>
              </div>
              <p className="font-body text-body-sm text-dark-on-surface-variant truncate">{activeInfo.desc}</p>
            </div>
          </div>
          <div className="flex items-center gap-gutter-lg shrink-0">
            <div className="text-right">
              <span className="block font-label text-label-sm text-dark-on-surface-variant">Asset Telemetry</span>
              <span className="font-mono text-mono-md text-emerald-green tabular-nums">{activeInfo.metric}</span>
            </div>
            <div className="text-right">
              <span className="block font-label text-label-sm text-dark-on-surface-variant">Building Load</span>
              <span className="font-mono text-mono-md text-cyan-accent tabular-nums">{loadKw.toFixed(2)} kW</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
