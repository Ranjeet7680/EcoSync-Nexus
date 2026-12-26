import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getTwinTextures } from "./twinTextures";

interface SolarArrayMeshProps {
  selected: boolean;
  solarKw: number;
  roofOffsetY?: number;
  reducedMotion?: boolean;
  onSelect: () => void;
}

export const SolarArrayMesh: React.FC<SolarArrayMeshProps> = ({
  selected,
  solarKw,
  roofOffsetY = 0,
  reducedMotion = false,
  onSelect,
}) => {
  const tex = useMemo(() => getTwinTextures(), []);
  const active = solarKw > 0.05;
  const inverterLedRef = useRef<THREE.MeshStandardMaterial>(null);
  const dcRingRef = useRef<THREE.Mesh>(null);
  const rooftopPulseRef = useRef<THREE.InstancedMesh>(null);
  const glassRefs = useRef<(THREE.MeshPhysicalMaterial | null)[]>([]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // 2 rows x 4 columns tilted rooftop PV modules seated cleanly on roof y = 4.15 + roofOffsetY
  const panelPositions: [number, number, number][] = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      panelPositions.push([-3.1 + col * 1.12, 4.48 + roofOffsetY, -2.55 + row * 1.45]);
    }
  }

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (inverterLedRef.current) {
      if (!active || reducedMotion) {
        inverterLedRef.current.emissiveIntensity = active ? 1.1 : 0.15;
      } else {
        inverterLedRef.current.emissiveIntensity = 0.85 + 0.55 * Math.sin(t * 3.8);
      }
    }
    if (dcRingRef.current) {
      if (!active || reducedMotion) {
        dcRingRef.current.position.y = 2.85 + roofOffsetY / 2;
      } else {
        const span = 2.5 + roofOffsetY;
        const progress = (t * 0.75) % 1;
        dcRingRef.current.position.y = 4.05 + roofOffsetY - progress * span;
      }
    }
    if (!reducedMotion && active) {
      glassRefs.current.forEach((mat, i) => {
        if (!mat) return;
        mat.emissiveIntensity = (selected ? 0.32 : 0.14) + Math.sin(t * 2.1 + i * 0.45) * 0.06;
      });
      if (rooftopPulseRef.current) {
        const rowsZ = [-2.55, -1.1];
        for (let i = 0; i < 4; i++) {
          const rIdx = i < 2 ? 0 : 1;
          const u = (t * 0.72 + (i % 2) * 0.5) % 1;
          const x = -3.1 + u * 4.25;
          dummy.position.set(x, 4.26 + roofOffsetY, rowsZ[rIdx]);
          dummy.rotation.set(0, 0, Math.PI / 2);
          dummy.scale.set(1, 1.8, 1);
          dummy.updateMatrix();
          rooftopPulseRef.current.setMatrixAt(i, dummy.matrix);
        }
        rooftopPulseRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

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
                ref={(el) => {
                  glassRefs.current[idx] = el;
                }}
                map={tex.solarCellMap}
                bumpMap={tex.solarCellBump}
                bumpScale={0.008}
                color="#0F2957"
                metalness={0.25}
                roughness={0.1}
                clearcoat={1}
                clearcoatRoughness={0.05}
                reflectivity={0.96}
                emissive={selected ? "#06D6F5" : active ? "#0B3A75" : "#000000"}
                emissiveIntensity={selected ? 0.32 : 0.14}
              />
            </mesh>
          </group>
        </group>
      ))}

      {/* DC Combiner Box & Armored Vertical Conduit down to Inverter */}
      {active && (
        <instancedMesh ref={rooftopPulseRef} args={[undefined, undefined, 4]}>
          <capsuleGeometry args={[0.036, 0.16, 4, 8]} />
          <meshBasicMaterial color="#10D99A" />
        </instancedMesh>
      )}
      <mesh position={[1.15, 4.24 + roofOffsetY, -1.75]} castShadow>
        <boxGeometry args={[0.32, 0.18, 0.24]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[1.42, 2.85 + roofOffsetY / 2, -1.5]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 2.75 + roofOffsetY, 10]} />
        <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.3} />
      </mesh>

      {/* Energized DC Flow Ring Traveling Down Conduit */}
      {active && (
        <mesh ref={dcRingRef} position={[1.42, 2.85 + roofOffsetY / 2, -1.5]}>
          <torusGeometry args={[0.065, 0.018, 8, 16]} />
          <meshStandardMaterial color="#10D99A" emissive="#10D99A" emissiveIntensity={1.6} />
        </mesh>
      )}

      {/* Wall-Mounted Hybrid Solar Inverter (East Utility Wall) */}
      <group position={[1.48, 1.38, -1.5]}>
        <mesh castShadow>
          <boxGeometry args={[0.2, 0.68, 0.48]} />
          <meshStandardMaterial map={tex.brushedMetalMap} color="#E2E8F0" metalness={0.45} roughness={0.32} />
        </mesh>
        {/* Inverter status strip & pulsing MPPT LCD readout */}
        <mesh position={[0.11, 0.14, 0]}>
          <boxGeometry args={[0.02, 0.18, 0.26]} />
          <meshStandardMaterial
            ref={inverterLedRef}
            color={active ? "#10B981" : "#475569"}
            emissive={active ? "#10B981" : "#000000"}
            emissiveIntensity={active ? 1.1 : 0}
          />
        </mesh>
        {/* Inverter Bottom Cooling Heatsink Fins */}
        {[-0.14, -0.05, 0.05, 0.14].map((fz) => (
          <mesh key={fz} position={[0.06, -0.22, fz]}>
            <boxGeometry args={[0.12, 0.18, 0.025]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  );
};
