import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface FlowLinkProps {
  points: [number, number, number][];
  color: string;
  active: boolean;
  showFlows: boolean;
  powerKw: number;
  reducedMotion: boolean;
}

const PARTICLE_COUNT = 5;

const FlowConduit: React.FC<FlowLinkProps> = ({ points, color, active, showFlows, powerKw, reducedMotion }) => {
  const particlesRef = useRef<THREE.InstancedMesh>(null);
  const arrowsRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const upAxis = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  const { curve, tubeGeo } = useMemo(() => {
    const vecs = points.map((p) => new THREE.Vector3(...p));
    const c = new THREE.CatmullRomCurve3(vecs);
    const geo = new THREE.TubeGeometry(c, 36, active && showFlows ? 0.044 : 0.024, 8, false);
    return { curve: c, tubeGeo: geo };
  }, [points, active, showFlows]);

  useEffect(() => {
    return () => {
      tubeGeo.dispose();
    };
  }, [tubeGeo]);

  // Speed scales cleanly with kW power magnitude
  const speed = Math.min(1.05, 0.24 + Math.sqrt(Math.max(0.1, powerKw)) * 0.14);

  useFrame(({ clock }) => {
    if (!active || !showFlows) return;
    const tBase = reducedMotion ? 0.35 : clock.getElapsedTime() * speed;

    if (particlesRef.current) {
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const u = (tBase + i / PARTICLE_COUNT) % 1;
        const pos = curve.getPointAt(u);
        dummy.position.copy(pos);
        const pulse = reducedMotion ? 1 : 0.85 + 0.35 * Math.sin(clock.getElapsedTime() * 6 + i);
        dummy.scale.setScalar(pulse);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        particlesRef.current.setMatrixAt(i, dummy.matrix);
      }
      particlesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (arrowsRef.current) {
      for (let i = 0; i < 2; i++) {
        const u = (tBase + 0.15 + i * 0.5) % 1;
        const pos = curve.getPointAt(u);
        const tan = curve.getTangentAt(u).normalize();
        dummy.position.copy(pos);
        dummy.quaternion.setFromUnitVectors(upAxis, tan);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        arrowsRef.current.setMatrixAt(i, dummy.matrix);
      }
      arrowsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color={active && showFlows ? color : "#1E293B"}
          emissive={active && showFlows ? color : "#000000"}
          emissiveIntensity={active && showFlows ? 0.55 : 0}
          roughness={0.35}
          metalness={0.4}
        />
      </mesh>

      {active && showFlows && (
        <>
          <instancedMesh ref={particlesRef} args={[undefined, undefined, PARTICLE_COUNT]}>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.65} />
          </instancedMesh>
          <instancedMesh ref={arrowsRef} args={[undefined, undefined, 2]}>
            <coneGeometry args={[0.11, 0.24, 10]} />
            <meshStandardMaterial color="#F8FAFC" emissive={color} emissiveIntensity={1.45} />
          </instancedMesh>
        </>
      )}
    </group>
  );
};

interface EnergyFlowNetworkProps {
  solarKw: number;
  windKw: number;
  loadKw: number;
  evLoadKw: number;
  batteryChargeKw: number;
  batteryDischargeKw: number;
  gridExportKw: number;
  gridImportKw: number;
  reducedMotion: boolean;
  showFlows?: boolean;
  undergroundCables?: boolean;
  hasFault?: boolean;
}

export const EnergyFlowNetwork: React.FC<EnergyFlowNetworkProps> = ({
  solarKw,
  windKw,
  loadKw,
  evLoadKw,
  batteryChargeKw,
  batteryDischargeKw,
  gridExportKw,
  gridImportKw,
  reducedMotion,
  showFlows = true,
  undergroundCables = false,
  hasFault = false,
}) => {
  const depthY = undergroundCables ? -0.18 : 0;

  const paths = useMemo(
    () => ({
      solarToHouse: [
        [1.48, 1.25, -1.5],
        [1.52, 0.55 + depthY, -0.6],
        [0.95, 0.35 + depthY, 0.25],
      ] as [number, number, number][],
      solarToBattery: [
        [1.56, 1.18, -1.35],
        [2.05, 0.45 + depthY, -0.35],
        [2.0, 0.45, 0.52],
      ] as [number, number, number][],
      solarToGrid: [
        [1.42, 0.32 + depthY, -1.2],
        [-0.8, 0.18 + depthY, 1.85],
        [-4.25, 0.4, 2.38],
      ] as [number, number, number][],
      batteryToHouse: [
        [1.5, 0.42 + depthY, 0.72],
        [1.1, 0.42 + depthY, 0.22],
        [0.72, 0.44, -0.25],
      ] as [number, number, number][],
      gridToHouse: [
        [-4.25, 0.38, 2.35],
        [-1.8, 0.18 + depthY, 1.75],
        [0.45, 0.35, 0.45],
      ] as [number, number, number][],
      houseToEv: [
        [1.35, 0.35 + depthY, 0.15],
        [3.1, 0.18 + depthY, 0.55],
        [5.18, 0.52, 1.26],
      ] as [number, number, number][],
      windToHouse: [
        [-5.45, 0.35, -2.65],
        [-3.9, 0.2 + depthY, -2.0],
        [-1.8, 0.38, -1.2],
      ] as [number, number, number][],
    }),
    [depthY],
  );

  return (
    <group>
      {/* Translucent Underground Duct Reveal Strip when Underground Inspection is Active */}
      {undergroundCables && (
        <mesh position={[0, 0.045, 0.65]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[12.5, 4.8]} />
          <meshBasicMaterial color="#00D9FF" transparent opacity={0.14} wireframe />
        </mesh>
      )}

      {/* Green = Renewable Generation (Solar -> House / Export, Wind -> House) */}
      <FlowConduit
        points={paths.solarToHouse}
        color="#10D99A"
        active={solarKw > 0.05 && loadKw > 0.05}
        showFlows={showFlows}
        powerKw={Math.min(solarKw, loadKw)}
        reducedMotion={reducedMotion}
      />
      <FlowConduit
        points={paths.solarToGrid}
        color="#10D99A"
        active={gridExportKw > 0.05}
        showFlows={showFlows}
        powerKw={gridExportKw}
        reducedMotion={reducedMotion}
      />
      <FlowConduit
        points={paths.windToHouse}
        color="#10D99A"
        active={windKw > 0.05}
        showFlows={showFlows}
        powerKw={windKw}
        reducedMotion={reducedMotion}
      />

      {/* Cyan = Battery Charging */}
      <FlowConduit
        points={paths.solarToBattery}
        color="#00D9FF"
        active={solarKw > 0.05 && batteryChargeKw > 0.05}
        showFlows={showFlows}
        powerKw={batteryChargeKw}
        reducedMotion={reducedMotion}
      />

      {/* Purple = Battery Discharging */}
      <FlowConduit
        points={paths.batteryToHouse}
        color="#9466FF"
        active={batteryDischargeKw > 0.05}
        showFlows={showFlows}
        powerKw={batteryDischargeKw}
        reducedMotion={reducedMotion}
      />

      {/* Blue = Grid Import Electricity */}
      <FlowConduit
        points={paths.gridToHouse}
        color="#397BFF"
        active={gridImportKw > 0.05}
        showFlows={showFlows}
        powerKw={gridImportKw}
        reducedMotion={reducedMotion}
      />

      {/* Orange = High Consumption / EV Charger (Red if fault detected) */}
      <FlowConduit
        points={paths.houseToEv}
        color={hasFault ? "#FF5263" : "#FFB547"}
        active={evLoadKw > 0.05 || hasFault}
        showFlows={showFlows}
        powerKw={hasFault ? 4.0 : evLoadKw}
        reducedMotion={reducedMotion}
      />
    </group>
  );
};
