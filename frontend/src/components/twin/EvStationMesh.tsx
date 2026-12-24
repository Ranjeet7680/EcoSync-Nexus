import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

interface EvStationMeshProps {
  selected: boolean;
  evLoadKw: number;
  reducedMotion: boolean;
  onSelect: () => void;
}

export const EvStationMesh: React.FC<EvStationMeshProps> = ({ selected, evLoadKw, reducedMotion, onSelect }) => {
  const cableMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const charging = evLoadKw > 0.05;

  // Curved 3D charging cable connecting Wallbox Pedestal to EV Side Port
  const cableGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.12, 0.96, -0.05),
      new THREE.Vector3(1.06, 0.45, 0.02),
      new THREE.Vector3(0.84, 0.12, 0.12),
      new THREE.Vector3(0.76, 0.56, 0.16),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.026, 8, false);
  }, []);

  useEffect(() => {
    return () => {
      cableGeo.dispose();
    };
  }, [cableGeo]);

  useFrame(({ clock }) => {
    if (!cableMatRef.current) return;
    if (reducedMotion || !charging) {
      cableMatRef.current.emissiveIntensity = charging ? 0.85 : 0.18;
      return;
    }
    cableMatRef.current.emissiveIntensity = 0.65 + 0.6 * Math.sin(clock.getElapsedTime() * 4.2);
  });

  const bodyColor = selected ? "#E0F2FE" : "#CBD5E1";
  const indicatorColor = charging ? "#10B981" : "#06D6F5";

  return (
    <group
      position={[4.05, 0.04, 1.45]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* EV Parking Stall Painted Bay Markings & Rubber Wheel Stop */}
      <group>
        {/* Left & Right painted bay borders */}
        {[-1.08, 1.08].map((bx) => (
          <mesh key={bx} position={[bx, 0.005, 0]} receiveShadow>
            <boxGeometry args={[0.06, 0.01, 3.15]} />
            <meshStandardMaterial color={charging ? "#10B981" : "#E2E8F0"} emissive={charging ? "#10B981" : "#000000"} emissiveIntensity={charging ? 0.35 : 0} />
          </mesh>
        ))}
        {/* Front & Rear cross lines */}
        <mesh position={[0, 0.005, -1.55]} receiveShadow>
          <boxGeometry args={[2.22, 0.01, 0.06]} />
          <meshStandardMaterial color={charging ? "#10B981" : "#E2E8F0"} />
        </mesh>
        {/* Rubber Wheel Stop */}
        <mesh position={[0, 0.045, -1.28]} castShadow>
          <boxGeometry args={[1.45, 0.09, 0.12]} />
          <meshStandardMaterial color="#1E293B" roughness={0.85} />
        </mesh>
      </group>

      {/* Detailed 3D Electric Fastback SUV (Wheels flush on y=0.04 -> wheel center y=0.25) */}
      <group position={[0, 0, 0.05]}>
        {/* Lower Dark Aerodynamic Chassis / Diffuser Skirt */}
        <RoundedBox args={[1.44, 0.24, 2.75]} radius={0.06} position={[0, 0.28, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#0F172A" metalness={0.45} roughness={0.45} />
        </RoundedBox>

        {/* Sculpted Metallic Main Body */}
        <RoundedBox args={[1.46, 0.36, 2.68]} radius={0.08} position={[0, 0.48, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color={bodyColor}
            metalness={0.65}
            roughness={0.18}
            clearcoat={1}
            clearcoatRoughness={0.08}
            emissive={selected ? "#06D6F5" : "#000000"}
            emissiveIntensity={selected ? 0.12 : 0}
          />
        </RoundedBox>

        {/* Sloped Fastback Cabin Greenhouse + Panoramic Dark Glass */}
        <RoundedBox args={[1.22, 0.34, 1.48]} radius={0.1} position={[0, 0.76, -0.1]} castShadow>
          <meshPhysicalMaterial
            color="#0B1324"
            metalness={0.2}
            roughness={0.06}
            clearcoat={1}
            reflectivity={0.95}
          />
        </RoundedBox>

        {/* Body-colored Roof Pillars Framing */}
        <mesh position={[0, 0.92, -0.12]} castShadow>
          <boxGeometry args={[1.1, 0.04, 1.05]} />
          <meshPhysicalMaterial color={bodyColor} metalness={0.6} roughness={0.2} clearcoat={1} />
        </mesh>

        {/* Side Wing Mirrors */}
        {[-0.78, 0.78].map((mx) => (
          <mesh key={mx} position={[mx, 0.68, 0.36]} castShadow>
            <boxGeometry args={[0.14, 0.07, 0.1]} />
            <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.3} />
          </mesh>
        ))}

        {/* Front LED Light-Bar Headlights (Facing +z toward road) */}
        <mesh position={[0, 0.48, 1.35]}>
          <boxGeometry args={[1.24, 0.05, 0.03]} />
          <meshStandardMaterial color="#F8FAFC" emissive="#BAE6FD" emissiveIntensity={1.4} />
        </mesh>
        {/* Rear Crimson LED Taillight Strip */}
        <mesh position={[0, 0.54, -1.35]}>
          <boxGeometry args={[1.26, 0.05, 0.03]} />
          <meshStandardMaterial color="#F87171" emissive="#EF4444" emissiveIntensity={1.1} />
        </mesh>

        {/* Side Charge Port Glow Ring */}
        <mesh position={[0.74, 0.52, 0.11]}>
          <boxGeometry args={[0.02, 0.1, 0.1]} />
          <meshStandardMaterial color={indicatorColor} emissive={indicatorColor} emissiveIntensity={1.3} />
        </mesh>

        {/* 4 Detailed Wheels + Tyres + 5-Spoke Metallic Alloy Rims */}
        {[
          [-0.72, 0.25, 0.84],
          [0.72, 0.25, 0.84],
          [-0.72, 0.25, -0.84],
          [0.72, 0.25, -0.84],
        ].map(([wx, wy, wz], idx) => (
          <group key={idx} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
            {/* Rubber Tyre */}
            <mesh castShadow>
              <cylinderGeometry args={[0.25, 0.25, 0.18, 22]} />
              <meshStandardMaterial color="#111827" roughness={0.85} />
            </mesh>
            {/* Metallic Alloy Rim Dish */}
            <mesh>
              <cylinderGeometry args={[0.16, 0.16, 0.19, 14]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
            </mesh>
            {/* Center Hub Cap */}
            <mesh>
              <cylinderGeometry args={[0.05, 0.05, 0.2, 10]} />
              <meshStandardMaterial color={indicatorColor} emissive={indicatorColor} emissiveIntensity={0.45} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Level-2 Smart EV Charger Pedestal & Guard Bollard */}
      <group position={[1.18, 0, -0.1]}>
        {/* Pedestal Concrete Plinth */}
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.08, 0.42]} />
          <meshStandardMaterial color="#475569" roughness={0.85} />
        </mesh>
        {/* Charger Column */}
        <RoundedBox args={[0.24, 1.18, 0.22]} radius={0.03} position={[0, 0.66, 0]} castShadow>
          <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.32} />
        </RoundedBox>
        {/* Top Glowing Status Crown */}
        <mesh position={[0, 1.24, 0]}>
          <boxGeometry args={[0.25, 0.06, 0.23]} />
          <meshStandardMaterial color={indicatorColor} emissive={indicatorColor} emissiveIntensity={charging ? 1.5 : 0.75} />
        </mesh>
        {/* OCPP Touchscreen Panel */}
        <mesh position={[-0.125, 0.88, 0]}>
          <boxGeometry args={[0.02, 0.26, 0.15]} />
          <meshStandardMaterial color={indicatorColor} emissive={indicatorColor} emissiveIntensity={0.9} />
        </mesh>
      </group>

      {/* Physical Curved Charging Cable from Charger to EV Port */}
      <mesh geometry={cableGeo} castShadow>
        <meshStandardMaterial
          ref={cableMatRef}
          color="#0F172A"
          emissive={indicatorColor}
          emissiveIntensity={charging ? 0.9 : 0.15}
          roughness={0.4}
        />
      </mesh>
    </group>
  );
};
