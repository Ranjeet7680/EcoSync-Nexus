import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { getTwinTextures } from "./twinTextures";

interface SmartHouseMeshProps {
  selected: boolean;
  nightMode: boolean;
  loadKw: number;
  transparentWalls?: boolean;
  exploded?: boolean;
  thermalMode?: boolean;
  floorFilter?: "all" | "gf" | "ff";
  reducedMotion?: boolean;
  onSelect: () => void;
}

const CeilingFan: React.FC<{ position: [number, number, number]; active: boolean; reducedMotion: boolean }> = ({
  position,
  active,
  reducedMotion,
}) => {
  const rotorRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!rotorRef.current || !active || reducedMotion) return;
    rotorRef.current.rotation.y += delta * 5.2;
  });

  return (
    <group position={position}>
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.28, 8]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.6} />
      </mesh>
      <group ref={rotorRef}>
        <mesh>
          <cylinderGeometry args={[0.1, 0.1, 0.06, 12]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.5} />
        </mesh>
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, i) => (
          <mesh key={i} rotation={[0, ang, 0]} position={[Math.sin(ang) * 0.24, 0, Math.cos(ang) * 0.24]}>
            <boxGeometry args={[0.09, 0.015, 0.42]} />
            <meshStandardMaterial color="#64748B" roughness={0.5} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

export const SmartHouseMesh: React.FC<SmartHouseMeshProps> = ({
  selected,
  nightMode,
  loadKw,
  transparentWalls = false,
  exploded = false,
  thermalMode = false,
  floorFilter = "all",
  reducedMotion = false,
  onSelect,
}) => {
  const tex = useMemo(() => getTwinTextures(), []);
  const acFanRef = useRef<THREE.Group>(null);
  const glowIntensity = nightMode ? 1.15 : 0.4;

  useFrame((_, delta) => {
    if (acFanRef.current && !reducedMotion && loadKw > 0.2) {
      acFanRef.current.rotation.x += delta * 10.5;
    }
  });
  const accentColor = selected ? "#2563EB" : "#000000";

  const thermalHue = loadKw > 5 ? "#FF5263" : loadKw > 3 ? "#FFB547" : "#10D99A";
  const wallTint = thermalMode ? thermalHue : selected ? "#EFF6FF" : "#E8E2D9";
  const upperWallTint = thermalMode ? thermalHue : selected ? "#EFF6FF" : "#F1ECE4";
  const wallOpacity = transparentWalls ? 0.26 : 1;
  const explodeY = exploded ? 1.15 : 0;
  const gfOpacity = floorFilter === "ff" ? 0.22 : wallOpacity;
  const showFirstFloor = floorFilter !== "gf";

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Boundary Perimeter Compound Walls + Entry Columns */}
      <group>
        <mesh position={[0, 0.36, -5.75]} castShadow receiveShadow>
          <boxGeometry args={[15.4, 0.72, 0.16]} />
          <meshStandardMaterial map={tex.concreteMap} color="#CBD5E1" roughness={0.85} />
        </mesh>
        <mesh position={[-7.65, 0.36, -1.25]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 0.72, 9.1]} />
          <meshStandardMaterial map={tex.concreteMap} color="#CBD5E1" roughness={0.85} />
        </mesh>
        <mesh position={[7.65, 0.36, -1.25]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 0.72, 9.1]} />
          <meshStandardMaterial map={tex.concreteMap} color="#CBD5E1" roughness={0.85} />
        </mesh>
        <mesh position={[-4.5, 0.3, 3.22]} castShadow receiveShadow>
          <boxGeometry args={[6.2, 0.6, 0.16]} />
          <meshStandardMaterial map={tex.concreteMap} color="#CBD5E1" roughness={0.85} />
        </mesh>
        <mesh position={[0.85, 0.3, 3.22]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.6, 0.16]} />
          <meshStandardMaterial map={tex.concreteMap} color="#CBD5E1" roughness={0.85} />
        </mesh>
        {[-1.38, -0.42, 2.15, 5.75].map((gx) => (
          <group key={gx} position={[gx, 0.42, 3.22]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.28, 0.84, 0.28]} />
              <meshStandardMaterial color="#334155" roughness={0.65} />
            </mesh>
            <mesh position={[0, 0.46, 0]}>
              <boxGeometry args={[0.2, 0.08, 0.2]} />
              <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={nightMode ? 1.4 : 0.35} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Main House Architectural Foundation Plinth & Front Entry Steps */}
      <group position={[-1.4, 0, -1.5]}>
        <RoundedBox args={[6.4, 0.22, 5.0]} radius={0.04} position={[0, 0.11, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={tex.stoneCladdingMap} bumpMap={tex.stoneCladdingBump} bumpScale={0.015} color="#475569" roughness={0.82} />
        </RoundedBox>
        <mesh position={[0.6, 0.09, 2.72]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 0.12, 0.46]} />
          <meshStandardMaterial color="#64748B" roughness={0.78} />
        </mesh>
        <mesh position={[0.6, 0.04, 3.05]} receiveShadow>
          <boxGeometry args={[1.8, 0.08, 0.35]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.8} />
        </mesh>

        {/* Ground Floor Interior Furniture & Appliances (Living Room + Kitchen + Smart Meter + Pump) */}
        <group>
          {/* Living Room Sofa & Table */}
          <mesh position={[-1.55, 0.42, 0.55]} castShadow>
            <boxGeometry args={[1.45, 0.38, 0.65]} />
            <meshStandardMaterial color="#334155" roughness={0.8} />
          </mesh>
          <mesh position={[-1.55, 0.34, -0.2]} castShadow>
            <boxGeometry args={[0.85, 0.2, 0.45]} />
            <meshStandardMaterial map={tex.teakWoodMap} color="#92400E" roughness={0.55} />
          </mesh>
          {/* Living Room Smart AC Indoor Split Unit */}
          <mesh position={[-1.45, 1.72, -1.85]}>
            <boxGeometry args={[0.92, 0.2, 0.18]} />
            <meshStandardMaterial color="#F8FAFC" emissive="#00D9FF" emissiveIntensity={loadKw > 1 ? 0.45 : 0.05} />
          </mesh>
          {/* Kitchen Island + Smart Refrigerator + Induction Hub */}
          <mesh position={[0.85, 0.56, -0.9]} castShadow>
            <boxGeometry args={[1.5, 0.72, 0.65]} />
            <meshStandardMaterial color="#1E293B" roughness={0.45} />
          </mesh>
          <mesh position={[1.85, 0.92, -1.45]} castShadow>
            <boxGeometry args={[0.62, 1.44, 0.62]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.55} roughness={0.28} />
          </mesh>
          {/* Ground Floor Ceiling Fan */}
          <CeilingFan position={[-1.35, 1.88, 0.2]} active={loadKw > 0.3} reducedMotion={reducedMotion} />
          {/* Exterior Smart Electricity Meter & Domestic Water Pump */}
          <group position={[-2.95, 1.18, 1.65]}>
            <mesh>
              <boxGeometry args={[0.14, 0.38, 0.26]} />
              <meshStandardMaterial color="#0F172A" />
            </mesh>
            <mesh position={[-0.075, 0.05, 0]}>
              <boxGeometry args={[0.02, 0.14, 0.18]} />
              <meshStandardMaterial color="#10D99A" emissive="#10D99A" emissiveIntensity={1.2} />
            </mesh>
          </group>
          <group position={[-3.25, 0.42, -1.35]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.18, 0.18, 0.48, 14]} />
              <meshStandardMaterial color="#0EA5E9" metalness={0.5} roughness={0.35} />
            </mesh>
          </group>
        </group>

        {/* Ground Floor Structural Envelope */}
        <mesh position={[-0.1, 1.15, -0.15]} castShadow receiveShadow>
          <boxGeometry args={[5.6, 1.88, 4.1]} />
          <meshStandardMaterial
            map={tex.concreteMap}
            bumpMap={tex.concreteBump}
            bumpScale={0.014}
            color={wallTint}
            emissive={thermalMode ? thermalHue : accentColor}
            emissiveIntensity={thermalMode ? 0.35 : selected ? 0.14 : 0}
            roughness={0.75}
            transparent={transparentWalls || floorFilter === "ff"}
            opacity={gfOpacity}
          />
        </mesh>

        {/* Architectural Charcoal Stone-Clad Vertical Accent Pier (Right Corner) */}
        <mesh position={[2.45, 2.15 + explodeY * 0.45, -0.15]} castShadow receiveShadow>
          <boxGeometry args={[0.7, 3.88, 4.2]} />
          <meshStandardMaterial
            map={tex.stoneCladdingMap}
            bumpMap={tex.stoneCladdingBump}
            bumpScale={0.02}
            color="#2B3749"
            roughness={0.68}
            metalness={0.18}
            transparent={transparentWalls}
            opacity={wallOpacity}
          />
        </mesh>

        {/* Ground Floor Window Glazing & Warm Interior Glow */}
        <mesh position={[-1.1, 1.1, 1.82]}>
          <boxGeometry args={[2.5, 1.45, 0.12]} />
          <meshStandardMaterial color="#FEF3C7" emissive="#F59E0B" emissiveIntensity={glowIntensity} roughness={0.3} />
        </mesh>
        <mesh position={[-1.1, 1.1, 1.92]}>
          <boxGeometry args={[2.65, 1.52, 0.05]} />
          <meshPhysicalMaterial
            color="#BAE6FD"
            metalness={0.1}
            roughness={0.08}
            transmission={0.35}
            transparent
            opacity={transparentWalls ? 0.35 : 0.78}
            ior={1.5}
            clearcoat={1}
          />
        </mesh>
        {[-2.35, -1.5, -0.65, 0.2].map((mx) => (
          <mesh key={mx} position={[mx, 1.1, 1.94]}>
            <boxGeometry args={[0.06, 1.54, 0.08]} />
            <meshStandardMaterial color="#0F172A" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}

        {/* Carved Indian Teak Wood Double Entrance Door & Brass Handles */}
        <group position={[0.75, 1.0, 1.92]}>
          <mesh castShadow>
            <boxGeometry args={[1.1, 1.66, 0.08]} />
            <meshStandardMaterial map={tex.teakWoodMap} bumpMap={tex.teakWoodBump} bumpScale={0.015} color="#8B5A2B" roughness={0.52} />
          </mesh>
          <mesh position={[-0.08, 0, 0.06]}>
            <boxGeometry args={[0.03, 0.34, 0.04]} />
            <meshStandardMaterial color="#FBBF24" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0.08, 0, 0.06]}>
            <boxGeometry args={[0.03, 0.34, 0.04]} />
            <meshStandardMaterial color="#FBBF24" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0.68, 0, 0.01]}>
            <boxGeometry args={[0.2, 1.66, 0.04]} />
            <meshStandardMaterial color="#FDE68A" emissive="#FBBF24" emissiveIntensity={nightMode ? 0.9 : 0.3} />
          </mesh>
          <mesh position={[0, 0.95, 0.42]} castShadow>
            <boxGeometry args={[1.8, 0.12, 0.95]} />
            <meshStandardMaterial color="#1E293B" roughness={0.5} metalness={0.3} />
          </mesh>
        </group>

        <mesh position={[-2.92, 1.15, -0.1]}>
          <boxGeometry args={[0.06, 1.35, 2.2]} />
          <meshPhysicalMaterial color="#93C5FD" roughness={0.08} transparent opacity={0.78} clearcoat={1} />
        </mesh>
        <mesh position={[-2.85, 1.15, -0.1]}>
          <boxGeometry args={[0.08, 1.25, 2.05]} />
          <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={glowIntensity * 0.75} />
        </mesh>

        {/* First Floor Volume (supports floor filter + exploded vertical lift) */}
        {showFirstFloor && (
          <group position={[0, explodeY, 0]}>
            <mesh position={[-0.25, 2.15, 0.25]} castShadow receiveShadow>
              <boxGeometry args={[6.1, 0.18, 5.1]} />
              <meshStandardMaterial color="#334155" roughness={0.65} />
            </mesh>

            {/* Bedroom Interior Furniture (Master Bed + Ceiling Fan) */}
            <group>
              <mesh position={[-0.95, 2.48, -0.8]} castShadow>
                <boxGeometry args={[1.55, 0.34, 1.65]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.75} />
              </mesh>
              <mesh position={[-0.95, 2.68, -1.52]} castShadow>
                <boxGeometry args={[1.55, 0.48, 0.14]} />
                <meshStandardMaterial map={tex.teakWoodMap} color="#78350F" roughness={0.6} />
              </mesh>
              <CeilingFan position={[-0.65, 3.72, -0.35]} active={loadKw > 0.25} reducedMotion={reducedMotion} />
            </group>

            <mesh position={[-0.55, 3.1, -0.45]} castShadow receiveShadow>
              <boxGeometry args={[4.9, 1.75, 3.45]} />
              <meshStandardMaterial
                map={tex.concreteMap}
                bumpMap={tex.concreteBump}
                bumpScale={0.014}
                color={upperWallTint}
                emissive={thermalMode ? thermalHue : accentColor}
                emissiveIntensity={thermalMode ? 0.35 : selected ? 0.14 : 0}
                roughness={0.72}
                transparent={transparentWalls}
                opacity={wallOpacity}
              />
            </mesh>

            <mesh position={[-0.75, 3.08, 1.24]}>
              <boxGeometry args={[3.4, 1.32, 0.08]} />
              <meshStandardMaterial color="#FEF3C7" emissive="#FBBF24" emissiveIntensity={glowIntensity * 0.95} />
            </mesh>
            <mesh position={[-0.75, 3.08, 1.31]}>
              <boxGeometry args={[3.55, 1.4, 0.05]} />
              <meshPhysicalMaterial
                color="#BAE6FD"
                roughness={0.07}
                transparent
                opacity={transparentWalls ? 0.32 : 0.76}
                clearcoat={1}
              />
            </mesh>

            <group position={[-0.4, 2.55, 2.72]}>
              <mesh>
                <boxGeometry args={[5.5, 0.56, 0.04]} />
                <meshPhysicalMaterial color="#93C5FD" roughness={0.05} transparent opacity={0.42} clearcoat={1} />
              </mesh>
              <mesh position={[0, 0.3, 0]}>
                <boxGeometry args={[5.6, 0.05, 0.08]} />
                <meshStandardMaterial map={tex.brushedMetalMap} color="#E2E8F0" metalness={0.85} roughness={0.22} />
              </mesh>
              {[-2.6, -1.3, 0, 1.3, 2.6].map((px) => (
                <mesh key={px} position={[px, 0, 0]}>
                  <boxGeometry args={[0.05, 0.62, 0.06]} />
                  <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.25} />
                </mesh>
              ))}
            </group>

            <group position={[1.45, 3.92, 1.65]}>
              {[-0.6, -0.3, 0, 0.3, 0.6].map((zOff) => (
                <mesh key={zOff} position={[0, 0, zOff]} castShadow>
                  <boxGeometry args={[1.9, 0.07, 0.1]} />
                  <meshStandardMaterial map={tex.teakWoodMap} color="#78350F" roughness={0.55} />
                </mesh>
              ))}
            </group>

            <mesh position={[-0.25, 4.05, -0.25]} castShadow receiveShadow>
              <boxGeometry args={[6.1, 0.2, 4.35]} />
              <meshStandardMaterial map={tex.roofMetalMap} bumpMap={tex.roofMetalBump} bumpScale={0.016} color="#2B394D" roughness={0.5} metalness={0.35} />
            </mesh>
            <mesh position={[-0.25, 4.24, -2.35]} castShadow>
              <boxGeometry args={[6.0, 0.22, 0.14]} />
              <meshStandardMaterial color="#475569" roughness={0.75} />
            </mesh>
            <mesh position={[-3.22, 4.24, -0.25]} castShadow>
              <boxGeometry args={[0.14, 0.22, 4.2]} />
              <meshStandardMaterial color="#475569" roughness={0.75} />
            </mesh>
            <mesh position={[2.72, 4.24, -0.25]} castShadow>
              <boxGeometry args={[0.14, 0.22, 4.2]} />
              <meshStandardMaterial color="#475569" roughness={0.75} />
            </mesh>
          </group>
        )}

        {/* HVAC Outdoor Inverter Condenser Unit with Spinning Fan */}
        <group position={[-3.05, 0.65, 1.15]}>
          <RoundedBox args={[0.38, 0.62, 0.78]} radius={0.03} castShadow>
            <meshStandardMaterial map={tex.brushedMetalMap} color="#CBD5E1" metalness={0.4} roughness={0.45} />
          </RoundedBox>
          <mesh position={[-0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.2, 0.2, 0.03, 18]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          <group ref={acFanRef} position={[-0.22, 0, 0]}>
            <mesh>
              <boxGeometry args={[0.014, 0.34, 0.055]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.75} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.014, 0.055, 0.34]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.75} />
            </mesh>
          </group>
        </group>

        {/* Attached Modern Carport / Garage Pavilion with Standing-Seam Metal Roof */}
        <group position={[4.5, 0, -0.1]}>
          <mesh position={[0, 1.08, -1.65]} castShadow receiveShadow>
            <boxGeometry args={[3.4, 2.16, 1.0]} />
            <meshStandardMaterial map={tex.stoneCladdingMap} bumpMap={tex.stoneCladdingBump} bumpScale={0.016} color="#334155" roughness={0.74} />
          </mesh>
          <mesh position={[0, 2.24, 0.2]} castShadow receiveShadow>
            <boxGeometry args={[3.6, 0.16, 4.2]} />
            <meshStandardMaterial map={tex.roofMetalMap} bumpMap={tex.roofMetalBump} bumpScale={0.018} color="#2D3A4F" metalness={0.45} roughness={0.45} />
          </mesh>
          <mesh position={[0, 2.15, 0.4]}>
            <boxGeometry args={[2.2, 0.03, 0.12]} />
            <meshStandardMaterial color="#E0F2FE" emissive="#38BDF8" emissiveIntensity={nightMode ? 1.1 : 0.25} />
          </mesh>
          {[-1.62, 1.62].map((cx) => (
            <mesh key={cx} position={[cx, 1.12, 2.1]} castShadow>
              <boxGeometry args={[0.16, 2.24, 0.16]} />
              <meshStandardMaterial color="#0F172A" metalness={0.65} roughness={0.35} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
};
