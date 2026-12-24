import React, { useMemo } from "react";
import { getTwinTextures } from "./twinTextures";

interface EnvironmentLandscapeProps {
  nightMode: boolean;
}

const NeemTree: React.FC<{ position: [number, number, number]; scale?: number }> = ({ position, scale = 1 }) => {
  return (
    <group position={position} scale={[scale, scale, scale]}>
      {/* Organic Gnarled Neem Trunk & Main Forks */}
      <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.11, 0.19, 1.7, 10]} />
        <meshStandardMaterial color="#5C4033" roughness={0.92} />
      </mesh>
      <mesh position={[-0.25, 1.72, 0.12]} rotation={[0.18, 0, 0.48]} castShadow>
        <cylinderGeometry args={[0.05, 0.09, 0.9, 8]} />
        <meshStandardMaterial color="#5C4033" roughness={0.92} />
      </mesh>
      <mesh position={[0.26, 1.76, -0.1]} rotation={[-0.15, 0, -0.45]} castShadow>
        <cylinderGeometry args={[0.05, 0.085, 0.85, 8]} />
        <meshStandardMaterial color="#5C4033" roughness={0.92} />
      </mesh>

      {/* Layered Airy Neem Foliage Canopy Clusters */}
      <mesh position={[0, 2.35, 0]} castShadow receiveShadow>
        <icosahedronGeometry args={[0.85, 1]} />
        <meshStandardMaterial color="#2D6A4F" roughness={0.86} />
      </mesh>
      <mesh position={[-0.55, 2.05, 0.28]} castShadow receiveShadow>
        <icosahedronGeometry args={[0.62, 1]} />
        <meshStandardMaterial color="#1F5132" roughness={0.88} />
      </mesh>
      <mesh position={[0.58, 2.12, -0.2]} castShadow receiveShadow>
        <icosahedronGeometry args={[0.64, 1]} />
        <meshStandardMaterial color="#40916C" roughness={0.84} />
      </mesh>
      <mesh position={[0.05, 2.82, 0.15]} castShadow receiveShadow>
        <icosahedronGeometry args={[0.54, 1]} />
        <meshStandardMaterial color="#40916C" roughness={0.82} />
      </mesh>
    </group>
  );
};

const Streetlight: React.FC<{ position: [number, number, number]; nightMode: boolean }> = ({ position, nightMode }) => (
  <group position={position}>
    <mesh position={[0, 0.04, 0]}>
      <cylinderGeometry args={[0.1, 0.12, 0.08, 10]} />
      <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
    </mesh>
    <mesh position={[0, 1.45, 0]} castShadow>
      <cylinderGeometry args={[0.04, 0.06, 2.8, 10]} />
      <meshStandardMaterial color="#1E293B" metalness={0.78} roughness={0.28} />
    </mesh>
    <mesh position={[0.25, 2.82, 0]} rotation={[0, 0, -0.15]} castShadow>
      <boxGeometry args={[0.56, 0.05, 0.06]} />
      <meshStandardMaterial color="#1E293B" metalness={0.78} roughness={0.28} />
    </mesh>
    <mesh position={[0.46, 2.77, 0]}>
      <boxGeometry args={[0.24, 0.04, 0.14]} />
      <meshStandardMaterial
        color="#FEF3C7"
        emissive="#FDE68A"
        emissiveIntensity={nightMode ? 1.8 : 0.2}
      />
    </mesh>
  </group>
);

export const EnvironmentLandscape: React.FC<EnvironmentLandscapeProps> = ({ nightMode }) => {
  const tex = useMemo(() => getTwinTextures(), []);

  return (
    <group>
      {/* Museum-Grade Beveled Architectural Plinth Base */}
      <mesh position={[0, -0.22, 0.15]} receiveShadow>
        <boxGeometry args={[17.6, 0.4, 13.6]} />
        <meshStandardMaterial color="#090F1D" roughness={0.9} metalness={0.15} />
      </mesh>

      {/* Main Grass Estate Lawn */}
      <mesh position={[0, 0, -1.1]} receiveShadow>
        <boxGeometry args={[16.8, 0.04, 10.6]} />
        <meshStandardMaterial map={tex.grassMap} color="#265938" roughness={0.94} />
      </mesh>

      {/* Pedestrian Concrete Footpath Strip Along Street */}
      <mesh position={[0, 0.025, 3.65]} receiveShadow>
        <boxGeometry args={[16.8, 0.05, 0.92]} />
        <meshStandardMaterial map={tex.concreteMap} color="#94A3B8" roughness={0.85} />
      </mesh>

      {/* Raised Concrete Street Curb */}
      <mesh position={[0, 0.04, 4.14]} receiveShadow>
        <boxGeometry args={[16.8, 0.08, 0.12]} />
        <meshStandardMaterial color="#64748B" roughness={0.82} />
      </mesh>

      {/* Detailed Asphalt Street + Dashed Center Markings */}
      <mesh position={[0, -0.01, 5.25]} receiveShadow>
        <boxGeometry args={[16.8, 0.04, 2.15]} />
        <meshStandardMaterial map={tex.asphaltMap} color="#1F2633" roughness={0.88} />
      </mesh>
      {[-6.8, -4.4, -2.0, 0.4, 2.8, 5.2].map((dx) => (
        <mesh key={dx} position={[dx, 0.014, 5.25]} receiveShadow>
          <boxGeometry args={[1.15, 0.01, 0.09]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.6} />
        </mesh>
      ))}

      {/* Continuous Paved Stone Driveway & Carport Apron */}
      <mesh position={[3.65, 0.028, 1.35]} receiveShadow>
        <boxGeometry args={[4.45, 0.04, 5.55]} />
        <meshStandardMaterial map={tex.concreteMap} color="#475569" roughness={0.78} />
      </mesh>
      {/* Walkway from Footpath to Neem House Entrance */}
      <mesh position={[-0.75, 0.028, 2.35]} receiveShadow>
        <boxGeometry args={[1.35, 0.04, 2.25]} />
        <meshStandardMaterial map={tex.concreteMap} color="#64748B" roughness={0.78} />
      </mesh>

      {/* Signature Neem Trees Framing Neem House */}
      <NeemTree position={[-6.2, 0.02, -0.1]} scale={1.08} />
      <NeemTree position={[6.35, 0.02, -3.9]} scale={1.15} />
      <NeemTree position={[-3.6, 0.02, -4.75]} scale={0.95} />

      {/* Garden Hedges & Ornamental Shrubs */}
      {[
        [-3.4, 0.22, 2.6],
        [-2.6, 0.22, 2.6],
        [0.45, 0.22, 2.6],
        [1.15, 0.22, 2.6],
        [6.35, 0.24, -1.6],
        [6.35, 0.24, -0.8],
        [-6.65, 0.24, -4.5],
      ].map(([sx, sy, sz], idx) => (
        <mesh key={idx} position={[sx, sy, sz]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.32, 1]} />
          <meshStandardMaterial color={idx % 2 === 0 ? "#166534" : "#22543D"} roughness={0.88} />
        </mesh>
      ))}

      {/* Streetlights Along Footpath */}
      <Streetlight position={[-4.6, 0.04, 3.65]} nightMode={nightMode} />
      <Streetlight position={[0.2, 0.04, 3.65]} nightMode={nightMode} />
      <Streetlight position={[6.4, 0.04, 3.65]} nightMode={nightMode} />
    </group>
  );
};
