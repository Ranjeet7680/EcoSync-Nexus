import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getTwinTextures } from "./twinTextures";

interface WindTurbineMeshProps {
  selected: boolean;
  windSpeedMs: number;
  windKw: number;
  reducedMotion: boolean;
  onSelect: () => void;
}

export const WindTurbineMesh: React.FC<WindTurbineMeshProps> = ({
  selected,
  windSpeedMs,
  windKw,
  reducedMotion,
  onSelect,
}) => {
  const rotorRef = useRef<THREE.Group>(null);
  const rotorBlurRef = useRef<THREE.Mesh>(null);
  const yawRef = useRef<THREE.Group>(null);
  const anemometerRef = useRef<THREE.Group>(null);
  const beaconMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const slipstreamRef = useRef<THREE.InstancedMesh>(null);
  const tex = useMemo(() => getTwinTextures(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Aerodynamic tapered airfoil blade geometry
  const bladeGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.09, 0.25, 0.06, 1.0);
    shape.lineTo(0.015, 2.05);
    shape.lineTo(-0.025, 2.05);
    shape.lineTo(-0.045, 0.35);
    shape.quadraticCurveTo(-0.04, 0.1, 0, 0);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -0.016);
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      bladeGeo.dispose();
    };
  }, [bladeGeo]);

  const effectiveSpeed = Math.max(1.4, windSpeedMs + windKw * 0.45);
  const angularVel = effectiveSpeed * 0.46;

  useFrame(({ clock }, delta) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    if (rotorRef.current) {
      rotorRef.current.rotation.z -= delta * angularVel;
    }
    if (rotorBlurRef.current) {
      const blurMat = rotorBlurRef.current.material as THREE.MeshBasicMaterial;
      blurMat.opacity = 0.08 + Math.sin(t * 4.5) * 0.03;
    }
    if (anemometerRef.current) {
      anemometerRef.current.rotation.y += delta * effectiveSpeed * 1.1;
    }
    if (yawRef.current) {
      yawRef.current.rotation.y = Math.sin(t * 0.22) * 0.11;
    }
    if (beaconMatRef.current) {
      const strobe = Math.pow(Math.max(0, Math.sin(t * 3.1)), 6);
      beaconMatRef.current.emissiveIntensity = 0.4 + strobe * 1.8;
    }
    if (slipstreamRef.current) {
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 + t * 2.2;
        const drift = ((t * 1.8 + i * 0.45) % 2.4);
        const rad = 1.1 + (i % 2) * 0.55;
        dummy.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, -0.35 - drift);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.scale.set(1, 0.7 + drift * 0.4, 1);
        dummy.updateMatrix();
        slipstreamRef.current.setMatrixAt(i, dummy.matrix);
      }
      slipstreamRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group
      position={[-5.75, 0, -2.95]}
      rotation={[0, 0.52, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Octagonal Reinforced Concrete Foundation Pad */}
      <mesh position={[0, 0.11, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.68, 0.78, 0.22, 8]} />
        <meshStandardMaterial map={tex.concreteMap} color="#475569" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.38, 0.08, 16]} />
        <meshStandardMaterial color="#64748B" metalness={0.6} roughness={0.35} />
      </mesh>

      {/* Tapered Tubular Metallic Steel Mast */}
      <mesh position={[0, 2.85, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.11, 0.22, 5.18, 20]} />
        <meshStandardMaterial
          map={tex.brushedMetalMap}
          color={selected ? "#BAE6FD" : "#E2E8F0"}
          emissive={selected ? "#06D6F5" : "#000000"}
          emissiveIntensity={selected ? 0.22 : 0}
          metalness={0.58}
          roughness={0.3}
        />
      </mesh>

      {/* Base Technician Access Door */}
      <mesh position={[0, 0.58, 0.2]} castShadow>
        <boxGeometry args={[0.16, 0.42, 0.06]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
      </mesh>

      {/* Yawing Nacelle & Generator Housing at Top */}
      <group ref={yawRef} position={[0, 5.46, 0]}>
        {/* Yaw Collar */}
        <mesh position={[0, -0.08, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.14, 16]} />
          <meshStandardMaterial color="#1E293B" metalness={0.75} roughness={0.3} />
        </mesh>
        {/* Streamlined Nacelle Body */}
        <mesh position={[0, 0.06, -0.18]} castShadow>
          <boxGeometry args={[0.36, 0.34, 0.88]} />
          <meshStandardMaterial
            map={tex.brushedMetalMap}
            color={selected ? "#BAE6FD" : "#F1F5F9"}
            metalness={0.45}
            roughness={0.28}
          />
        </mesh>
        {/* Rear Generator Cooling Vents & Aviation Strobe Beacon */}
        <mesh position={[0, 0.06, -0.64]}>
          <boxGeometry args={[0.3, 0.24, 0.06]} />
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.27, -0.45]}>
          <sphereGeometry args={[0.04, 12, 12]} />
          <meshStandardMaterial ref={beaconMatRef} color="#EF4444" emissive="#EF4444" emissiveIntensity={1.4} />
        </mesh>

        {/* Spinning Rear Weather Anemometer Cup Sensor */}
        <group position={[0, 0.29, -0.58]}>
          <mesh position={[0, -0.04, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.08, 8]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.8} />
          </mesh>
          <group ref={anemometerRef}>
            <mesh>
              <boxGeometry args={[0.18, 0.012, 0.012]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.8} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.012, 0.012, 0.18]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.8} />
            </mesh>
          </group>
        </group>

        {/* Rotating 3-Blade Hub */}
        <group ref={rotorRef} position={[0, 0.06, 0.32]}>
          {/* Aerodynamic Spinner Nose Cone */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <coneGeometry args={[0.17, 0.42, 18]} />
            <meshStandardMaterial color={selected ? "#10B981" : "#E2E8F0"} metalness={0.5} roughness={0.25} />
          </mesh>
          {[0, 1, 2].map((b) => (
            <group key={b} rotation={[0, 0, (b * Math.PI * 2) / 3]}>
              <mesh geometry={bladeGeo} position={[0, 0.06, 0]} rotation={[0.08, 0.14, 0]} castShadow>
                <meshStandardMaterial color={selected ? "#E0F2FE" : "#F8FAFC"} metalness={0.22} roughness={0.22} />
              </mesh>
            </group>
          ))}
          {/* Aerodynamic Swept-Wing Motion Blur Ring + Swirling Slipstream Trails */}
          <mesh ref={rotorBlurRef} position={[0, 0, -0.02]}>
            <ringGeometry args={[1.65, 2.08, 40]} />
            <meshBasicMaterial color={selected ? "#38BDF8" : "#CBD5E1"} transparent opacity={0.09} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <instancedMesh ref={slipstreamRef} args={[undefined, undefined, 6]}>
            <cylinderGeometry args={[0.014, 0.006, 0.65, 6]} />
            <meshBasicMaterial color="#BAE6FD" transparent opacity={0.34} depthWrite={false} />
          </instancedMesh>
        </group>
      </group>
    </group>
  );
};
