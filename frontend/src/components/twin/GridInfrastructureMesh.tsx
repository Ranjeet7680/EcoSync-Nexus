import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { getTwinTextures } from "./twinTextures";

interface GridInfrastructureMeshProps {
  selected: boolean;
  gridImportKw: number;
  gridExportKw: number;
  reducedMotion?: boolean;
  onSelect: () => void;
}

export const GridInfrastructureMesh: React.FC<GridInfrastructureMeshProps> = ({
  selected,
  gridImportKw,
  gridExportKw,
  reducedMotion = false,
  onSelect,
}) => {
  const tex = useMemo(() => getTwinTextures(), []);
  const txFanRef = useRef<THREE.Group>(null);
  const meterLedRef = useRef<THREE.MeshStandardMaterial>(null);
  const insulatorRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const wirePulsesRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const upAxis = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const isExport = gridExportKw > 0.05;
  const isImport = gridImportKw > 0.05;
  const meterColor = isExport ? "#10B981" : isImport ? "#3B82F6" : "#06D6F5";

  // 3 Overhead Catenary Power Cables Spanning Between Primary Pole and Roadside Feeder Pole
  const { catenaryCurves, catenaries } = useMemo(() => {
    const offsets = [-0.46, 0, 0.46];
    const curves = offsets.map(
      (xOff) =>
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(xOff, 4.95, 0),
          new THREE.Vector3(-0.7 + xOff, 4.45, 0.85),
          new THREE.Vector3(-1.4 + xOff, 4.95, 1.7),
        ]),
    );
    return {
      catenaryCurves: curves,
      catenaries: curves.map((c) => new THREE.TubeGeometry(c, 20, 0.018, 6, false)),
    };
  }, []);

  useEffect(() => {
    return () => {
      catenaries.forEach((g) => g.dispose());
    };
  }, [catenaries]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (txFanRef.current && !reducedMotion) {
      const speed = isExport || isImport ? 8.5 : 3.2;
      txFanRef.current.rotation.x += delta * speed;
    }
    if (meterLedRef.current && !reducedMotion) {
      meterLedRef.current.emissiveIntensity = 1.0 + 0.55 * Math.sin(t * 4.0);
    }
    if (!reducedMotion) {
      insulatorRefs.current.forEach((mat, i) => {
        if (!mat) return;
        mat.emissiveIntensity = 0.25 + 0.3 * Math.sin(t * 3.0 + i * 0.9);
      });
      if (wirePulsesRef.current) {
        const dir = isImport ? -1 : 1;
        const speed = isExport || isImport ? 0.65 : 0.28;
        let idx = 0;
        for (let w = 0; w < 3; w++) {
          const curve = catenaryCurves[w];
          for (let p = 0; p < 2; p++) {
            const rawU = (t * speed * dir + p * 0.5 + w * 0.22) % 1;
            const u = rawU < 0 ? rawU + 1 : rawU;
            const pos = curve.getPointAt(u);
            const tan = curve.getTangentAt(u).normalize();
            dummy.position.copy(pos);
            dummy.quaternion.setFromUnitVectors(upAxis, tan);
            dummy.scale.set(1, 1.8, 1);
            dummy.updateMatrix();
            wirePulsesRef.current.setMatrixAt(idx++, dummy.matrix);
          }
        }
        wirePulsesRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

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
        <meshStandardMaterial map={tex.concreteMap} color="#475569" roughness={0.85} />
      </mesh>

      {/* Primary Utility Distribution Pole */}
      <group position={[-0.45, 0, 0]}>
        <mesh position={[0, 2.55, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.1, 0.16, 5.1, 12]} />
          <meshStandardMaterial map={tex.concreteMap} bumpMap={tex.concreteBump} bumpScale={0.01} color="#94A3B8" roughness={0.82} />
        </mesh>
        <mesh position={[0, 4.78, 0]} castShadow>
          <boxGeometry args={[1.28, 0.08, 0.08]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.3} />
        </mesh>
        {[-0.36, 0.36].map((bx) => (
          <mesh key={bx} position={[bx * 0.5, 4.58, 0]} rotation={[0, 0, bx > 0 ? -0.6 : 0.6]}>
            <boxGeometry args={[0.04, 0.45, 0.03]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.35} />
          </mesh>
        ))}
        {/* 3 Energized Ceramic High-Voltage Pin Insulators */}
        {[-0.46, 0, 0.46].map((ix, i) => (
          <mesh key={ix} position={[ix, 4.9, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.055, 0.16, 10]} />
            <meshStandardMaterial
              ref={(el) => {
                insulatorRefs.current[i] = el;
              }}
              color="#38BDF8"
              emissive="#00D9FF"
              emissiveIntensity={0.35}
              roughness={0.2}
              metalness={0.15}
            />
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
            <meshStandardMaterial color="#38BDF8" emissive="#00D9FF" emissiveIntensity={0.28} roughness={0.2} />
          </mesh>
        ))}
      </group>

      {/* Overhead 3-Phase Draped Power Lines + Live Electric Current Pulses */}
      <group position={[-0.45, 0, 0]}>
        {catenaries.map((geo, idx) => (
          <mesh key={idx} geometry={geo}>
            <meshStandardMaterial color="#0F172A" emissive={meterColor} emissiveIntensity={0.22} metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
        <instancedMesh ref={wirePulsesRef} args={[undefined, undefined, 6]}>
          <capsuleGeometry args={[0.032, 0.14, 4, 8]} />
          <meshBasicMaterial color={meterColor} />
        </instancedMesh>
      </group>

      {/* Pad-Mounted Step-Down Distribution Transformer with Spinning Radiator Cooling Fan */}
      <group position={[0.45, 0.56, -0.05]}>
        <RoundedBox args={[0.76, 0.92, 0.72]} radius={0.04} castShadow receiveShadow>
          <meshStandardMaterial
            map={tex.brushedMetalMap}
            bumpMap={tex.louverBump}
            bumpScale={0.008}
            color={selected ? "#60A5FA" : "#334155"}
            emissive={selected ? "#2563EB" : "#000000"}
            emissiveIntensity={selected ? 0.3 : 0}
            metalness={0.65}
            roughness={0.38}
          />
        </RoundedBox>
        {[-0.24, -0.12, 0, 0.12, 0.24].map((fx) => (
          <mesh key={fx} position={[fx, 0, 0.39]} castShadow>
            <boxGeometry args={[0.04, 0.74, 0.08]} />
            <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.35} />
          </mesh>
        ))}
        {/* Side Mounted Spinning Cooling Fan */}
        <group position={[0.39, 0.04, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.2, 0.2, 0.03, 16]} />
            <meshStandardMaterial color="#0F172A" metalness={0.6} />
          </mesh>
          <group ref={txFanRef} position={[0.02, 0, 0]}>
            <mesh>
              <boxGeometry args={[0.012, 0.32, 0.05]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.8} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.012, 0.05, 0.32]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.8} />
            </mesh>
          </group>
        </group>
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
          <meshStandardMaterial map={tex.brushedMetalMap} color={selected ? "#93C5FD" : "#475569"} metalness={0.65} roughness={0.32} />
        </RoundedBox>
        <mesh position={[0, 0.16, 0.215]}>
          <boxGeometry args={[0.26, 0.16, 0.015]} />
          <meshStandardMaterial color={meterColor} emissive={meterColor} emissiveIntensity={1.25} />
        </mesh>
        <mesh position={[0, 0.46, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.08, 12]} />
          <meshStandardMaterial ref={meterLedRef} color={meterColor} emissive={meterColor} emissiveIntensity={1.4} />
        </mesh>
      </group>
    </group>
  );
};
