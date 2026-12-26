import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { getTwinTextures } from "./twinTextures";

interface CommunityMicrogridMeshProps {
  selected: boolean;
  nightMode: boolean;
  loadKw: number;
  transparentWalls?: boolean;
  exploded?: boolean;
  thermalMode?: boolean;
  reducedMotion?: boolean;
  onSelect: () => void;
}

/**
 * Distinct Suryanagar Community Microgrid ecosystem:
 * - Central Community Energy Control Pavilion
 * - Residential Smart Villas (West)
 * - Commercial Tower Wing (East)
 * - Ground Community Solar Farm & Lattice Substation Tower
 * - Animated EV transit shuttles along the campus boulevard
 */
export const CommunityMicrogridMesh: React.FC<CommunityMicrogridMeshProps> = ({
  selected,
  nightMode,
  loadKw,
  transparentWalls = false,
  exploded = false,
  thermalMode = false,
  reducedMotion = false,
  onSelect,
}) => {
  const tex = useMemo(() => getTwinTextures(), []);
  const car1Ref = useRef<THREE.Group>(null);
  const car2Ref = useRef<THREE.Group>(null);
  const glow = nightMode ? 1.2 : 0.38;
  const thermalColor = loadKw > 95 ? "#FF5263" : loadKw > 65 ? "#FFB547" : "#10D99A";
  const lift = exploded ? 0.85 : 0;

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    if (car1Ref.current) {
      car1Ref.current.position.x = ((t * 2.1 + 8) % 16) - 8;
    }
    if (car2Ref.current) {
      car2Ref.current.position.x = 8 - ((t * 1.65) % 16);
    }
  });

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* 1. Central Community Energy Control Hub */}
      <group position={[-1.4, 0, -1.5]}>
        <RoundedBox args={[5.4, 0.24, 4.2]} radius={0.04} position={[0, 0.12, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#1E293B" roughness={0.75} />
        </RoundedBox>
        <mesh position={[0, 1.35 + lift * 0.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.8, 2.2, 3.6]} />
          <meshStandardMaterial
            map={tex.concreteMap}
            color={thermalMode ? thermalColor : selected ? "#ECFEFF" : "#E2E8F0"}
            emissive={selected ? "#00D9FF" : thermalMode ? thermalColor : "#000000"}
            emissiveIntensity={selected || thermalMode ? 0.2 : 0}
            roughness={0.62}
            transparent={transparentWalls}
            opacity={transparentWalls ? 0.3 : 1}
          />
        </mesh>
        {/* Control Room LED Command Wall */}
        <mesh position={[0, 1.35, 1.65]}>
          <boxGeometry args={[3.4, 1.25, 0.08]} />
          <meshStandardMaterial color="#050B14" emissive="#10D99A" emissiveIntensity={glow * 0.85} />
        </mesh>
        {/* Second Level Control Tower */}
        <mesh position={[-0.6, 3.1 + lift, -0.35]} castShadow receiveShadow>
          <boxGeometry args={[3.3, 1.35, 2.6]} />
          <meshStandardMaterial color="#334155" roughness={0.55} />
        </mesh>
        <mesh position={[-0.6, 3.12 + lift, 0.96]}>
          <boxGeometry args={[2.8, 0.85, 0.06]} />
          <meshStandardMaterial color="#7DD3FC" emissive="#00D9FF" emissiveIntensity={glow * 0.9} />
        </mesh>
        {/* Control Center Roof Slab (Solar array mounts at roofOffsetY = 0) */}
        <mesh position={[-0.25, 4.02 + lift, -0.25]} castShadow receiveShadow>
          <boxGeometry args={[5.8, 0.2, 4.2]} />
          <meshStandardMaterial color="#0F172A" metalness={0.35} roughness={0.45} />
        </mesh>
      </group>

      {/* 2. West Residential Smart Villas (Cluster A & B) */}
      {[
        [-5.2, 0.9, -0.6],
        [-5.2, 0.9, 1.45],
      ].map(([vx, vy, vz], idx) => (
        <group key={idx} position={[vx, 0, vz]}>
          <RoundedBox args={[2.1, 1.5, 1.6]} radius={0.05} position={[0, vy - 0.15, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              map={tex.concreteMap}
              color={thermalMode ? thermalColor : "#F1ECE4"}
              roughness={0.78}
              transparent={transparentWalls}
              opacity={transparentWalls ? 0.32 : 1}
            />
          </RoundedBox>
          <mesh position={[0, 1.56, 0]} castShadow>
            <boxGeometry args={[2.25, 0.12, 1.72]} />
            <meshStandardMaterial color="#1E293B" />
          </mesh>
          <mesh position={[0, 0.88, 0.81]}>
            <boxGeometry args={[1.2, 0.58, 0.05]} />
            <meshStandardMaterial color="#FEF3C7" emissive="#F59E0B" emissiveIntensity={glow * 0.85} />
          </mesh>
          {/* Micro rooftop PV on each residential villa */}
          <mesh position={[0, 1.72, 0]} rotation={[-0.25, 0, 0]}>
            <boxGeometry args={[1.65, 0.06, 1.1]} />
            <meshStandardMaterial color="#1D4ED8" metalness={0.6} roughness={0.25} />
          </mesh>
        </group>
      ))}

      {/* 3. East Annex Office + Fleet Carport */}
      <group position={[3.2, 0, -2.0]}>
        <RoundedBox args={[3.1, 2.5, 2.4]} radius={0.04} position={[0, 1.25, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#1E293B" roughness={0.55} />
        </RoundedBox>
        <mesh position={[0, 1.45, 1.21]}>
          <boxGeometry args={[2.5, 1.35, 0.06]} />
          <meshStandardMaterial color="#38BDF8" emissive="#00D9FF" emissiveIntensity={glow * 0.72} />
        </mesh>
        {/* Ground Community Solar Farm (North-East Lot) */}
        <group position={[0.4, 0.1, 2.1]}>
          {[-0.9, 0.3].map((rowZ) => (
            <mesh key={rowZ} position={[0, 0.28, rowZ]} rotation={[-0.4, 0, 0]} castShadow>
              <boxGeometry args={[2.6, 0.05, 0.85]} />
              <meshStandardMaterial color="#1E3A8A" metalness={0.7} roughness={0.22} />
            </mesh>
          ))}
        </group>
      </group>

      {/* 4. Animated Electric Community Shuttles on Boulevard */}
      <group ref={car1Ref} position={[-3, 0.18, 4.85]}>
        <RoundedBox args={[0.92, 0.34, 0.44]} radius={0.08} castShadow>
          <meshStandardMaterial color="#10D99A" metalness={0.55} roughness={0.3} />
        </RoundedBox>
        <mesh position={[0.46, 0.02, 0]}>
          <boxGeometry args={[0.04, 0.1, 0.36]} />
          <meshStandardMaterial color="#FEF3C7" emissive="#FDE68A" emissiveIntensity={1.5} />
        </mesh>
      </group>
      <group ref={car2Ref} position={[4, 0.18, 5.65]}>
        <RoundedBox args={[0.92, 0.34, 0.44]} radius={0.08} castShadow>
          <meshStandardMaterial color="#00D9FF" metalness={0.55} roughness={0.3} />
        </RoundedBox>
        <mesh position={[-0.46, 0.02, 0]}>
          <boxGeometry args={[0.04, 0.1, 0.36]} />
          <meshStandardMaterial color="#FEF3C7" emissive="#FDE68A" emissiveIntensity={1.5} />
        </mesh>
      </group>
    </group>
  );
};
