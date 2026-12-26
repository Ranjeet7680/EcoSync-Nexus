import React, { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useEcoSync } from "../context/EcoSyncContext";
import type { PowerSnapshot } from "../types/api";
import type { TwinNodeId } from "./Microgrid3DScene";
import type { TimeOfDayMode, WeatherCondition } from "./twin/EnvironmentLandscape";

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

const TIME_ORDER: TimeOfDayMode[] = ["night", "day", "sunset", "sunrise"];
const WEATHER_ORDER: WeatherCondition[] = ["clear", "cloudy", "rain"];

export const DigitalTwinStage: React.FC<DigitalTwinStageProps> = ({
  snapshot,
  heightClass = "h-72",
  compact = false,
  showFullControls = false,
  forceInteractive3D = false,
  selectedNode: controlledNode,
  onSelectNode: controlledOnSelect,
}) => {
  const { activeSiteId, activeSite, pushToast } = useEcoSync();
  const [internalNode, setInternalNode] = useState<TwinNodeId>("solar");
  const selectedNode = controlledNode ?? internalNode;
  const setSelectedNode = controlledOnSelect ?? setInternalNode;

  const [reducedMotion, setReducedMotion] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDayMode>("night");
  const [weather, setWeather] = useState<WeatherCondition>("clear");
  const [transparentWalls, setTransparentWalls] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [undergroundCables, setUndergroundCables] = useState(false);
  const [thermalMode, setThermalMode] = useState(false);
  const [floorFilter, setFloorFilter] = useState<"all" | "gf" | "ff" | "rf">("all");
  const [showFlows, setShowFlows] = useState(true);
  const [tourActive, setTourActive] = useState(false);

  const [webglOk, setWebglOk] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFloatingCard, setShowFloatingCard] = useState(true);
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [resetTrigger, setResetTrigger] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);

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
  const hasFault = ((snapshot?.total_devices_count ?? 16) - (snapshot?.online_devices_count ?? 14)) > 2;

  const nodeMeta: Record<
    TwinNodeId,
    { title: string; status: string; desc: string; metric: string; route: string; label: string; icon: string }
  > = {
    solar: {
      title: "Rooftop Solar Array · Inverter A1",
      status: solarKw > 0.05 ? "Generating · MPPT Locked" : "Standby · Low Irradiance",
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
          ? "3-Storey Glass Corporate Campus · Chillers, Server Room, LED Bays"
          : activeSiteId === "microgrid"
            ? "Community Microgrid Cluster · Shared PV, BESS, Villas & EV Shuttles"
            : "2-Storey Luxury Home · Living, Kitchen, Bedroom Fans & Smart Meter",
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
      setTourActive(false);
      setSelectedNode(nid);
      setShowFloatingCard(true);
      if (shouldFocus) {
        setFocusTrigger((n) => n + 1);
      }
    },
    [setSelectedNode],
  );

  const handleResetView = () => {
    setTourActive(false);
    setExploded(false);
    setTransparentWalls(false);
    setUndergroundCables(false);
    setThermalMode(false);
    setFloorFilter("all");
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

  const handleCaptureScreenshot = () => {
    try {
      const canvas = glCanvasRef.current || stageRef.current?.querySelector("canvas");
      if (!canvas) {
        pushToast("Using SVG fallback diagram; PNG canvas capture requires WebGL.", "info");
        return;
      }
      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `ecosync-3d-twin-${activeSiteId}-${Date.now()}.png`;
      a.click();
      pushToast("Captured 3D Digital Twin snapshot PNG.", "success");
    } catch {
      pushToast("Unable to export 3D snapshot.", "error");
    }
  };

  // Interactive Animated SVG Diagram Fallback (Merged & upgraded from EcoSync_Upgrade.zip)
  const fallbackView = (
    <div className={`relative w-full ${heightClass} bg-[#050B14] overflow-hidden flex items-center justify-center p-4`}>
      <svg viewBox="0 0 820 340" className="w-full h-full max-w-3xl" role="img" aria-label="Interactive EcoSync Energy Flow Map">
        <defs>
          <radialGradient id="twinGlow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#10D99A" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#050B14" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="820" height="340" fill="url(#twinGlow)" rx="12" />
        {/* Animated Conduits */}
        {showFlows && (
          <>
            <path d="M 180 95 L 400 170" stroke="#10D99A" strokeWidth="3" strokeDasharray="8 6" className="nxflow" />
            <path d="M 180 245 L 400 170" stroke={battDisKw > 0.05 ? "#9466FF" : "#00D9FF"} strokeWidth="3" strokeDasharray="8 6" className="nxflow" />
            <path d="M 640 95 L 400 170" stroke="#397BFF" strokeWidth="3" strokeDasharray="8 6" className="nxflow" />
            <path d="M 400 170 L 640 245" stroke="#FFB547" strokeWidth="3" strokeDasharray="8 6" className="nxflow" />
          </>
        )}
        {/* Interactive Nodes */}
        {[
          { id: "solar" as TwinNodeId, x: 70, y: 55, label: "Solar PV", val: `+${solarKw.toFixed(1)} kW`, stroke: "#10D99A" },
          { id: "battery" as TwinNodeId, x: 70, y: 205, label: `BESS ${Math.round(battSocPct)}%`, val: battChgKw > 0 ? `-${battChgKw.toFixed(1)} kW` : `+${battDisKw.toFixed(1)} kW`, stroke: "#00D9FF" },
          { id: "building" as TwinNodeId, x: 315, y: 125, label: activeSite?.name || "Smart Bus", val: `${loadKw.toFixed(1)} kW`, stroke: "#397BFF" },
          { id: "grid" as TwinNodeId, x: 560, y: 55, label: "Utility Grid", val: gridExpKw > 0 ? `-${gridExpKw.toFixed(1)} kW` : `+${gridImpKw.toFixed(1)} kW`, stroke: "#9466FF" },
          { id: "ev" as TwinNodeId, x: 560, y: 205, label: "EV Charger", val: `${evLoadKw.toFixed(1)} kW`, stroke: "#FFB547" },
        ].map((n) => (
          <g key={n.id} onClick={() => handleSelectAsset(n.id)} style={{ cursor: "pointer" }}>
            <rect
              x={n.x}
              y={n.y}
              width="175"
              height="74"
              rx="12"
              fill="#091321"
              stroke={selectedNode === n.id ? "#10D99A" : n.stroke}
              strokeWidth={selectedNode === n.id ? "2.5" : "1.4"}
            />
            <text x={n.x + 14} y={n.y + 28} fill="#F4F8FF" fontSize="13" fontWeight="700">
              {n.label}
            </text>
            <text x={n.x + 14} y={n.y + 52} fill={n.stroke} fontSize="14" fontFamily="monospace" fontWeight="700">
              {n.val}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );

  const useLive3D = (forceInteractive3D || webglOk) && webglOk;

  return (
    <div
      ref={stageRef}
      className={`relative rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-[#050B14] ${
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
                nightMode={timeOfDay === "night"}
                timeOfDay={timeOfDay}
                weather={weather}
                transparentWalls={transparentWalls}
                exploded={exploded}
                undergroundCables={undergroundCables}
                thermalMode={thermalMode}
                floorFilter={floorFilter}
                showFlows={showFlows}
                tourActive={tourActive}
                hasFault={hasFault}
                reducedMotion={reducedMotion}
                focusTrigger={focusTrigger}
                resetTrigger={resetTrigger}
                controlsRef={controlsRef}
                onCanvasCreated={(canvas) => {
                  glCanvasRef.current = canvas;
                }}
              />

              {/* Two-Group Glassmorphic Overlay Controls Bar (Horizontally Scrollable on Mobile) */}
              {(!compact || showFullControls) && (
                <div className="absolute top-2.5 sm:top-3 inset-x-2.5 sm:inset-x-3 z-10 flex flex-col sm:flex-row sm:flex-wrap sm:items-start sm:justify-between gap-1.5 sm:gap-2 pointer-events-none">
                  {!compact ? (
                    <div className="flex flex-nowrap sm:flex-wrap items-center gap-1 p-1 rounded-full bg-[#091321]/84 backdrop-blur-md border border-slate-700/75 shadow-lg pointer-events-auto overflow-x-auto no-scrollbar max-w-full">
                      {(["building", "solar", "battery", "wind", "ev", "grid"] as TwinNodeId[]).map((nid) => (
                        <button
                          key={nid}
                          type="button"
                          onClick={() => handleSelectAsset(nid, true)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-label whitespace-nowrap shrink-0 transition-all ${
                            selectedNode === nid
                              ? "bg-emerald-green text-on-emerald-green font-semibold shadow-sm"
                              : "text-slate-200 hover:bg-slate-800/80 hover:text-white"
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
                    <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 pointer-events-auto sm:ml-auto overflow-x-auto no-scrollbar max-w-full">
                      {/* Sky & Weather Capsule */}
                      <div className="flex items-center gap-1 p-1 rounded-full bg-[#091321]/84 backdrop-blur-md border border-slate-700/75 shadow-lg shrink-0">
                        <button
                          type="button"
                          onClick={() => setTimeOfDay((t) => TIME_ORDER[(TIME_ORDER.indexOf(t) + 1) % TIME_ORDER.length])}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-slate-100 text-[11px] font-label capitalize whitespace-nowrap hover:bg-slate-800/80 transition-colors"
                        >
                          <span className="material-symbols-outlined text-[13px] text-amber-warn" aria-hidden="true">
                            {timeOfDay === "night" ? "dark_mode" : timeOfDay === "day" ? "light_mode" : "wb_twilight"}
                          </span>
                          <span>Sky: {timeOfDay}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setWeather((w) => WEATHER_ORDER[(WEATHER_ORDER.indexOf(w) + 1) % WEATHER_ORDER.length])}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-slate-100 text-[11px] font-label capitalize whitespace-nowrap hover:bg-slate-800/80 transition-colors"
                        >
                          <span className="material-symbols-outlined text-[13px] text-cyan-accent" aria-hidden="true">
                            {weather === "clear" ? "wb_sunny" : weather === "cloudy" ? "cloud" : "rainy"}
                          </span>
                          <span>{weather}</span>
                        </button>
                      </div>

                      {/* Diagnostics & View Tools Capsule */}
                      <div className="flex flex-nowrap sm:flex-wrap items-center gap-1 p-1 rounded-full bg-[#091321]/84 backdrop-blur-md border border-slate-700/75 shadow-lg shrink-0">
                        <button
                          type="button"
                          onClick={() => setTransparentWalls((v) => !v)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-label transition-colors ${
                            transparentWalls
                              ? "bg-cyan-accent/20 text-cyan-accent border border-cyan-accent/50"
                              : "text-slate-200 hover:bg-slate-800/80"
                          }`}
                        >
                          X-Ray
                        </button>
                        <button
                          type="button"
                          onClick={() => setExploded((v) => !v)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-label transition-colors ${
                            exploded
                              ? "bg-cyan-accent/20 text-cyan-accent border border-cyan-accent/50"
                              : "text-slate-200 hover:bg-slate-800/80"
                          }`}
                        >
                          Explode
                        </button>
                        <button
                          type="button"
                          onClick={() => setUndergroundCables((v) => !v)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-label transition-colors ${
                            undergroundCables
                              ? "bg-cyan-accent/20 text-cyan-accent border border-cyan-accent/50"
                              : "text-slate-200 hover:bg-slate-800/80"
                          }`}
                        >
                          Cables
                        </button>
                        <button
                          type="button"
                          onClick={() => setThermalMode((v) => !v)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-label transition-colors ${
                            thermalMode
                              ? "bg-amber-warn/20 text-amber-warn border border-amber-warn/50"
                              : "text-slate-200 hover:bg-slate-800/80"
                          }`}
                        >
                          Thermal
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowFlows((v) => !v)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-label transition-colors ${
                            showFlows
                              ? "bg-emerald-green/20 text-emerald-green border border-emerald-green/45"
                              : "text-slate-200 hover:bg-slate-800/80"
                          }`}
                        >
                          Flows: {showFlows ? "On" : "Off"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setTourActive((v) => !v)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-label transition-colors ${
                            tourActive
                              ? "bg-purple-accent/25 text-purple-accent border border-purple-accent/50"
                              : "text-slate-200 hover:bg-slate-800/80"
                          }`}
                        >
                          {tourActive ? "Stop" : "Tour"}
                        </button>
                        <button
                          type="button"
                          onClick={handleCaptureScreenshot}
                          className="px-2.5 py-1 rounded-full text-slate-200 text-[11px] font-label hover:bg-slate-800/80 transition-colors"
                        >
                          PNG
                        </button>
                        <button
                          type="button"
                          onClick={handleResetView}
                          className="px-2.5 py-1 rounded-full text-slate-200 text-[11px] font-label hover:bg-slate-800/80 transition-colors"
                        >
                          Reset
                        </button>
                        <button
                          type="button"
                          onClick={handleToggleFullscreen}
                          className="px-2.5 py-1 rounded-full text-slate-200 text-[11px] font-label hover:bg-slate-800/80 transition-colors"
                        >
                          {isFullscreen ? "Exit" : "Full"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Floor Filter Bar + Legend when Full Controls are Visible */}
              {showFullControls && (
                <div className="hidden md:flex absolute bottom-3.5 right-3.5 z-10 items-center gap-2 rounded-full bg-[#091321]/88 backdrop-blur-md border border-slate-700/80 px-3 py-1.5 text-[10px] shadow-lg">
                  <span className="text-slate-400">Floor:</span>
                  {(["all", "gf", "ff", ...(activeSiteId === "office" ? ["rf"] : [])] as ("all" | "gf" | "ff" | "rf")[]).map(
                    (f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFloorFilter(f)}
                        className={`px-2 py-0.5 rounded-full uppercase font-label transition-colors ${
                          floorFilter === f ? "bg-emerald-green text-on-emerald-green font-semibold" : "text-slate-300 hover:bg-slate-800"
                        }`}
                      >
                        {f === "all" ? "All" : f === "gf" ? "L1" : f === "ff" ? "L2" : "L3"}
                      </button>
                    ),
                  )}
                  <span className="text-slate-600">|</span>
                  <span className="text-[#10D99A]">● Ren</span>
                  <span className="text-[#00D9FF]">● Chg</span>
                  <span className="text-[#9466FF]">● Dis</span>
                  <span className="text-[#397BFF]">● Grid</span>
                  <span className="text-[#FFB547]">● EV</span>
                </div>
              )}

              {/* Compact Floating Asset Inspection Overlay */}
              {!compact && showFullControls && (
                showFloatingCard ? (
                  <div className="hidden sm:flex absolute bottom-3.5 left-3.5 z-10 max-w-[295px] w-full rounded-xl bg-[#091321]/92 backdrop-blur-md border border-emerald-green/45 p-3 flex-col gap-1.5 shadow-2xl">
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
                    <p className="font-body text-[11px] text-slate-300 line-clamp-2">{activeInfo.desc}</p>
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
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowFloatingCard(true)}
                    className="hidden sm:inline-flex items-center gap-1.5 absolute bottom-3.5 left-3.5 z-10 px-3 py-1.5 rounded-full bg-[#091321]/88 backdrop-blur-md border border-emerald-green/40 text-slate-100 text-[11px] font-label hover:border-emerald-green"
                  >
                    <span className="material-symbols-outlined text-[14px] text-emerald-green" aria-hidden="true">info</span>
                    <span>Asset Card</span>
                  </button>
                )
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
          <span className="font-mono text-mono-sm text-cyan-accent tabular-nums">Net {loadKw.toFixed(2)} kW</span>
        </div>
      ) : (
        <div className="bg-dark-surface/95 backdrop-blur-md border-t border-dark-outline-variant p-3.5 sm:p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-gutter-md">
          <div className="flex items-start sm:items-center gap-2.5 sm:gap-gutter-sm min-w-0">
            <span className="material-symbols-outlined text-emerald-green text-[22px] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true">
              {activeInfo.icon}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-title text-title-md text-dark-on-surface">{activeInfo.title}</p>
                <span className="px-2 py-0.5 rounded-full bg-emerald-green/15 text-emerald-green text-[11px] font-label">
                  {activeInfo.status}
                </span>
              </div>
              <p className="font-body text-body-sm text-dark-on-surface-variant line-clamp-2 sm:truncate mt-0.5">{activeInfo.desc}</p>
            </div>
          </div>
          <div className="grid grid-cols-3 sm:flex items-center gap-2 sm:gap-gutter-lg pt-2 sm:pt-0 border-t sm:border-t-0 border-dark-outline-variant/60 shrink-0">
            <div className="sm:text-right">
              <span className="block font-label text-[10px] sm:text-label-sm text-dark-on-surface-variant">Asset</span>
              <span className="font-mono text-xs sm:text-mono-md text-emerald-green tabular-nums">{activeInfo.metric}</span>
            </div>
            <div className="sm:text-right">
              <span className="block font-label text-[10px] sm:text-label-sm text-dark-on-surface-variant">Load</span>
              <span className="font-mono text-xs sm:text-mono-md text-cyan-accent tabular-nums">{loadKw.toFixed(2)} kW</span>
            </div>
            <Link
              to={activeInfo.route}
              className="inline-flex items-center justify-center sm:justify-end gap-1 px-3 py-1.5 rounded-full bg-cyan-accent/15 border border-cyan-accent/35 text-xs font-label text-cyan-accent hover:bg-cyan-accent/25 sm:bg-transparent sm:border-0 sm:p-0"
            >
              <span>Inspect →</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
