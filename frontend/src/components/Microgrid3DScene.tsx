import React from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { BatterySystemMesh } from "./twin/BatterySystemMesh";
import { CommunityMicrogridMesh } from "./twin/CommunityMicrogridMesh";
import { EnergyFlowNetwork } from "./twin/EnergyFlowNetwork";
import {
  EnvironmentLandscape,
  type TimeOfDayMode,
  type WeatherCondition,
} from "./twin/EnvironmentLandscape";
import { EvStationMesh } from "./twin/EvStationMesh";
import { GridInfrastructureMesh } from "./twin/GridInfrastructureMesh";
import { OrchidOfficesMesh } from "./twin/OrchidOfficesMesh";
import { CameraRig, HDREnvironmentRig, SubtleBloomPost } from "./twin/PostEffectsAndRig";
import { SmartHouseMesh } from "./twin/SmartHouseMesh";
import { SolarArrayMesh } from "./twin/SolarArrayMesh";
import { WindTurbineMesh } from "./twin/WindTurbineMesh";

export type TwinNodeId = "solar" | "battery" | "grid" | "ev" | "building" | "wind";

export interface Microgrid3DSceneProps {
  siteId?: string;
  selectedNode: TwinNodeId;
  onSelectNode: (node: TwinNodeId) => void;
  solarKw: number;
  windKw: number;
  windSpeedMs: number;
  loadKw: number;
  evLoadKw: number;
  gridExportKw: number;
  gridImportKw: number;
  batteryChargeKw: number;
  batteryDischargeKw: number;
  batterySocPct: number;
  nightMode: boolean;
  timeOfDay?: TimeOfDayMode;
  weather?: WeatherCondition;
  transparentWalls?: boolean;
  exploded?: boolean;
  undergroundCables?: boolean;
  thermalMode?: boolean;
  floorFilter?: "all" | "gf" | "ff" | "rf";
  showFlows?: boolean;
  tourActive?: boolean;
  hasFault?: boolean;
  reducedMotion: boolean;
  focusTrigger: number;
  resetTrigger: number;
  controlsRef: React.MutableRefObject<OrbitControlsImpl | null>;
  onCanvasCreated?: (canvas: HTMLCanvasElement) => void;
}

const SKY_COLORS: Record<TimeOfDayMode, string> = {
  night: "#050B14",
  day: "#B9D1E8",
  sunrise: "#D99178",
  sunset: "#4E3A5E",
};

const SceneContent: React.FC<Microgrid3DSceneProps> = ({
  siteId = "home",
  selectedNode,
  onSelectNode,
  solarKw,
  windKw,
  windSpeedMs,
  loadKw,
  evLoadKw,
  gridExportKw,
  gridImportKw,
  batteryChargeKw,
  batteryDischargeKw,
  batterySocPct,
  nightMode,
  timeOfDay = nightMode ? "night" : "day",
  weather = "clear",
  transparentWalls = false,
  exploded = false,
  undergroundCables = false,
  thermalMode = false,
  floorFilter = "all",
  showFlows = true,
  tourActive = false,
  hasFault = false,
  reducedMotion,
  focusTrigger,
  resetTrigger,
  controlsRef,
}) => {
  const skyColor = weather === "rain" && !nightMode ? "#4F6278" : SKY_COLORS[timeOfDay];
  const isNight = timeOfDay === "night";
  const isOffice = siteId === "office" || siteId === "commercial";
  const isMicrogrid = siteId === "microgrid";
  const roofOffsetY = (isOffice ? 1.3 : 0) + (exploded ? (isOffice ? 1.43 : 1.15) : 0);

  return (
    <>
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[skyColor, 42, 95]} />

      <HDREnvironmentRig nightMode={isNight} />

      <hemisphereLight
        args={[
          isNight ? "#93C5FD" : timeOfDay === "sunrise" ? "#FDBA74" : timeOfDay === "sunset" ? "#FDA4AF" : "#E0F2FE",
          isNight ? "#0F172A" : "#334155",
          isNight ? 0.64 : 1.0,
        ]}
      />
      <directionalLight
        position={timeOfDay === "sunrise" ? [-14, 9, 8] : timeOfDay === "sunset" ? [14, 8, 8] : [12, 16, 10]}
        intensity={isNight ? 1.25 : weather === "clear" ? 2.15 : 1.35}
        color={timeOfDay === "sunrise" ? "#FED7AA" : timeOfDay === "sunset" ? "#FECDD3" : isNight ? "#E2E8F0" : "#FFFBEB"}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={2}
        shadow-camera-far={44}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />
      <pointLight position={[1.5, 3.2, 1.8]} intensity={isNight ? 1.7 : 0.4} color="#10D99A" distance={10} decay={2} />
      <pointLight position={[-1.5, 2.6, 1.4]} intensity={isNight ? 1.45 : 0.3} color="#FBBF24" distance={9} decay={2} />

      <ContactShadows
        position={[0, 0.026, 0]}
        opacity={isNight ? 0.44 : 0.36}
        scale={22}
        blur={1.8}
        far={8}
        frames={1}
        resolution={256}
      />

      <EnvironmentLandscape
        nightMode={isNight}
        timeOfDay={timeOfDay}
        weather={weather}
        windSpeedMs={windSpeedMs}
        reducedMotion={reducedMotion}
        siteId={siteId}
      />

      {/* Distinct 3D Architectural Environment per Active Site */}
      {isMicrogrid ? (
        <CommunityMicrogridMesh
          selected={selectedNode === "building"}
          nightMode={isNight}
          loadKw={loadKw}
          transparentWalls={transparentWalls}
          exploded={exploded}
          thermalMode={thermalMode}
          reducedMotion={reducedMotion}
          onSelect={() => onSelectNode("building")}
        />
      ) : isOffice ? (
        <OrchidOfficesMesh
          selected={selectedNode === "building"}
          nightMode={isNight}
          loadKw={loadKw}
          transparentWalls={transparentWalls}
          exploded={exploded}
          thermalMode={thermalMode}
          floorFilter={floorFilter}
          reducedMotion={reducedMotion}
          onSelect={() => onSelectNode("building")}
        />
      ) : (
        <SmartHouseMesh
          selected={selectedNode === "building"}
          nightMode={isNight}
          loadKw={loadKw}
          transparentWalls={transparentWalls}
          exploded={exploded}
          thermalMode={thermalMode}
          floorFilter={floorFilter === "rf" ? "all" : floorFilter}
          reducedMotion={reducedMotion}
          onSelect={() => onSelectNode("building")}
        />
      )}

      <SolarArrayMesh
        selected={selectedNode === "solar"}
        solarKw={solarKw}
        roofOffsetY={roofOffsetY}
        reducedMotion={reducedMotion}
        onSelect={() => onSelectNode("solar")}
      />

      <BatterySystemMesh
        selected={selectedNode === "battery"}
        socPct={batterySocPct}
        chargeKw={batteryChargeKw}
        dischargeKw={batteryDischargeKw}
        reducedMotion={reducedMotion}
        onSelect={() => onSelectNode("battery")}
      />

      <WindTurbineMesh
        selected={selectedNode === "wind"}
        windSpeedMs={windSpeedMs}
        windKw={windKw}
        reducedMotion={reducedMotion}
        onSelect={() => onSelectNode("wind")}
      />

      <EvStationMesh
        selected={selectedNode === "ev"}
        evLoadKw={evLoadKw}
        reducedMotion={reducedMotion}
        onSelect={() => onSelectNode("ev")}
      />

      <GridInfrastructureMesh
        selected={selectedNode === "grid"}
        gridImportKw={gridImportKw}
        gridExportKw={gridExportKw}
        reducedMotion={reducedMotion}
        onSelect={() => onSelectNode("grid")}
      />

      <EnergyFlowNetwork
        solarKw={solarKw}
        windKw={windKw}
        loadKw={loadKw}
        evLoadKw={evLoadKw}
        batteryChargeKw={batteryChargeKw}
        batteryDischargeKw={batteryDischargeKw}
        gridExportKw={gridExportKw}
        gridImportKw={gridImportKw}
        reducedMotion={reducedMotion}
        showFlows={showFlows}
        undergroundCables={undergroundCables}
        hasFault={hasFault}
      />

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        enablePan
        panSpeed={0.65}
        minDistance={5.5}
        maxDistance={32}
        maxPolarAngle={Math.PI / 2.08}
      />
      <CameraRig
        selectedNode={selectedNode}
        focusTrigger={focusTrigger}
        resetTrigger={resetTrigger}
        reducedMotion={reducedMotion}
        tourActive={tourActive}
        controlsRef={controlsRef}
      />

      {!reducedMotion && <SubtleBloomPost enabled />}
    </>
  );
};

export const Microgrid3DScene: React.FC<Microgrid3DSceneProps> = (props) => {
  const isNarrow = typeof window !== "undefined" && window.innerWidth < 768;
  return (
    <Canvas
      shadows
      dpr={isNarrow ? [1, 1.35] : [1, 1.75]}
      style={{ width: "100%", height: "100%", display: "block" }}
      gl={{ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}
      camera={{ position: [15.2, 10.8, 16.0], fov: 36, near: 0.2, far: 160 }}
      onCreated={({ gl }) => props.onCanvasCreated?.(gl.domElement)}
    >
      <SceneContent {...props} />
    </Canvas>
  );
};
