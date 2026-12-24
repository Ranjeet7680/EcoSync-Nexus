import React, { useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import { getTwinTextures } from "./twinTextures";

interface SmartHouseMeshProps {
  selected: boolean;
  nightMode: boolean;
  loadKw: number;
  onSelect: () => void;
}

export const SmartHouseMesh: React.FC<SmartHouseMeshProps> = ({ selected, nightMode, loadKw, onSelect }) => {
  const tex = useMemo(() => getTwinTextures(), []);
  const glowIntensity = nightMode ? 1.15 : 0.4;
  const accentColor = selected ? "#2563EB" : "#000000";

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Boundary Perimeter Compound Walls + Entry Columns */}
      <group>
        {/* Back boundary wall */}
        <mesh position={[0, 0.36, -5.75]} castShadow receiveShadow>
          <boxGeometry args={[15.4, 0.72, 0.16]} />
          <meshStandardMaterial map={tex.concreteMap} color="#CBD5E1" roughness={0.85} />
        </mesh>
        {/* Left boundary wall */}
        <mesh position={[-7.65, 0.36, -1.25]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 0.72, 9.1]} />
          <meshStandardMaterial map={tex.concreteMap} color="#CBD5E1" roughness={0.85} />
        </mesh>
        {/* Right boundary wall */}
        <mesh position={[7.65, 0.36, -1.25]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 0.72, 9.1]} />
          <meshStandardMaterial map={tex.concreteMap} color="#CBD5E1" roughness={0.85} />
        </mesh>
        {/* Front low compound wall left segment (pedestrian gate cutout + driveway cutout on right) */}
        <mesh position={[-4.5, 0.3, 3.22]} castShadow receiveShadow>
          <boxGeometry args={[6.2, 0.6, 0.16]} />
          <meshStandardMaterial map={tex.concreteMap} color="#CBD5E1" roughness={0.85} />
        </mesh>
        <mesh position={[0.85, 0.3, 3.22]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.6, 0.16]} />
          <meshStandardMaterial map={tex.concreteMap} color="#CBD5E1" roughness={0.85} />
        </mesh>
        {/* Front Gate Pillars with Warm Lamp Caps */}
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
          <meshStandardMaterial color="#475569" roughness={0.82} />
        </RoundedBox>
        {/* Front Stone Entry Steps */}
        <mesh position={[0.6, 0.09, 2.72]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 0.12, 0.46]} />
          <meshStandardMaterial color="#64748B" roughness={0.78} />
        </mesh>
        <mesh position={[0.6, 0.04, 3.05]} receiveShadow>
          <boxGeometry args={[1.8, 0.08, 0.35]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.8} />
        </mesh>

        {/* Ground Floor Structural Envelope */}
        <mesh position={[-0.1, 1.15, -0.15]} castShadow receiveShadow>
          <boxGeometry args={[5.6, 1.88, 4.1]} />
          <meshStandardMaterial
            map={tex.concreteMap}
            color={selected ? "#EFF6FF" : "#E8E2D9"}
            emissive={accentColor}
            emissiveIntensity={selected ? 0.14 : 0}
            roughness={0.75}
          />
        </mesh>

        {/* Architectural Charcoal Vertical Accent Pier (Right Corner) */}
        <mesh position={[2.45, 2.15, -0.15]} castShadow receiveShadow>
          <boxGeometry args={[0.7, 3.88, 4.2]} />
          <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.18} />
        </mesh>

        {/* Ground Floor Interior Room Volume & Warm Lighting */}
        <mesh position={[-1.1, 1.1, 1.82]}>
          <boxGeometry args={[2.5, 1.45, 0.12]} />
          <meshStandardMaterial color="#FEF3C7" emissive="#F59E0B" emissiveIntensity={glowIntensity} roughness={0.3} />
        </mesh>
        {/* Ground Floor Physical Reflective Corner Window + Mullions */}
        <mesh position={[-1.1, 1.1, 1.92]}>
          <boxGeometry args={[2.65, 1.52, 0.05]} />
          <meshPhysicalMaterial
            color="#BAE6FD"
            metalness={0.1}
            roughness={0.08}
            transmission={0.35}
            transparent
            opacity={0.78}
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
            <meshStandardMaterial map={tex.teakWoodMap} color="#8B5A2B" roughness={0.55} />
          </mesh>
          <mesh position={[-0.08, 0, 0.06]}>
            <boxGeometry args={[0.03, 0.34, 0.04]} />
            <meshStandardMaterial color="#FBBF24" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0.08, 0, 0.06]}>
            <boxGeometry args={[0.03, 0.34, 0.04]} />
            <meshStandardMaterial color="#FBBF24" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* Side Frost Sidelight */}
          <mesh position={[0.68, 0, 0.01]}>
            <boxGeometry args={[0.2, 1.66, 0.04]} />
            <meshStandardMaterial color="#FDE68A" emissive="#FBBF24" emissiveIntensity={nightMode ? 0.9 : 0.3} />
          </mesh>
          {/* Entrance Porch Canopy */}
          <mesh position={[0, 0.95, 0.42]} castShadow>
            <boxGeometry args={[1.8, 0.12, 0.95]} />
            <meshStandardMaterial color="#1E293B" roughness={0.5} metalness={0.3} />
          </mesh>
        </group>

        {/* Left Side Floor-to-Ceiling Courtyard Window */}
        <mesh position={[-2.92, 1.15, -0.1]}>
          <boxGeometry args={[0.06, 1.35, 2.2]} />
          <meshPhysicalMaterial color="#93C5FD" roughness={0.08} transparent opacity={0.78} clearcoat={1} />
        </mesh>
        <mesh position={[-2.85, 1.15, -0.1]}>
          <boxGeometry args={[0.08, 1.25, 2.05]} />
          <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={glowIntensity * 0.75} />
        </mesh>

        {/* First Floor Slab Cantilever & Balcony Deck */}
        <mesh position={[-0.25, 2.15, 0.25]} castShadow receiveShadow>
          <boxGeometry args={[6.1, 0.18, 5.1]} />
          <meshStandardMaterial color="#334155" roughness={0.65} />
        </mesh>

        {/* First Floor Upper Volume (Set slightly back to form spacious front balcony) */}
        <mesh position={[-0.55, 3.1, -0.45]} castShadow receiveShadow>
          <boxGeometry args={[4.9, 1.75, 3.45]} />
          <meshStandardMaterial
            map={tex.concreteMap}
            color={selected ? "#EFF6FF" : "#F1ECE4"}
            emissive={accentColor}
            emissiveIntensity={selected ? 0.14 : 0}
            roughness={0.72}
          />
        </mesh>

        {/* First Floor Master Suite Glazing & Warm Interior Glow */}
        <mesh position={[-0.75, 3.08, 1.24]}>
          <boxGeometry args={[3.4, 1.32, 0.08]} />
          <meshStandardMaterial color="#FEF3C7" emissive="#FBBF24" emissiveIntensity={glowIntensity * 0.95} />
        </mesh>
        <mesh position={[-0.75, 3.08, 1.31]}>
          <boxGeometry args={[3.55, 1.4, 0.05]} />
          <meshPhysicalMaterial color="#BAE6FD" roughness={0.07} transparent opacity={0.76} clearcoat={1} />
        </mesh>

        {/* Balcony Glass Balustrade & Stainless Posts */}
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

        {/* Teak Architectural Privacy Pergola Slats over Front Terrace */}
        <group position={[1.45, 3.92, 1.65]}>
          {[-0.6, -0.3, 0, 0.3, 0.6].map((zOff) => (
            <mesh key={zOff} position={[0, 0, zOff]} castShadow>
              <boxGeometry args={[1.9, 0.07, 0.1]} />
              <meshStandardMaterial map={tex.teakWoodMap} color="#78350F" roughness={0.55} />
            </mesh>
          ))}
        </group>

        {/* Roof Overhang Slab + Parapet Rim */}
        <mesh position={[-0.25, 4.05, -0.25]} castShadow receiveShadow>
          <boxGeometry args={[6.1, 0.2, 4.35]} />
          <meshStandardMaterial color="#1E293B" roughness={0.55} metalness={0.2} />
        </mesh>
        {/* Parapet perimeter walls around flat roof */}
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

        {/* HVAC Outdoor Inverter Condenser Unit (Side Wall) */}
        <group position={[-3.05, 0.65, 1.15]}>
          <RoundedBox args={[0.38, 0.62, 0.78]} radius={0.03} castShadow>
            <meshStandardMaterial color="#CBD5E1" metalness={0.4} roughness={0.45} />
          </RoundedBox>
          <mesh position={[-0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.2, 0.2, 0.03, 18]} />
            <meshStandardMaterial color={loadKw > 0.2 ? "#1E293B" : "#475569"} />
          </mesh>
        </group>

        {/* Attached Modern Carport / Garage Pavilion (Right side of Neem House) */}
        <group position={[4.5, 0, -0.1]}>
          {/* Garage rear storage room + Smart Breaker Panel Wall */}
          <mesh position={[0, 1.08, -1.65]} castShadow receiveShadow>
            <boxGeometry args={[3.4, 2.16, 1.0]} />
            <meshStandardMaterial map={tex.concreteMap} color="#334155" roughness={0.72} />
          </mesh>
          {/* Steel Carport Canopy Roof */}
          <mesh position={[0, 2.24, 0.2]} castShadow receiveShadow>
            <boxGeometry args={[3.6, 0.16, 4.2]} />
            <meshStandardMaterial color="#1E293B" metalness={0.35} roughness={0.48} />
          </mesh>
          {/* Warm Under-Canopy LED Strip */}
          <mesh position={[0, 2.15, 0.4]}>
            <boxGeometry args={[2.2, 0.03, 0.12]} />
            <meshStandardMaterial color="#E0F2FE" emissive="#38BDF8" emissiveIntensity={nightMode ? 1.1 : 0.25} />
          </mesh>
          {/* Carport Front Support Columns */}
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
