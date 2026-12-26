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
  windSpeedMs?: number;
  reducedMotion?: boolean;
  siteId?: string;
}

const SKY_PALETTE: Record<
  TimeOfDayMode,
  { zenith: string; horizon: string; ground: string; aurora: string; sunGlow: string }
> = {
  night: {
    zenith: "#030712",
    horizon: "#0D233D",
    ground: "#050B14",
    aurora: "#10D99A",
    sunGlow: "#93C5FD",
  },
  day: {
    zenith: "#1D6FB8",
    horizon: "#BAE2FA",
    ground: "#8DB0CE",
    aurora: "#38BDF8",
    sunGlow: "#FEF08A",
  },
  sunrise: {
    zenith: "#2F3D6E",
    horizon: "#F59E6C",
    ground: "#524664",
    aurora: "#FDBA74",
    sunGlow: "#FDBA74",
  },
  sunset: {
    zenith: "#1A1838",
    horizon: "#E06D53",
    ground: "#2F2640",
    aurora: "#FB7185",
    sunGlow: "#FB7185",
  },
};

const GradientSkyDome: React.FC<{
  timeOfDay: TimeOfDayMode;
  weather: WeatherCondition;
  celestialPos: [number, number, number];
}> = ({ timeOfDay, weather, celestialPos }) => {
  const palette = SKY_PALETTE[timeOfDay];

  const uniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color(palette.zenith) },
      uHorizon: { value: new THREE.Color(palette.horizon) },
      uGround: { value: new THREE.Color(palette.ground) },
      uGlowColor: { value: new THREE.Color(palette.sunGlow) },
      uSunDir: { value: new THREE.Vector3(...celestialPos).normalize() },
      uIsNight: { value: timeOfDay === "night" ? 1.0 : 0.0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  uniforms.uZenith.value.set(weather === "rain" && timeOfDay !== "night" ? "#334155" : palette.zenith);
  uniforms.uHorizon.value.set(weather === "rain" && timeOfDay !== "night" ? "#64748B" : palette.horizon);
  uniforms.uGround.value.set(palette.ground);
  uniforms.uGlowColor.value.set(palette.sunGlow);
  uniforms.uSunDir.value.set(...celestialPos).normalize();
  uniforms.uIsNight.value = timeOfDay === "night" ? 1.0 : 0.0;

  return (
    <mesh scale={[-1, 1, 1]}>
      <sphereGeometry args={[76, 36, 24]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vWorldDir;
          void main() {
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldDir = normalize(worldPos.xyz);
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `}
        fragmentShader={`
          uniform vec3 uZenith;
          uniform vec3 uHorizon;
          uniform vec3 uGround;
          uniform vec3 uGlowColor;
          uniform vec3 uSunDir;
          uniform float uIsNight;
          varying vec3 vWorldDir;
          void main() {
            vec3 dir = normalize(vWorldDir);
            float h = dir.y;
            vec3 sky = h >= 0.0
              ? mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.58))
              : mix(uHorizon, uGround, pow(clamp(-h * 3.0, 0.0, 1.0), 0.7));
            float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
            float halo = pow(sunDot, uIsNight > 0.5 ? 24.0 : 12.0) * (uIsNight > 0.5 ? 0.28 : 0.45);
            sky += uGlowColor * halo;
            gl_FragColor = vec4(sky, 1.0);
          }
        `}
      />
    </mesh>
  );
};

const NeemTree: React.FC<{
  position: [number, number, number];
  scale?: number;
  phase?: number;
  windSpeedMs?: number;
  reducedMotion?: boolean;
}> = ({ position, scale = 1, phase = 0, windSpeedMs = 5.4, reducedMotion = false }) => {
  const tex = useMemo(() => getTwinTextures(), []);
  const canopyRef = useRef<THREE.Group>(null);
  const gustScale = Math.min(2.2, 0.7 + windSpeedMs * 0.14);

  useFrame(({ clock }) => {
    if (!canopyRef.current || reducedMotion) return;
    const t = clock.getElapsedTime() + phase;
    const gust = 1 + 0.35 * Math.sin(t * 0.45);
    canopyRef.current.rotation.z = Math.sin(t * 1.45) * 0.032 * gustScale * gust;
    canopyRef.current.rotation.x = Math.cos(t * 1.05) * 0.022 * gustScale;
  });

  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.11, 0.19, 1.7, 12]} />
        <meshStandardMaterial map={tex.barkMap} bumpMap={tex.barkBump} bumpScale={0.02} color="#6E4E3A" roughness={0.94} />
      </mesh>
      <mesh position={[-0.25, 1.72, 0.12]} rotation={[0.18, 0, 0.48]} castShadow>
        <cylinderGeometry args={[0.05, 0.09, 0.9, 8]} />
        <meshStandardMaterial map={tex.barkMap} bumpMap={tex.barkBump} bumpScale={0.015} color="#6E4E3A" roughness={0.94} />
      </mesh>
      <mesh position={[0.26, 1.76, -0.1]} rotation={[-0.15, 0, -0.45]} castShadow>
        <cylinderGeometry args={[0.05, 0.085, 0.85, 8]} />
        <meshStandardMaterial map={tex.barkMap} bumpMap={tex.barkBump} bumpScale={0.015} color="#6E4E3A" roughness={0.94} />
      </mesh>

      <group ref={canopyRef}>
        <mesh position={[0, 2.35, 0]} castShadow receiveShadow>
          <icosahedronGeometry args={[0.85, 2]} />
          <meshStandardMaterial map={tex.foliageMap} bumpMap={tex.foliageBump} bumpScale={0.025} color="#2D6A4F" roughness={0.88} />
        </mesh>
        <mesh position={[-0.55, 2.05, 0.28]} castShadow receiveShadow>
          <icosahedronGeometry args={[0.62, 2]} />
          <meshStandardMaterial map={tex.foliageMap} bumpMap={tex.foliageBump} bumpScale={0.02} color="#1F5132" roughness={0.9} />
        </mesh>
        <mesh position={[0.58, 2.12, -0.2]} castShadow receiveShadow>
          <icosahedronGeometry args={[0.64, 2]} />
          <meshStandardMaterial map={tex.foliageMap} bumpMap={tex.foliageBump} bumpScale={0.02} color="#40916C" roughness={0.86} />
        </mesh>
        <mesh position={[0.05, 2.82, 0.15]} castShadow receiveShadow>
          <icosahedronGeometry args={[0.54, 2]} />
          <meshStandardMaterial map={tex.foliageMap} bumpMap={tex.foliageBump} bumpScale={0.02} color="#52B788" roughness={0.84} />
        </mesh>
      </group>
    </group>
  );
};

const WindStreamlines: React.FC<{
  windSpeedMs: number;
  nightMode: boolean;
  reducedMotion: boolean;
}> = ({ windSpeedMs, nightMode, reducedMotion }) => {
  const streaksRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const streaks = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        baseX: -12 + (i % 7) * 3.5,
        y: 2.2 + (i % 5) * 1.15,
        z: -5.5 + (i % 6) * 1.75,
        speed: 3.2 + (i % 4) * 0.8 + windSpeedMs * 0.22,
        len: 1.2 + (i % 3) * 0.55,
      })),
    [windSpeedMs],
  );

  useFrame(({ clock }) => {
    if (!streaksRef.current) return;
    const t = reducedMotion ? 0 : clock.getElapsedTime();
    streaks.forEach((s, idx) => {
      const x = ((s.baseX + t * s.speed + 14) % 28) - 14;
      const y = s.y + Math.sin(t * 1.6 + idx) * 0.14;
      dummy.position.set(x, y, s.z);
      dummy.rotation.set(0, 0, Math.PI / 2);
      dummy.scale.set(1, s.len, 1);
      dummy.updateMatrix();
      streaksRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    streaksRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={streaksRef} args={[undefined, undefined, streaks.length]}>
      <cylinderGeometry args={[0.014, 0.014, 1, 6]} />
      <meshBasicMaterial
        color={nightMode ? "#7DD3FC" : "#E0F2FE"}
        transparent
        opacity={nightMode ? 0.26 : 0.34}
        depthWrite={false}
      />
    </instancedMesh>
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
      <meshStandardMaterial color="#FEF3C7" emissive="#FDE68A" emissiveIntensity={nightMode ? 1.9 : 0.2} />
    </mesh>
    {nightMode && (
      <mesh position={[0.46, 0.015, 0.3]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.15, 20]} />
        <meshBasicMaterial color="#FDE68A" transparent opacity={0.14} depthWrite={false} />
      </mesh>
    )}
  </group>
);

const RainEffect: React.FC<{ active: boolean; reducedMotion: boolean }> = ({ active, reducedMotion }) => {
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const drops = useMemo(
    () =>
      Array.from({ length: 160 }, (_, i) => ({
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
      <cylinderGeometry args={[0.012, 0.012, 0.44, 4]} />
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
  const tex = useMemo(() => getTwinTextures(), []);
  const cloudsRef = useRef<THREE.Group>(null);
  const starsRef = useRef<THREE.Points>(null);
  const celestialHaloRef = useRef<THREE.Mesh>(null);
  const auroraRef = useRef<THREE.Mesh>(null);

  const starPositions = useMemo(() => {
    const count = 340;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = ((i * 137.5) % 360) * (Math.PI / 180);
      const phi = (12 + ((i * 29) % 68)) * (Math.PI / 180);
      const r = 46 + (i % 9) * 1.8;
      arr[i * 3] = r * Math.cos(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi);
      arr[i * 3 + 2] = r * Math.cos(phi) * Math.sin(theta);
    }
    return arr;
  }, []);

  const skylineBlocks = useMemo(
    () => [
      { x: -16, z: -13, w: 3.4, h: 5.5, d: 3.2, lit: true },
      { x: -10.5, z: -15, w: 4.2, h: 7.4, d: 3.4, lit: true },
      { x: -4.2, z: -16.5, w: 3.8, h: 9.2, d: 3.6, lit: true },
      { x: 2.5, z: -16, w: 4.6, h: 6.8, d: 3.4, lit: true },
      { x: 9.2, z: -14.5, w: 3.9, h: 10.4, d: 3.8, lit: true },
      { x: 15.5, z: -12.5, w: 3.6, h: 6.2, d: 3.2, lit: true },
      { x: -16.5, z: -4.5, w: 3.2, h: 6.0, d: 4.2, lit: false },
      { x: -16.8, z: 2.5, w: 3.0, h: 4.4, d: 3.8, lit: true },
      { x: 16.5, z: -5.2, w: 3.4, h: 8.1, d: 4.0, lit: true },
      { x: 16.2, z: 1.8, w: 3.1, h: 5.2, d: 3.6, lit: false },
    ],
    [],
  );

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    if (cloudsRef.current) {
      cloudsRef.current.position.x = Math.sin(t * 0.08) * 3.2;
      cloudsRef.current.position.y = Math.sin(t * 0.22) * 0.25;
    }
    if (starsRef.current && nightMode) {
      starsRef.current.rotation.y = t * 0.008;
    }
    if (celestialHaloRef.current) {
      const s = 1 + Math.sin(t * 1.4) * 0.06;
      celestialHaloRef.current.scale.set(s, s, s);
    }
    if (auroraRef.current && nightMode) {
      const mat = auroraRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.09 + 0.04 * Math.sin(t * 0.7);
    }
  });

  const buildingBaseColor = nightMode ? "#0D182C" : timeOfDay === "sunset" || timeOfDay === "sunrise" ? "#475569" : "#7F93AD";
  const groundExtendColor = nightMode ? "#07101F" : timeOfDay === "sunset" ? "#2E253D" : timeOfDay === "sunrise" ? "#44526E" : "#8AA899";
  const celestialPosition: [number, number, number] =
    timeOfDay === "night"
      ? [-17, 15.5, -26]
      : timeOfDay === "sunrise"
        ? [-24, 6.2, -26]
        : timeOfDay === "sunset"
          ? [23, 6.0, -26]
          : [17, 18.5, -25];
  const sunCoreColor = timeOfDay === "sunrise" ? "#FED7AA" : timeOfDay === "sunset" ? "#FB7185" : "#FEF08A";
  const cloudColor =
    weather === "rain"
      ? "#475569"
      : timeOfDay === "night"
        ? "#1E293B"
        : timeOfDay === "sunrise"
          ? "#FDBA74"
          : timeOfDay === "sunset"
            ? "#FDA4AF"
            : "#F8FAFC";

  return (
    <group>
      <GradientSkyDome timeOfDay={timeOfDay} weather={weather} celestialPos={celestialPosition} />

      {/* Extended surrounding ground horizon plane */}
      <mesh position={[0, -0.45, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[140, 140]} />
        <meshStandardMaterial color={groundExtendColor} roughness={0.95} metalness={0.05} />
      </mesh>

      {/* Distant Rolling Horizon Hills Silhouettes */}
      {[
        [-30, -0.45, -34, 18, 4.8],
        [-8, -0.45, -38, 22, 5.4],
        [18, -0.45, -36, 20, 4.6],
        [34, -0.45, -28, 16, 4.0],
      ].map(([hx, hy, hz, hr, hh], idx) => (
        <mesh key={idx} position={[hx, hy + hh * 0.25, hz]} scale={[1.4, hh / hr, 0.7]}>
          <sphereGeometry args={[hr, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={nightMode ? "#091526" : "#4E6E64"} roughness={0.96} />
        </mesh>
      ))}

      {/* Subtle glowing energy perimeter ring around campus */}
      <mesh position={[0, -0.38, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[12.8, 13.06, 64]} />
        <meshBasicMaterial color={nightMode ? "#10D99A" : "#0284C7"} transparent opacity={nightMode ? 0.28 : 0.18} />
      </mesh>

      {/* Extended Boulevard Asphalt Road Left & Right Beyond Campus Plinth */}
      <mesh position={[-22, -0.02, 5.25]} receiveShadow>
        <boxGeometry args={[28, 0.04, 2.15]} />
        <meshStandardMaterial map={tex.asphaltMap} bumpMap={tex.asphaltBump} bumpScale={0.015} color="#1B2230" roughness={0.9} />
      </mesh>
      <mesh position={[22, -0.02, 5.25]} receiveShadow>
        <boxGeometry args={[28, 0.04, 2.15]} />
        <meshStandardMaterial map={tex.asphaltMap} bumpMap={tex.asphaltBump} bumpScale={0.015} color="#1B2230" roughness={0.9} />
      </mesh>

      {/* Distant Architectural Skyline with Glass Window Grid Facades */}
      <group>
        {skylineBlocks.map((b, idx) => {
          const height = isCommercial ? b.h * 1.18 : b.h * 0.85;
          return (
            <group key={idx} position={[b.x, height / 2 - 0.45, b.z]}>
              <mesh receiveShadow>
                <boxGeometry args={[b.w, height, b.d]} />
                <meshStandardMaterial color={buildingBaseColor} roughness={0.82} metalness={0.25} />
              </mesh>
              {b.lit && (
                <mesh position={[0, 0.1, b.d / 2 + 0.02]}>
                  <planeGeometry args={[b.w * 0.84, height * 0.84]} />
                  <meshStandardMaterial
                    map={tex.skylineWindowMap}
                    emissiveMap={tex.skylineWindowMap}
                    emissive={nightMode ? "#7DD3FC" : "#94A3B8"}
                    emissiveIntensity={nightMode ? 0.65 : 0.12}
                    roughness={0.35}
                    metalness={0.4}
                  />
                </mesh>
              )}
              {nightMode && idx % 2 === 0 && (
                <mesh position={[0, height / 2 + 0.14, 0]}>
                  <sphereGeometry args={[0.09, 8, 8]} />
                  <meshBasicMaterial color="#EF4444" />
                </mesh>
              )}
            </group>
          );
        })}
      </group>

      {/* Surrounding Perimeter Park Trees */}
      <NeemTree position={[-11.2, -0.4, -4.2]} scale={1.25} phase={0.3} reducedMotion={reducedMotion} />
      <NeemTree position={[-11.8, -0.4, 1.5]} scale={1.05} phase={1.4} reducedMotion={reducedMotion} />
      <NeemTree position={[11.4, -0.4, -3.8]} scale={1.22} phase={2.1} reducedMotion={reducedMotion} />
      <NeemTree position={[11.8, -0.4, 2.1]} scale={1.1} phase={0.9} reducedMotion={reducedMotion} />

      {/* Celestial Body: Cratered Glowing Moon (Night) or Radiant Sun with Volumetric Corona */}
      <group position={celestialPosition}>
        {nightMode ? (
          <>
            <mesh>
              <sphereGeometry args={[1.65, 32, 32]} />
              <meshStandardMaterial
                map={tex.moonMap}
                color="#E2E8F0"
                emissive="#CBD5E1"
                emissiveIntensity={0.75}
                roughness={0.85}
              />
            </mesh>
            <mesh ref={celestialHaloRef}>
              <sphereGeometry args={[2.35, 24, 24]} />
              <meshBasicMaterial color="#93C5FD" transparent opacity={0.14} depthWrite={false} />
            </mesh>
            <mesh>
              <sphereGeometry args={[3.3, 24, 24]} />
              <meshBasicMaterial color="#60A5FA" transparent opacity={0.05} depthWrite={false} />
            </mesh>
          </>
        ) : (
          <>
            <mesh>
              <sphereGeometry args={[1.85, 32, 32]} />
              <meshBasicMaterial color={sunCoreColor} />
            </mesh>
            <mesh ref={celestialHaloRef}>
              <sphereGeometry args={[2.75, 24, 24]} />
              <meshBasicMaterial color={sunCoreColor} transparent opacity={0.26} depthWrite={false} />
            </mesh>
            <mesh>
              <sphereGeometry args={[4.1, 24, 24]} />
              <meshBasicMaterial color={sunCoreColor} transparent opacity={0.1} depthWrite={false} />
            </mesh>
          </>
        )}
      </group>

      {/* Subtle Night Aurora Ribbon & Twinkling Starfield */}
      {nightMode && (
        <>
          <mesh ref={auroraRef} position={[2, 22, -38]} rotation={[0.35, 0.15, -0.18]}>
            <torusGeometry args={[18, 1.3, 12, 48, Math.PI * 0.72]} />
            <meshBasicMaterial color="#10D99A" transparent opacity={0.11} depthWrite={false} />
          </mesh>
          <points ref={starsRef}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
            </bufferGeometry>
            <pointsMaterial color="#E2E8F0" size={0.22} sizeAttenuation transparent opacity={0.88} />
          </points>
        </>
      )}

      {/* Drifting Multi-Puff Clouds */}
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
            <group key={i} position={[cx, cy, cz]} scale={[cs, cs * 0.56, cs]}>
              <mesh position={[0, 0, 0]}>
                <icosahedronGeometry args={[1.45, 2]} />
                <meshStandardMaterial color={cloudColor} roughness={0.95} transparent opacity={0.92} />
              </mesh>
              <mesh position={[1.25, -0.15, 0.2]}>
                <icosahedronGeometry args={[1.08, 2]} />
                <meshStandardMaterial color={cloudColor} roughness={0.95} transparent opacity={0.9} />
              </mesh>
              <mesh position={[-1.15, -0.2, -0.1]}>
                <icosahedronGeometry args={[1.02, 2]} />
                <meshStandardMaterial color={cloudColor} roughness={0.95} transparent opacity={0.9} />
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
  windSpeedMs = 5.4,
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
        <meshStandardMaterial map={tex.concreteMap} bumpMap={tex.concreteBump} bumpScale={0.01} color="#94A3B8" roughness={0.85} />
      </mesh>

      {/* Raised Concrete Street Curb */}
      <mesh position={[0, 0.04, 4.14]} receiveShadow>
        <boxGeometry args={[16.8, 0.08, 0.12]} />
        <meshStandardMaterial color="#64748B" roughness={0.82} />
      </mesh>

      {/* Detailed Asphalt Street + Dashed Center Markings */}
      <mesh position={[0, -0.01, 5.25]} receiveShadow>
        <boxGeometry args={[16.8, 0.04, 2.15]} />
        <meshStandardMaterial map={tex.asphaltMap} bumpMap={tex.asphaltBump} bumpScale={0.015} color="#1F2633" roughness={0.88} />
      </mesh>
      {[-6.8, -4.4, -2.0, 0.4, 2.8, 5.2].map((dx) => (
        <mesh key={dx} position={[dx, 0.014, 5.25]} receiveShadow>
          <boxGeometry args={[1.15, 0.01, 0.09]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.6} />
        </mesh>
      ))}

      {/* Interlocking Stone Paver Driveway & Carport Apron */}
      <mesh position={[3.65, 0.028, 1.35]} receiveShadow>
        <boxGeometry args={[4.45, 0.04, 5.55]} />
        <meshStandardMaterial map={tex.paverMap} bumpMap={tex.paverBump} bumpScale={0.016} color="#64748B" roughness={0.78} />
      </mesh>
      {/* Stone Paver Walkway from Footpath to Entrance */}
      <mesh position={[-0.75, 0.028, 2.35]} receiveShadow>
        <boxGeometry args={[1.35, 0.04, 2.25]} />
        <meshStandardMaterial map={tex.paverMap} bumpMap={tex.paverBump} bumpScale={0.016} color="#78879D" roughness={0.78} />
      </mesh>

      {/* Signature Neem Trees Framing Site with Dynamic Wind Gust Sway */}
      <NeemTree position={[-6.2, 0.02, -0.1]} scale={1.08} phase={0.2} windSpeedMs={windSpeedMs} reducedMotion={reducedMotion} />
      <NeemTree position={[6.35, 0.02, -3.9]} scale={1.15} phase={1.7} windSpeedMs={windSpeedMs} reducedMotion={reducedMotion} />
      <NeemTree position={[-3.6, 0.02, -4.75]} scale={0.95} phase={2.5} windSpeedMs={windSpeedMs} reducedMotion={reducedMotion} />

      <WindStreamlines windSpeedMs={windSpeedMs} nightMode={nightMode} reducedMotion={reducedMotion} />

      {/* Garden Hedges & Ornamental Shrubs with Leaf Foliage Texture */}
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
          <dodecahedronGeometry args={[0.32, 2]} />
          <meshStandardMaterial
            map={tex.foliageMap}
            bumpMap={tex.foliageBump}
            bumpScale={0.02}
            color={idx % 2 === 0 ? "#1F6F3D" : "#285E45"}
            roughness={0.88}
          />
        </mesh>
      ))}

      {/* Streetlights Along Footpath with Night Ground Pools */}
      <Streetlight position={[-4.6, 0.04, 3.65]} nightMode={nightMode} />
      <Streetlight position={[0.2, 0.04, 3.65]} nightMode={nightMode} />
      <Streetlight position={[6.4, 0.04, 3.65]} nightMode={nightMode} />
    </group>
  );
};
