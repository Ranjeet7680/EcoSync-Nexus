import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { getTwinTextures } from "./twinTextures";

interface OrchidOfficesMeshProps {
  selected: boolean;
  nightMode: boolean;
  loadKw: number;
  isMicrogridCluster?: boolean;
  transparentWalls?: boolean;
  exploded?: boolean;
  thermalMode?: boolean;
  floorFilter?: "all" | "gf" | "ff" | "rf";
  reducedMotion?: boolean;
  onSelect: () => void;
}

/**
 * Commercial 3-storey glass & concrete campus for "Orchid Offices"
 * featuring floor-wise occupancy telemetry, glass atrium elevator cab, server room racks, and rooftop HVAC.
 */
export const OrchidOfficesMesh: React.FC<OrchidOfficesMeshProps> = ({
  selected,
  nightMode,
  loadKw,
  isMicrogridCluster = false,
  transparentWalls = false,
  exploded = false,
  thermalMode = false,
  floorFilter = "all",
  reducedMotion = false,
  onSelect,
}) => {
  const tex = useMemo(() => getTwinTextures(), []);
  const elevatorRef = useRef<THREE.Mesh>(null);
  const glowIntensity = nightMode ? 1.15 : 0.35;
  const accentColor = selected ? "#10B981" : "#000000";
  const thermalColor = loadKw > 45 ? "#FF5263" : loadKw > 25 ? "#FFB547" : "#10D99A";

  useFrame(({ clock }) => {
    if (!elevatorRef.current || reducedMotion) return;
    const t = clock.getElapsedTime() * 0.65;
    elevatorRef.current.position.y = 2.4 + Math.sin(t) * 1.45;
  });

  const explodeGap = exploded ? 0.65 : 0;

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Low Modern Campus Perimeter Retaining Curbs & Illuminated Bollards */}
      <group>
        <mesh position={[0, 0.22, -5.75]} castShadow receiveShadow>
          <boxGeometry args={[15.4, 0.44, 0.18]} />
          <meshStandardMaterial map={tex.concreteMap} color="#475569" roughness={0.8} />
        </mesh>
        {[-5.5, -2.5, 0.5, 3.5, 6.2].map((bx) => (
          <group key={bx} position={[bx, 0.25, 3.22]}>
            <mesh castShadow>
              <boxGeometry args={[0.14, 0.5, 0.14]} />
              <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.22, 0]}>
              <boxGeometry args={[0.16, 0.06, 0.16]} />
              <meshStandardMaterial color="#A7F3D0" emissive="#10B981" emissiveIntensity={nightMode ? 1.5 : 0.35} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Main Orchid Offices Commercial Tower (Roof top at y = 5.45) */}
      <group position={[-1.4, 0, -1.5]}>
        <RoundedBox args={[6.6, 0.24, 5.1]} radius={0.04} position={[0, 0.12, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#334155" roughness={0.78} />
        </RoundedBox>
        <mesh position={[0.4, 0.08, 2.75]} receiveShadow>
          <boxGeometry args={[2.2, 0.12, 0.5]} />
          <meshStandardMaterial color="#64748B" roughness={0.75} />
        </mesh>

        {/* Ground Floor Server Room Rack (Visible through transparent walls / floor 1 view) */}
        <group position={[-1.65, 0.72, -0.4]}>
          {[-0.45, 0, 0.45].map((rx) => (
            <group key={rx} position={[rx, 0, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.32, 0.95, 0.48]} />
                <meshStandardMaterial color="#0F172A" metalness={0.7} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.15, 0.25]}>
                <boxGeometry args={[0.2, 0.04, 0.02]} />
                <meshStandardMaterial color="#00D9FF" emissive="#00D9FF" emissiveIntensity={1.6} />
              </mesh>
              <mesh position={[0, -0.05, 0.25]}>
                <boxGeometry args={[0.2, 0.04, 0.02]} />
                <meshStandardMaterial color="#10D99A" emissive="#10D99A" emissiveIntensity={1.5} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Animated Glass Elevator Core */}
        <mesh position={[2.25, 2.72 + explodeGap, 0.85]}>
          <boxGeometry args={[0.92, 4.9, 0.92]} />
          <meshPhysicalMaterial color="#38BDF8" transparent opacity={0.22} roughness={0.08} />
        </mesh>
        <mesh ref={elevatorRef} position={[2.25, 2.4, 0.85]}>
          <boxGeometry args={[0.74, 0.65, 0.74]} />
          <meshStandardMaterial color="#E0F2FE" emissive="#00D9FF" emissiveIntensity={nightMode ? 1.15 : 0.45} />
        </mesh>

        {/* Core Concrete Structural Spine */}
        <mesh position={[-0.1, 2.72 + explodeGap * 0.6, -0.25]} castShadow receiveShadow>
          <boxGeometry args={[5.8, 5.05, 4.1]} />
          <meshStandardMaterial
            map={tex.concreteMap}
            color={thermalMode ? thermalColor : selected ? "#ECFDF5" : "#E2E8F0"}
            emissive={thermalMode ? thermalColor : accentColor}
            emissiveIntensity={thermalMode ? 0.3 : selected ? 0.12 : 0}
            roughness={0.68}
            transparent={transparentWalls}
            opacity={transparentWalls ? 0.24 : 1}
          />
        </mesh>

        {/* Three Stacked Floor Curtain-Wall Bands */}
        {[1.05, 2.65, 4.25].map((fy, idx) => {
          const isHighlighted =
            floorFilter === "all" ||
            (floorFilter === "gf" && idx === 0) ||
            (floorFilter === "ff" && idx === 1) ||
            (floorFilter === "rf" && idx === 2);
          const yPos = fy + idx * explodeGap;
          return (
            <group key={fy} position={[0, yPos - fy, 0]}>
              <mesh position={[0, fy - 0.72, 0]} castShadow receiveShadow>
                <boxGeometry args={[6.25, 0.16, 4.4]} />
                <meshStandardMaterial color="#1E293B" metalness={0.3} roughness={0.45} />
              </mesh>
              <mesh position={[-0.25, fy, 1.76]}>
                <boxGeometry args={[4.9, 1.05, 0.1]} />
                <meshStandardMaterial
                  color={thermalMode ? thermalColor : idx === 1 ? "#E0F2FE" : "#FEF3C7"}
                  emissive={thermalMode ? thermalColor : idx === 1 ? "#38BDF8" : "#F59E0B"}
                  emissiveIntensity={(isHighlighted ? 1 : 0.25) * glowIntensity * (idx === 1 ? 0.72 : 0.92)}
                  roughness={0.25}
                />
              </mesh>
              <mesh position={[-0.25, fy, 1.85]}>
                <boxGeometry args={[5.05, 1.12, 0.06]} />
                <meshPhysicalMaterial
                  color="#7DD3FC"
                  metalness={0.18}
                  roughness={0.06}
                  transparent
                  opacity={transparentWalls ? 0.35 : isHighlighted ? 0.74 : 0.22}
                  clearcoat={1}
                  reflectivity={0.95}
                />
              </mesh>
              {[-2.4, -1.5, -0.6, 0.3, 1.2, 2.0].map((mx) => (
                <mesh key={mx} position={[mx, fy, 1.88]}>
                  <boxGeometry args={[0.05, 1.15, 0.08]} />
                  <meshStandardMaterial color="#0F172A" metalness={0.7} roughness={0.3} />
                </mesh>
              ))}
              <mesh position={[-3.05, fy, -0.25]}>
                <boxGeometry args={[0.05, 1.05, 3.2]} />
                <meshPhysicalMaterial color="#93C5FD" roughness={0.08} transparent opacity={0.76} clearcoat={1} />
              </mesh>
              <mesh position={[-2.99, fy, -0.25]}>
                <boxGeometry args={[0.06, 0.95, 3.05]} />
                <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={glowIntensity * 0.65} />
              </mesh>
            </group>
          );
        })}

        {/* Double-Height Glazed Atrium Canopy & Cyan Architectural Trim */}
        <mesh position={[0.25, 1.86, 2.28]} castShadow>
          <boxGeometry args={[2.9, 0.14, 1.15]} />
          <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0.25, 1.86, 2.86]}>
          <boxGeometry args={[2.88, 0.05, 0.04]} />
          <meshStandardMaterial color="#06D6F5" emissive="#06D6F5" emissiveIntensity={nightMode ? 1.5 : 0.45} />
        </mesh>

        {/* Rooftop Slab & Chiller HVAC Unit */}
        <group position={[0, explodeGap * 2.2, 0]}>
          <mesh position={[-0.15, 5.35, -0.25]} castShadow receiveShadow>
            <boxGeometry args={[6.15, 0.2, 4.4]} />
            <meshStandardMaterial color="#1E293B" metalness={0.28} roughness={0.5} />
          </mesh>
          <mesh position={[-0.15, 5.54, -2.38]} castShadow>
            <boxGeometry args={[6.05, 0.22, 0.14]} />
            <meshStandardMaterial color="#475569" roughness={0.72} />
          </mesh>
          <mesh position={[-0.15, 5.58, 1.88]}>
            <boxGeometry args={[2.2, 0.26, 0.12]} />
            <meshStandardMaterial
              color="#10B981"
              emissive="#10B981"
              emissiveIntensity={nightMode ? 1.3 : 0.45}
              metalness={0.4}
              roughness={0.25}
            />
          </mesh>
          <group position={[2.0, 5.78, -1.2]}>
            <RoundedBox args={[0.95, 0.65, 1.2]} radius={0.04} castShadow>
              <meshStandardMaterial map={tex.brushedMetalMap} color="#CBD5E1" metalness={0.6} roughness={0.35} />
            </RoundedBox>
            <mesh position={[0, 0.34, -0.25]}>
              <cylinderGeometry args={[0.24, 0.24, 0.06, 16]} />
              <meshStandardMaterial color={loadKw > 1 ? "#0F172A" : "#475569"} />
            </mesh>
            <mesh position={[0, 0.34, 0.28]}>
              <cylinderGeometry args={[0.24, 0.24, 0.06, 16]} />
              <meshStandardMaterial color={loadKw > 1 ? "#0F172A" : "#475569"} />
            </mesh>
          </group>
        </group>

        {/* Annex Wing & Covered Fleet Carport */}
        <group position={[4.55, 0, -0.8]}>
          <mesh position={[0, isMicrogridCluster ? 1.55 : 1.15, -0.85]} castShadow receiveShadow>
            <boxGeometry args={[3.2, isMicrogridCluster ? 3.1 : 2.3, 2.5]} />
            <meshStandardMaterial
              map={tex.concreteMap}
              color={isMicrogridCluster ? "#E8E2D9" : "#334155"}
              roughness={0.68}
            />
          </mesh>
          <mesh position={[0, 1.25, 0.42]}>
            <boxGeometry args={[2.5, 1.2, 0.05]} />
            <meshStandardMaterial color="#A7F3D0" emissive="#10B981" emissiveIntensity={nightMode ? 0.65 : 0.2} />
          </mesh>
          <mesh position={[0, 2.26, 1.15]} castShadow receiveShadow>
            <boxGeometry args={[3.6, 0.16, 3.6]} />
            <meshStandardMaterial color="#0F172A" metalness={0.45} roughness={0.42} />
          </mesh>
          <mesh position={[0, 2.17, 1.4]}>
            <boxGeometry args={[2.4, 0.04, 0.12]} />
            <meshStandardMaterial color="#38BDF8" emissive="#06D6F5" emissiveIntensity={nightMode ? 1.25 : 0.35} />
          </mesh>
        </group>
      </group>
    </group>
  );
};
