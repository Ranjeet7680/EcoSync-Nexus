import React from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { BatterySystemMesh } from "./twin/BatterySystemMesh";
import { EnergyFlowNetwork } from "./twin/EnergyFlowNetwork";
import { EnvironmentLandscape } from "./twin/EnvironmentLandscape";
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
  reducedMotion: boolean;
  focusTrigger: number;
  resetTrigger: number;
  controlsRef: React.MutableRefObject<OrbitControlsImpl | null>;
}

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
  reducedMotion,
  focusTrigger,
  resetTrigger,
  controlsRef,
}) => {
  const skyColor = nightMode ? "#060D1B" : "#C5D7EA";
  const isOffice = siteId === "office" || siteId === "commercial";
  const isMicrogrid = siteId === "microgrid";
  const roofOffsetY = isOffice || isMicrogrid ? 1.3 : 0;

  return (
    <>
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[skyColor, 28, 68]} />

      <HDREnvironmentRig nightMode={nightMode} />

      {/* Atmospheric + Shadow-Casting Architectural Lighting Rig */}
      <hemisphereLight
        args={[nightMode ? "#93C5FD" : "#E0F2FE", nightMode ? "#0F172A" : "#334155", nightMode ? 0.62 : 1.0]}
      />
      <directionalLight
        position={[12, 16, 10]}
        intensity={nightMode ? 1.25 : 2.15}
        color={nightMode ? "#E2E8F0" : "#FFFBEB"}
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
      <pointLight
        position={[1.5, 3.2, 1.8]}
        intensity={nightMode ? 1.7 : 0.4}
        color="#10B981"
        distance={10}
        decay={2}
      />
      <pointLight
        position={[-1.5, 2.6, 1.4]}
        intensity={nightMode ? 1.45 : 0.3}
        color="#FBBF24"
        distance={9}
        decay={2}
      />

      <ContactShadows
        position={[0, 0.026, 0]}
        opacity={nightMode ? 0.44 : 0.36}
        scale={22}
        blur={1.8}
        far={8}
        frames={1}
        resolution={256}
      />

      {/* Full Campus Plinth + Extended Background Skyline, Sky, Moon/Sun, Stars & Clouds */}
      <EnvironmentLandscape nightMode={nightMode} reducedMotion={reducedMotion} siteId={siteId} />

      {/* Site-Adaptive Primary Architecture: Orchid Offices / Suryanagar Microgrid / Neem House */}
      {isOffice || isMicrogrid ? (
        <OrchidOfficesMesh
          selected={selectedNode === "building"}
          nightMode={nightMode}
          loadKw={loadKw}
          isMicrogridCluster={isMicrogrid}
          onSelect={() => onSelectNode("building")}
        />
      ) : (
        <SmartHouseMesh
          selected={selectedNode === "building"}
          nightMode={nightMode}
          loadKw={loadKw}
          onSelect={() => onSelectNode("building")}
        />
      )}

      {/* Detailed Tilted Monocrystalline Solar PV Array + Inverter */}
      <SolarArrayMesh
        selected={selectedNode === "solar"}
        solarKw={solarKw}
        roofOffsetY={roofOffsetY}
        onSelect={() => onSelectNode("solar")}
      />

      {/* Industrial LiFePO4 Battery Cabinets + Dynamic SoC LEDs */}
      <BatterySystemMesh
        selected={selectedNode === "battery"}
        socPct={batterySocPct}
        chargeKw={batteryChargeKw}
        dischargeKw={batteryDischargeKw}
        reducedMotion={reducedMotion}
        onSelect={() => onSelectNode("battery")}
      />

      {/* Aerodynamic 3-Blade Wind Turbine with Physically Driven Speed */}
      <WindTurbineMesh
        selected={selectedNode === "wind"}
        windSpeedMs={windSpeedMs}
        windKw={windKw}
        reducedMotion={reducedMotion}
        onSelect={() => onSelectNode("wind")}
      />

      {/* Detailed 3D Electric Car + Smart Level-2 Charger + Tethered Cable */}
      <EvStationMesh
        selected={selectedNode === "ev"}
        evLoadKw={evLoadKw}
        reducedMotion={reducedMotion}
        onSelect={() => onSelectNode("ev")}
      />

      {/* Distribution Pole, Transformer, Overhead Cables & Bidirectional Smart Meter */}
      <GridInfrastructureMesh
        selected={selectedNode === "grid"}
        gridImportKw={gridImportKw}
        gridExportKw={gridExportKw}
        onSelect={() => onSelectNode("grid")}
      />

      {/* Data-Driven Animated Energy Flow Conduits & Directional Arrows */}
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
        controlsRef={controlsRef}
      />

      {/* Only mount EffectComposer when bloom is enabled so R3F renders normally in reduced motion */}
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
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ position: [15.2, 10.8, 16.0], fov: 36, near: 0.2, far: 160 }}
    >
      <SceneContent {...props} />
    </Canvas>
  );
};
