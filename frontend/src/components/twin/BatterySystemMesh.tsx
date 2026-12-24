import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { getTwinTextures } from "./twinTextures";

interface BatterySystemMeshProps {
  selected: boolean;
  socPct: number;
  chargeKw: number;
  dischargeKw: number;
  reducedMotion: boolean;
  onSelect: () => void;
}

export const BatterySystemMesh: React.FC<BatterySystemMeshProps> = ({
  selected,
  socPct,
  chargeKw,
  dischargeKw,
  reducedMotion,
  onSelect,
}) => {
  const tex = useMemo(() => getTwinTextures(), []);
  const pulseMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const isCharging = chargeKw > 0.05;
  const isDischarging = dischargeKw > 0.05;
  const statusColor = isCharging ? "#10B981" : isDischarging ? "#06D6F5" : "#3B82F6";
  const litSegments = Math.max(1, Math.min(5, Math.round((socPct / 100) * 5)));

  useFrame(({ clock }) => {
    if (!pulseMatRef.current) return;
    if (reducedMotion || (!isCharging && !isDischarging)) {
      pulseMatRef.current.emissiveIntensity = selected ? 1.2 : 0.7;
      return;
    }
    const wave = 0.65 + 0.55 * Math.sin(clock.getElapsedTime() * 3.6);
    pulseMatRef.current.emissiveIntensity = wave;
  });

  return (
    <group
      position={[2.0, 0, 0.95]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Concrete Equipment Pad */}
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.15, 0.1, 1.08]} />
        <meshStandardMaterial color="#475569" roughness={0.85} />
      </mesh>

      {/* 3 Industrial LiFePO4 Battery Storage Cabinets */}
      {[-0.64, 0, 0.64].map((cx, cabIdx) => (
        <group key={cx} position={[cx, 0.64, 0]}>
          {/* Steel NEMA Cabinet Enclosure */}
          <RoundedBox args={[0.56, 1.08, 0.74]} radius={0.03} castShadow receiveShadow>
            <meshStandardMaterial
              map={tex.brushedMetalMap}
              color={selected ? "#334155" : "#1E293B"}
              emissive={selected ? "#10B981" : "#000000"}
              emissiveIntensity={selected ? 0.22 : 0}
              metalness={0.72}
              roughness={0.32}
            />
          </RoundedBox>

          {/* Top Cooling Hood & Ventilation Louver Grilles */}
          <mesh position={[0, 0.56, 0]} castShadow>
            <boxGeometry args={[0.58, 0.05, 0.76]} />
            <meshStandardMaterial color="#0F172A" metalness={0.8} roughness={0.28} />
          </mesh>
          {[0.32, 0.37, 0.42].map((ly) => (
            <mesh key={ly} position={[0, ly, 0.375]}>
              <boxGeometry args={[0.42, 0.022, 0.02]} />
              <meshStandardMaterial color="#090D16" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}

          {/* Recessed Front Door Module Stack Slots */}
          {[-0.28, -0.08, 0.12].map((my) => (
            <mesh key={my} position={[0, my, 0.372]}>
              <boxGeometry args={[0.42, 0.14, 0.02]} />
              <meshStandardMaterial color="#0F172A" metalness={0.55} roughness={0.35} />
            </mesh>
          ))}

          {/* Dynamic 5-Segment SoC Bar LED Indicator on Right Cabinet / Center */}
          <group position={[0.2, -0.02, 0.382]}>
            {[0, 1, 2, 3, 4].map((seg) => {
              const lit = seg < litSegments;
              return (
                <mesh key={seg} position={[0, -0.22 + seg * 0.11, 0]}>
                  <boxGeometry args={[0.045, 0.075, 0.015]} />
                  <meshStandardMaterial
                    color={lit ? statusColor : "#334155"}
                    emissive={lit ? statusColor : "#000000"}
                    emissiveIntensity={lit ? 1.15 : 0}
                  />
                </mesh>
              );
            })}
          </group>

          {/* Animated Vertical Charging / Discharging Pulse Bar */}
          {cabIdx === 1 && (
            <mesh position={[-0.2, 0.0, 0.382]}>
              <boxGeometry args={[0.035, 0.65, 0.015]} />
              <meshStandardMaterial ref={pulseMatRef} color={statusColor} emissive={statusColor} emissiveIntensity={0.9} />
            </mesh>
          )}
        </group>
      ))}

      {/* Copper / Armored Power Conduit Connecting Cabinets into House Utility Wall */}
      <mesh position={[-0.25, 0.25, -0.78]} castShadow>
        <boxGeometry args={[0.14, 0.12, 0.68]} />
        <meshStandardMaterial color="#64748B" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
};
