import React, { useEffect, useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { getTwinTextures } from "./twinTextures";

interface GridInfrastructureMeshProps {
  selected: boolean;
  gridImportKw: number;
  gridExportKw: number;
  onSelect: () => void;
}

export const GridInfrastructureMesh: React.FC<GridInfrastructureMeshProps> = ({
  selected,
  gridImportKw,
  gridExportKw,
  onSelect,
}) => {
  const tex = useMemo(() => getTwinTextures(), []);
  const isExport = gridExportKw > 0.05;
  const isImport = gridImportKw > 0.05;
  const meterColor = isExport ? "#10B981" : isImport ? "#3B82F6" : "#06D6F5";

  // 3 Overhead Catenary Power Cables Spanning Between Primary Pole and Roadside Feeder Pole
  const catenaries = useMemo(() => {
    const offsets = [-0.46, 0, 0.46];
    return offsets.map((xOff) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xOff, 4.95, 0),
        new THREE.Vector3(-0.7 + xOff, 4.45, 0.85),
        new THREE.Vector3(-1.4 + xOff, 4.95, 1.7),
      ]);
      return new THREE.TubeGeometry(curve, 18, 0.016, 6, false);
    });
  }, []);

  useEffect(() => {
    return () => {
      catenaries.forEach((g) => g.dispose());
    };
  }, [catenaries]);

  return (
    <group
      position={[-5.75, 0, 2.35]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Concrete Equipment Plinth */}
      <mesh position={[0.4, 0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.55, 0.1, 1.35]} />
        <meshStandardMaterial color="#475569" roughness={0.85} />
      </mesh>

      {/* Primary Utility Distribution Pole */}
      <group position={[-0.45, 0, 0]}>
        <mesh position={[0, 2.55, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.1, 0.16, 5.1, 12]} />
          <meshStandardMaterial map={tex.concreteMap} color="#94A3B8" roughness={0.82} />
        </mesh>
        {/* Galvanized Steel Cross-Arm */}
        <mesh position={[0, 4.78, 0]} castShadow>
          <boxGeometry args={[1.28, 0.08, 0.08]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* Diagonal Cross-Arm Braces */}
        {[-0.36, 0.36].map((bx) => (
          <mesh key={bx} position={[bx * 0.5, 4.58, 0]} rotation={[0, 0, bx > 0 ? -0.6 : 0.6]}>
            <boxGeometry args={[0.04, 0.45, 0.03]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.35} />
          </mesh>
        ))}
        {/* 3 Ceramic High-Voltage Pin Insulators */}
        {[-0.46, 0, 0.46].map((ix) => (
          <mesh key={ix} position={[ix, 4.9, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.055, 0.16, 10]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.2} metalness={0.15} />
          </mesh>
        ))}
      </group>

      {/* Secondary Roadside Feeder Pole Outside Boundary */}
      <group position={[-1.85, 0, 1.7]}>
        <mesh position={[0, 2.55, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.14, 5.1, 12]} />
          <meshStandardMaterial map={tex.concreteMap} color="#94A3B8" roughness={0.82} />
        </mesh>
        <mesh position={[0, 4.78, 0]} castShadow>
          <boxGeometry args={[1.22, 0.08, 0.08]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.3} />
        </mesh>
        {[-0.46, 0, 0.46].map((ix) => (
          <mesh key={ix} position={[ix, 4.9, 0]}>
            <cylinderGeometry args={[0.04, 0.05, 0.14, 10]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.2} />
          </mesh>
        ))}
      </group>

      {/* Overhead 3-Phase Draped Power Lines */}
      <group position={[-0.45, 0, 0]}>
        {catenaries.map((geo, idx) => (
          <mesh key={idx} geometry={geo}>
            <meshStandardMaterial color="#0F172A" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
      </group>

      {/* Pad-Mounted Step-Down Distribution Transformer with Radiator Cooling Fins */}
      <group position={[0.45, 0.56, -0.05]}>
        <RoundedBox args={[0.76, 0.92, 0.72]} radius={0.04} castShadow receiveShadow>
          <meshStandardMaterial
            map={tex.brushedMetalMap}
            color={selected ? "#60A5FA" : "#334155"}
            emissive={selected ? "#2563EB" : "#000000"}
            emissiveIntensity={selected ? 0.3 : 0}
            metalness={0.65}
            roughness={0.38}
          />
        </RoundedBox>
        {/* Radiator Cooling Fins on Front & Sides */}
        {[-0.24, -0.12, 0, 0.12, 0.24].map((fx) => (
          <mesh key={fx} position={[fx, 0, 0.39]} castShadow>
            <boxGeometry args={[0.04, 0.74, 0.08]} />
            <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.35} />
          </mesh>
        ))}
        {/* HV Bushings on Top */}
        {[-0.2, 0, 0.2].map((bx) => (
          <mesh key={bx} position={[bx, 0.56, 0]} castShadow>
            <cylinderGeometry args={[0.035, 0.045, 0.22, 10]} />
            <meshStandardMaterial color="#78350F" roughness={0.25} />
          </mesh>
        ))}
      </group>

      {/* Smart Bidirectional Meter & Grid Connection Cabinet */}
      <group position={[1.25, 0.52, 0.1]}>
        <RoundedBox args={[0.48, 0.84, 0.42]} radius={0.03} castShadow receiveShadow>
          <meshStandardMaterial
            color={selected ? "#93C5FD" : "#475569"}
            metalness={0.65}
            roughness={0.32}
          />
        </RoundedBox>
        {/* Backlit Smart Meter Digital LCD Readout */}
        <mesh position={[0, 0.16, 0.215]}>
          <boxGeometry args={[0.26, 0.16, 0.015]} />
          <meshStandardMaterial color={meterColor} emissive={meterColor} emissiveIntensity={1.25} />
        </mesh>
        {/* Import / Export Status Beacon */}
        <mesh position={[0, 0.46, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.08, 12]} />
          <meshStandardMaterial color={meterColor} emissive={meterColor} emissiveIntensity={1.4} />
        </mesh>
      </group>
    </group>
  );
};
