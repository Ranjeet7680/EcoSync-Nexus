import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface FlowLinkProps {
  points: [number, number, number][];
  color: string;
  active: boolean;
  powerKw: number;
  reducedMotion: boolean;
}

const PARTICLE_COUNT = 5;

const FlowConduit: React.FC<FlowLinkProps> = ({ points, color, active, powerKw, reducedMotion }) => {
  const particlesRef = useRef<THREE.InstancedMesh>(null);
  const arrowsRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const upAxis = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  const { curve, tubeGeo } = useMemo(() => {
    const vecs = points.map((p) => new THREE.Vector3(...p));
    const c = new THREE.CatmullRomCurve3(vecs);
    const geo = new THREE.TubeGeometry(c, 36, active ? 0.042 : 0.024, 8, false);
    return { curve: c, tubeGeo: geo };
  }, [points, active]);

  useEffect(() => {
    return () => {
      tubeGeo.dispose();
    };
  }, [tubeGeo]);

  // Speed scales cleanly with kW power magnitude
  const speed = Math.min(0.95, 0.22 + Math.sqrt(Math.max(0.1, powerKw)) * 0.14);

  useFrame(({ clock }) => {
    if (!active) return;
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
      {/* Physical Conduit Pipe */}
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color={active ? color : "#1E293B"}
          emissive={active ? color : "#000000"}
          emissiveIntensity={active ? 0.55 : 0}
          roughness={0.35}
          metalness={0.4}
        />
      </mesh>

      {/* Instanced Flowing Particles & Directional Arrows (ONLY rendered when flow is active) */}
      {active && (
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
}) => {
  // Exact 3D anchor coordinates matching Solar Inverter (1.48, 1.38, -1.5),
  // House Main Bus (0.65, 0.55, -0.4), BESS (2.0, 0.45, 0.95),
  // EV Wallbox (5.2, 0.55, 1.35), Wind Base (-5.5, 0.35, -2.7), Grid Cabinet (-4.5, 0.45, 2.45)
  const paths = useMemo(
    () => ({
      solarToHouse: [
        [1.48, 1.25, -1.5],
        [1.52, 0.55, -0.6],
        [0.95, 0.35, 0.25],
      ] as [number, number, number][],
      solarToBattery: [
        [1.56, 1.18, -1.35],
        [2.05, 0.45, -0.35],
        [2.0, 0.45, 0.52],
      ] as [number, number, number][],
      solarToGrid: [
        [1.42, 0.32, -1.2],
        [-0.8, 0.18, 1.85],
        [-4.25, 0.4, 2.38],
      ] as [number, number, number][],
      batteryToHouse: [
        [1.5, 0.42, 0.72],
        [1.1, 0.42, 0.22],
        [0.72, 0.44, -0.25],
      ] as [number, number, number][],
      gridToHouse: [
        [-4.25, 0.38, 2.35],
        [-1.8, 0.18, 1.75],
        [0.45, 0.35, 0.45],
      ] as [number, number, number][],
      houseToEv: [
        [1.35, 0.35, 0.15],
        [3.1, 0.18, 0.55],
        [5.18, 0.52, 1.26],
      ] as [number, number, number][],
      windToHouse: [
        [-5.45, 0.35, -2.65],
        [-3.9, 0.2, -2.0],
        [-1.8, 0.38, -1.2],
      ] as [number, number, number][],
    }),
    [],
  );

  return (
    <group>
      {/* Solar -> House (Emerald) */}
      <FlowConduit
        points={paths.solarToHouse}
        color="#10B981"
        active={solarKw > 0.05 && loadKw > 0.05}
        powerKw={Math.min(solarKw, loadKw)}
        reducedMotion={reducedMotion}
      />

      {/* Solar -> Battery Charging (Emerald) */}
      <FlowConduit
        points={paths.solarToBattery}
        color="#10B981"
        active={solarKw > 0.05 && batteryChargeKw > 0.05}
        powerKw={batteryChargeKw}
        reducedMotion={reducedMotion}
      />

      {/* Solar -> Grid Export (Emerald) */}
      <FlowConduit
        points={paths.solarToGrid}
        color="#10B981"
        active={gridExportKw > 0.05}
        powerKw={gridExportKw}
        reducedMotion={reducedMotion}
      />

      {/* Battery -> House Discharge (Cyan) */}
      <FlowConduit
        points={paths.batteryToHouse}
        color="#06D6F5"
        active={batteryDischargeKw > 0.05}
        powerKw={batteryDischargeKw}
        reducedMotion={reducedMotion}
      />

      {/* Grid -> House Import (Cyan/Electric Blue) */}
      <FlowConduit
        points={paths.gridToHouse}
        color="#06D6F5"
        active={gridImportKw > 0.05}
        powerKw={gridImportKw}
        reducedMotion={reducedMotion}
      />

      {/* House -> EV Charger (Cyan) */}
      <FlowConduit
        points={paths.houseToEv}
        color="#06D6F5"
        active={evLoadKw > 0.05}
        powerKw={evLoadKw}
        reducedMotion={reducedMotion}
      />

      {/* Wind -> House (Cyan) */}
      <FlowConduit
        points={paths.windToHouse}
        color="#06D6F5"
        active={windKw > 0.05}
        powerKw={windKw}
        reducedMotion={reducedMotion}
      />
    </group>
  );
};
