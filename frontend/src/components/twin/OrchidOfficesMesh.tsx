import React, { useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import { getTwinTextures } from "./twinTextures";

interface OrchidOfficesMeshProps {
  selected: boolean;
  nightMode: boolean;
  loadKw: number;
  isMicrogridCluster?: boolean;
  onSelect: () => void;
}

/**
 * Commercial 3-storey glass & concrete campus for "Orchid Offices"
 * (and multi-building community microgrid cluster when isMicrogridCluster=true).
 */
export const OrchidOfficesMesh: React.FC<OrchidOfficesMeshProps> = ({
  selected,
  nightMode,
  loadKw,
  isMicrogridCluster = false,
  onSelect,
}) => {
  const tex = useMemo(() => getTwinTextures(), []);
  const glowIntensity = nightMode ? 1.15 : 0.35;
  const accentColor = selected ? "#10B981" : "#000000";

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
              <meshStandardMaterial
                color="#A7F3D0"
                emissive="#10B981"
                emissiveIntensity={nightMode ? 1.5 : 0.35}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Main Orchid Offices / Microgrid Primary Commercial Tower (Roof top at y = 5.45) */}
      <group position={[-1.4, 0, -1.5]}>
        {/* Architectural Podium Base */}
        <RoundedBox args={[6.6, 0.24, 5.1]} radius={0.04} position={[0, 0.12, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#334155" roughness={0.78} />
        </RoundedBox>

        {/* Lobby Steps */}
        <mesh position={[0.4, 0.08, 2.75]} receiveShadow>
          <boxGeometry args={[2.2, 0.12, 0.5]} />
          <meshStandardMaterial color="#64748B" roughness={0.75} />
        </mesh>

        {/* Core Concrete Structural Spine */}
        <mesh position={[-0.1, 2.72, -0.25]} castShadow receiveShadow>
          <boxGeometry args={[5.8, 5.05, 4.1]} />
          <meshStandardMaterial
            map={tex.concreteMap}
            color={selected ? "#ECFDF5" : "#E2E8F0"}
            emissive={accentColor}
            emissiveIntensity={selected ? 0.12 : 0}
            roughness={0.68}
          />
        </mesh>

        {/* Vertical Brushed Steel Curtain-Wall Corner Fins */}
        <mesh position={[2.62, 2.75, -0.25]} castShadow>
          <boxGeometry args={[0.56, 5.15, 4.22]} />
          <meshStandardMaterial color="#0F172A" metalness={0.45} roughness={0.45} />
        </mesh>
        <mesh position={[-2.92, 2.75, -0.25]} castShadow>
          <boxGeometry args={[0.24, 5.15, 4.22]} />
          <meshStandardMaterial color="#0F172A" metalness={0.45} roughness={0.45} />
        </mesh>

        {/* 3 Storey Horizontal Curtain-Wall Glass Bands + Illuminated Office Floors */}
        {[1.15, 2.65, 4.15].map((fy, idx) => (
          <group key={fy}>
            {/* Interior Luminous Office Floor Slab Glow */}
            <mesh position={[-0.25, fy, 1.78]}>
              <boxGeometry args={[4.85, 1.04, 0.1]} />
              <meshStandardMaterial
                color={idx === 1 ? "#E0F2FE" : "#FEF3C7"}
                emissive={idx === 1 ? "#38BDF8" : "#F59E0B"}
                emissiveIntensity={glowIntensity * (idx === 1 ? 0.72 : 0.92)}
                roughness={0.25}
              />
            </mesh>

            {/* Reflective Front Glass Curtain Wall */}
            <mesh position={[-0.25, fy, 1.85]}>
              <boxGeometry args={[5.05, 1.12, 0.06]} />
              <meshPhysicalMaterial
                color="#7DD3FC"
                metalness={0.18}
                roughness={0.06}
                transparent
                opacity={0.74}
                clearcoat={1}
                reflectivity={0.95}
              />
            </mesh>

            {/* Aluminum Mullions */}
            {[-2.4, -1.5, -0.6, 0.3, 1.2, 2.0].map((mx) => (
              <mesh key={mx} position={[mx, fy, 1.88]}>
                <boxGeometry args={[0.05, 1.15, 0.08]} />
                <meshStandardMaterial color="#0F172A" metalness={0.7} roughness={0.3} />
              </mesh>
            ))}

            {/* Side Facade Glazing */}
            <mesh position={[-3.05, fy, -0.25]}>
              <boxGeometry args={[0.05, 1.05, 3.2]} />
              <meshPhysicalMaterial color="#93C5FD" roughness={0.08} transparent opacity={0.76} clearcoat={1} />
            </mesh>
            <mesh position={[-2.99, fy, -0.25]}>
              <boxGeometry args={[0.06, 0.95, 3.05]} />
              <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={glowIntensity * 0.65} />
            </mesh>
          </group>
        ))}

        {/* Double-Height Glazed Atrium Canopy & Cyan Architectural Trim */}
        <mesh position={[0.25, 1.86, 2.28]} castShadow>
          <boxGeometry args={[2.9, 0.14, 1.15]} />
          <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0.25, 1.86, 2.86]}>
          <boxGeometry args={[2.88, 0.05, 0.04]} />
          <meshStandardMaterial color="#06D6F5" emissive="#06D6F5" emissiveIntensity={nightMode ? 1.5 : 0.45} />
        </mesh>

        {/* Rooftop Slab & Parapet (Top Surface at y = 5.45) */}
        <mesh position={[-0.15, 5.35, -0.25]} castShadow receiveShadow>
          <boxGeometry args={[6.15, 0.2, 4.4]} />
          <meshStandardMaterial color="#1E293B" metalness={0.28} roughness={0.5} />
        </mesh>
        <mesh position={[-0.15, 5.54, -2.38]} castShadow>
          <boxGeometry args={[6.05, 0.22, 0.14]} />
          <meshStandardMaterial color="#475569" roughness={0.72} />
        </mesh>

        {/* Rooftop Emerald Sign Accent Bar ("ORCHID" Corporate Crown) */}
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

        {/* Rooftop Commercial Chiller / HVAC Unit */}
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

        {/* Annex Wing / Community Microgrid Building (Right-Rear Pavilion) */}
        <group position={[4.55, 0, -0.8]}>
          <mesh position={[0, isMicrogridCluster ? 1.55 : 1.15, -0.85]} castShadow receiveShadow>
            <boxGeometry args={[3.2, isMicrogridCluster ? 3.1 : 2.3, 2.5]} />
            <meshStandardMaterial
              map={tex.concreteMap}
              color={isMicrogridCluster ? "#E8E2D9" : "#334155"}
              roughness={0.68}
            />
          </mesh>
          {/* Annex Glazing */}
          <mesh position={[0, 1.25, 0.42]}>
            <boxGeometry args={[2.5, 1.2, 0.05]} />
            <meshStandardMaterial
              color="#A7F3D0"
              emissive="#10B981"
              emissiveIntensity={nightMode ? 0.65 : 0.2}
            />
          </mesh>
          {/* Covered Fleet Carport Canopy */}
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
