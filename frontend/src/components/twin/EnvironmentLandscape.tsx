import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getTwinTextures } from "./twinTextures";

export type TimeOfDayMode = "night" | "day" | "sunrise" | "sunset";
export type WeatherCondition = "clear" | "cloudy" | "rain";

interface EnvironmentLandscapeProps {
  nightMode: boolean;
  timeOfDay?: TimeOfDayMode;
  weather?: WeatherCondition;
  reducedMotion?: boolean;
  siteId?: string;
}

const NeemTree: React.FC<{ position: [number, number, number]; scale?: number }> = ({ position, scale = 1 }) => {
  return (
    <group position={position} scale={[scale, scale, scale]}>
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

const RainEffect: React.FC<{ active: boolean; reducedMotion: boolean }> = ({ active, reducedMotion }) => {
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const drops = useMemo(
    () =>
      Array.from({ length: 140 }, (_, i) => ({
        x: ((i * 37) % 18) - 9,
        y: (i * 1.3) % 11,
        z: ((i * 53) % 14) - 7,
        speed: 8.5 + (i % 5) * 1.1,
      })),
    [],
  );

  useFrame((_, delta) => {
    if (!active || !rainRef.current) return;
    const dt = reducedMotion ? 0 : delta;
    drops.forEach((d, idx) => {
      d.y -= d.speed * dt;
      if (d.y < 0.1) d.y = 11;
      dummy.position.set(d.x, d.y, d.z);
      dummy.rotation.set(0, 0, 0.08);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rainRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    rainRef.current.instanceMatrix.needsUpdate = true;
  });

  if (!active) return null;
  return (
    <instancedMesh ref={rainRef} args={[undefined, undefined, drops.length]}>
      <cylinderGeometry args={[0.012, 0.012, 0.42, 4]} />
      <meshBasicMaterial color="#7DD3FC" transparent opacity={0.58} />
    </instancedMesh>
  );
};

const BackgroundAtmosphereAndSkyline: React.FC<{
  nightMode: boolean;
  timeOfDay: TimeOfDayMode;
  weather: WeatherCondition;
  reducedMotion: boolean;
  isCommercial: boolean;
}> = ({ nightMode, timeOfDay, weather, reducedMotion, isCommercial }) => {
  const cloudsRef = useRef<THREE.Group>(null);
  const starsRef = useRef<THREE.Points>(null);

  const starPositions = useMemo(() => {
    const count = 220;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = ((i * 137.5) % 360) * (Math.PI / 180);
      const phi = (15 + ((i * 29) % 62)) * (Math.PI / 180);
      const r = 40 + (i % 7) * 1.6;
      arr[i * 3] = r * Math.cos(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi);
      arr[i * 3 + 2] = r * Math.cos(phi) * Math.sin(theta);
    }
    return arr;
  }, []);

  const skylineBlocks = useMemo(() => {
    const blocks: { x: number; z: number; w: number; h: number; d: number; lit: boolean }[] = [
      { x: -16, z: -13, w: 3.4, h: 5.5, d: 3.2, lit: true },
      { x: -10.5, z: -15, w: 4.2, h: 7.4, d: 3.4, lit: false },
      { x: -4.2, z: -16.5, w: 3.8, h: 9.2, d: 3.6, lit: true },
      { x: 2.5, z: -16, w: 4.6, h: 6.8, d: 3.4, lit: true },
      { x: 9.2, z: -14.5, w: 3.9, h: 10.4, d: 3.8, lit: false },
      { x: 15.5, z: -12.5, w: 3.6, h: 6.2, d: 3.2, lit: true },
      { x: -16.5, z: -4.5, w: 3.2, h: 6.0, d: 4.2, lit: false },
      { x: -16.8, z: 2.5, w: 3.0, h: 4.4, d: 3.8, lit: true },
      { x: 16.5, z: -5.2, w: 3.4, h: 8.1, d: 4.0, lit: true },
      { x: 16.2, z: 1.8, w: 3.1, h: 5.2, d: 3.6, lit: false },
    ];
    return blocks;
  }, []);

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    if (cloudsRef.current) {
      cloudsRef.current.position.x = Math.sin(t * 0.08) * 2.5;
    }
    if (starsRef.current && nightMode) {
      starsRef.current.rotation.y = t * 0.008;
    }
  });

  const buildingBaseColor = nightMode ? "#0B1528" : timeOfDay === "sunset" || timeOfDay === "sunrise" ? "#475569" : "#94A3B8";
  const groundExtendColor = nightMode ? "#07101F" : timeOfDay === "sunset" ? "#3B2F4A" : timeOfDay === "sunrise" ? "#4A5A78" : "#A9BDD1";
  const sunPosition: [number, number, number] =
    timeOfDay === "night"
      ? [-18, 17, -26]
      : timeOfDay === "sunrise"
        ? [-24, 5.5, -24]
        : timeOfDay === "sunset"
          ? [24, 5.2, -24]
          : [18, 19, -24];
  const sunColor = timeOfDay === "night" ? "#E2E8F0" : timeOfDay === "sunrise" ? "#FDBA74" : timeOfDay === "sunset" ? "#FB7185" : "#FDE047";

  return (
    <group>
      {/* Extended surrounding ground horizon plane */}
      <mesh position={[0, -0.45, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color={groundExtendColor} roughness={0.95} metalness={0.05} />
      </mesh>

      {/* Subtle glowing energy perimeter ring around campus */}
      <mesh position={[0, -0.38, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[12.8, 13.05, 64]} />
        <meshBasicMaterial
          color={nightMode ? "#10B981" : "#0284C7"}
          transparent
          opacity={nightMode ? 0.24 : 0.16}
        />
      </mesh>

      {/* Extended Boulevard Asphalt Road Left & Right Beyond Campus Plinth */}
      <mesh position={[-22, -0.02, 5.25]} receiveShadow>
        <boxGeometry args={[28, 0.04, 2.15]} />
        <meshStandardMaterial color="#1B2230" roughness={0.9} />
      </mesh>
      <mesh position={[22, -0.02, 5.25]} receiveShadow>
        <boxGeometry args={[28, 0.04, 2.15]} />
        <meshStandardMaterial color="#1B2230" roughness={0.9} />
      </mesh>

      {/* Distant Architectural Skyline (Orchid Tech Park / Urban Surroundings) */}
      <group>
        {skylineBlocks.map((b, idx) => {
          const height = isCommercial ? b.h * 1.18 : b.h * 0.85;
          return (
            <group key={idx} position={[b.x, height / 2 - 0.45, b.z]}>
              <mesh receiveShadow>
                <boxGeometry args={[b.w, height, b.d]} />
                <meshStandardMaterial
                  color={buildingBaseColor}
                  roughness={0.85}
                  metalness={0.2}
                />
              </mesh>
              {nightMode && b.lit && (
                <mesh position={[0, height * 0.12, b.d / 2 + 0.02]}>
                  <planeGeometry args={[b.w * 0.68, height * 0.52]} />
                  <meshStandardMaterial
                    color="#0EA5E9"
                    emissive={idx % 2 === 0 ? "#10B981" : "#38BDF8"}
                    emissiveIntensity={0.35}
                    transparent
                    opacity={0.45}
                  />
                </mesh>
              )}
            </group>
          );
        })}
      </group>

      {/* Surrounding Perimeter Park Trees */}
      <NeemTree position={[-11.2, -0.4, -4.2]} scale={1.25} />
      <NeemTree position={[-11.8, -0.4, 1.5]} scale={1.05} />
      <NeemTree position={[11.4, -0.4, -3.8]} scale={1.22} />
      <NeemTree position={[11.8, -0.4, 2.1]} scale={1.1} />

      {/* Celestial Body: Glowing Moon (Night), Warm Sun (Day), or Amber Horizon Disk (Sunrise/Sunset) */}
      <mesh position={sunPosition}>
        <sphereGeometry args={[nightMode ? 1.45 : 1.9, 24, 24]} />
        <meshBasicMaterial color={sunColor} />
      </mesh>

      {/* Twinkling Starfield in Night Mode */}
      {nightMode && (
        <points ref={starsRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[starPositions, 3]}
            />
          </bufferGeometry>
          <pointsMaterial color="#E2E8F0" size={0.18} sizeAttenuation transparent opacity={0.85} />
        </points>
      )}

      {/* Drifting Clouds (Always visible during Cloudy/Rain or Daylight) */}
      {(!nightMode || weather !== "clear") && (
        <group ref={cloudsRef}>
          {(weather === "cloudy" || weather === "rain"
            ? [
                [-12, 11.5, -15, 1.35],
                [-2, 12.2, -16, 1.65],
                [6, 11.8, -14, 1.45],
                [14, 11.2, -12, 1.2],
              ]
            : [
                [-12, 13.5, -18, 1.1],
                [6, 15.2, -21, 1.4],
                [17, 12.8, -15, 0.95],
              ]
          ).map(([cx, cy, cz, cs], i) => (
            <group key={i} position={[cx, cy, cz]} scale={[cs, cs * 0.6, cs]}>
              <mesh position={[0, 0, 0]}>
                <icosahedronGeometry args={[1.4, 1]} />
                <meshStandardMaterial color={weather === "rain" ? "#64748B" : "#F8FAFC"} roughness={0.95} />
              </mesh>
              <mesh position={[1.2, -0.15, 0.2]}>
                <icosahedronGeometry args={[1.05, 1]} />
                <meshStandardMaterial color={weather === "rain" ? "#475569" : "#F1F5F9"} roughness={0.95} />
              </mesh>
              <mesh position={[-1.1, -0.2, -0.1]}>
                <icosahedronGeometry args={[1.0, 1]} />
                <meshStandardMaterial color={weather === "rain" ? "#475569" : "#F1F5F9"} roughness={0.95} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      <RainEffect active={weather === "rain"} reducedMotion={reducedMotion} />
    </group>
  );
};

export const EnvironmentLandscape: React.FC<EnvironmentLandscapeProps> = ({
  nightMode,
  timeOfDay = nightMode ? "night" : "day",
  weather = "clear",
  reducedMotion = false,
  siteId = "home",
}) => {
  const tex = useMemo(() => getTwinTextures(), []);
  const isCommercial = siteId === "office" || siteId === "microgrid";

  return (
    <group>
      <BackgroundAtmosphereAndSkyline
        nightMode={nightMode}
        timeOfDay={timeOfDay}
        weather={weather}
        reducedMotion={reducedMotion}
        isCommercial={isCommercial}
      />

      {/* Museum-Grade Beveled Architectural Plinth Base */}
      <mesh position={[0, -0.22, 0.15]} receiveShadow>
        <boxGeometry args={[17.6, 0.4, 13.6]} />
        <meshStandardMaterial color="#090F1D" roughness={0.9} metalness={0.15} />
      </mesh>

      {/* Main Grass Estate Lawn */}
      <mesh position={[0, 0, -1.1]} receiveShadow>
        <boxGeometry args={[16.8, 0.04, 10.6]} />
        <meshStandardMaterial map={tex.grassMap} color={isCommercial ? "#1E4D36" : "#265938"} roughness={0.94} />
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
      {/* Walkway from Footpath to Entrance */}
      <mesh position={[-0.75, 0.028, 2.35]} receiveShadow>
        <boxGeometry args={[1.35, 0.04, 2.25]} />
        <meshStandardMaterial map={tex.concreteMap} color="#64748B" roughness={0.78} />
      </mesh>

      {/* Signature Neem Trees Framing Site */}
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
