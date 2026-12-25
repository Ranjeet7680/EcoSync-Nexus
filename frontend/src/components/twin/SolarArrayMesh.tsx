import React, { useMemo } from "react";
import { getTwinTextures } from "./twinTextures";

interface SolarArrayMeshProps {
  selected: boolean;
  solarKw: number;
  roofOffsetY?: number;
  onSelect: () => void;
}

export const SolarArrayMesh: React.FC<SolarArrayMeshProps> = ({ selected, solarKw, roofOffsetY = 0, onSelect }) => {
  const tex = useMemo(() => getTwinTextures(), []);
  const active = solarKw > 0.05;

  // 2 rows x 4 columns tilted rooftop PV modules seated cleanly on roof y = 4.15 + roofOffsetY
  const panelPositions: [number, number, number][] = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      panelPositions.push([-3.1 + col * 1.12, 4.48 + roofOffsetY, -2.55 + row * 1.45]);
    }
  }

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Aluminum Roof Racking Rails */}
      {[-2.55, -1.1].map((rz) => (
        <mesh key={rz} position={[-1.42, 4.21 + roofOffsetY, rz]} castShadow>
          <boxGeometry args={[4.6, 0.06, 0.08]} />
          <meshStandardMaterial map={tex.brushedMetalMap} color="#94A3B8" metalness={0.85} roughness={0.28} />
        </mesh>
      ))}

      {/* 8 Individual Framed Photovoltaic Modules */}
      {panelPositions.map((pos, idx) => (
        <group key={idx} position={pos}>
          {/* Concrete ballast / strut legs seated cleanly onto roof slab */}
          <mesh position={[0, -0.14, -0.45]} castShadow>
            <boxGeometry args={[0.08, 0.24, 0.08]} />
            <meshStandardMaterial color="#64748B" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.19, 0.45]} castShadow>
            <boxGeometry args={[0.08, 0.14, 0.08]} />
            <meshStandardMaterial color="#64748B" metalness={0.7} roughness={0.4} />
          </mesh>

          {/* Tilted Panel Assembly */}
          <group rotation={[0.34, 0, 0]}>
            {/* Anodized Aluminum Frame */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.04, 0.04, 1.24]} />
              <meshStandardMaterial
                map={tex.brushedMetalMap}
                color={selected ? "#34D399" : "#CBD5E1"}
                emissive={selected ? "#10B981" : "#000000"}
                emissiveIntensity={selected ? 0.35 : 0}
                metalness={0.88}
                roughness={0.25}
              />
            </mesh>
            {/* Silicon Cell Wafer Bed + Tempered Anti-Reflective Physical Glass */}
            <mesh position={[0, 0.024, 0]}>
              <boxGeometry args={[0.96, 0.012, 1.16]} />
              <meshPhysicalMaterial
                map={tex.solarCellMap}
                bumpMap={tex.solarCellBump}
                bumpScale={0.008}
                color="#0F2957"
                metalness={0.25}
                roughness={0.12}
                clearcoat={1}
                clearcoatRoughness={0.06}
                reflectivity={0.95}
                emissive={selected ? "#06D6F5" : active ? "#071E3D" : "#000000"}
                emissiveIntensity={selected ? 0.32 : 0.12}
              />
            </mesh>
          </group>
        </group>
      ))}

      {/* DC Combiner Box & Armored Vertical Conduit down to Inverter */}
      <mesh position={[1.15, 4.24 + roofOffsetY, -1.75]} castShadow>
        <boxGeometry args={[0.32, 0.18, 0.24]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[1.42, 2.85 + roofOffsetY / 2, -1.5]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 2.75 + roofOffsetY, 10]} />
        <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.3} />
      </mesh>

      {/* Wall-Mounted Hybrid Solar Inverter (East Utility Wall of Neem House) */}
      <group position={[1.48, 1.38, -1.5]}>
        <mesh castShadow>
          <boxGeometry args={[0.2, 0.68, 0.48]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.45} roughness={0.35} />
        </mesh>
        {/* Inverter status strip & LCD readout */}
        <mesh position={[0.11, 0.14, 0]}>
          <boxGeometry args={[0.02, 0.18, 0.26]} />
          <meshStandardMaterial
            color={active ? "#10B981" : "#475569"}
            emissive={active ? "#10B981" : "#000000"}
            emissiveIntensity={active ? 1.1 : 0}
          />
        </mesh>
      </group>
    </group>
  );
};
