import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { TwinNodeId } from "../Microgrid3DScene";

export const NODE_FOCUS_TARGETS: Record<TwinNodeId, { target: [number, number, number]; camOffset: [number, number, number] }> = {
  solar: { target: [-1.4, 4.6, -1.8], camOffset: [6.8, 4.6, 6.4] },
  building: { target: [-1.2, 2.4, -1.2], camOffset: [10.4, 6.8, 10.2] },
  battery: { target: [2.0, 0.7, 0.95], camOffset: [4.8, 3.3, 5.4] },
  wind: { target: [-5.7, 3.2, -2.9], camOffset: [6.4, 3.6, 6.6] },
  ev: { target: [4.1, 0.7, 1.45], camOffset: [5.0, 3.2, 5.4] },
  grid: { target: [-5.5, 2.1, 2.4], camOffset: [6.2, 3.9, 6.4] },
};

export const HDREnvironmentRig: React.FC<{ nightMode: boolean }> = ({ nightMode }) => {
  const { gl, scene } = useThree();

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = nightMode ? 1.08 : 1.12;
  }, [gl, nightMode]);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = nightMode ? 0.48 : 0.78;
    return () => {
      scene.environment = null;
      envRT.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, nightMode]);

  return null;
};

export const SubtleBloomPost: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const { gl, scene, camera, size } = useThree();

  const composer = useMemo(() => {
    if (!enabled) return null;
    try {
      const comp = new EffectComposer(gl);
      const renderPass = new RenderPass(scene, camera);
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, size.width), Math.max(1, size.height)),
        0.18,
        0.35,
        0.88,
      );
      const outputPass = new OutputPass();
      comp.addPass(renderPass);
      comp.addPass(bloomPass);
      comp.addPass(outputPass);
      return comp;
    } catch {
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, gl, scene, camera]);

  useEffect(() => {
    if (composer && size.width > 0 && size.height > 0) {
      composer.setSize(size.width, size.height);
    }
  }, [composer, size.width, size.height]);

  useEffect(() => {
    return () => {
      composer?.dispose();
    };
  }, [composer]);

  useFrame((state) => {
    // Always render a frame even when bloom is disabled or composer could not initialize
    if (composer && enabled && state.size.width > 0 && state.size.height > 0) {
      composer.render();
    } else {
      state.gl.render(state.scene, state.camera);
    }
  }, 1);

  return null;
};

interface CameraRigProps {
  selectedNode: TwinNodeId;
  focusTrigger: number;
  resetTrigger: number;
  reducedMotion: boolean;
  tourActive?: boolean;
  controlsRef: React.MutableRefObject<OrbitControlsImpl | null>;
}

export const CameraRig: React.FC<CameraRigProps> = ({
  selectedNode,
  focusTrigger,
  resetTrigger,
  reducedMotion,
  tourActive = false,
  controlsRef,
}) => {
  const { camera, size } = useThree();
  const animatingRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3(14.8, 10.6, 15.6));
  const desiredTargetRef = useRef(new THREE.Vector3(-0.3, 1.35, -0.15));

  const aspectScale = useMemo(() => {
    const aspect = size.width / Math.max(1, size.height);
    if (aspect < 0.85) return 1.55;
    if (aspect < 1.15) return 1.28;
    return 1.0;
  }, [size.width, size.height]);

  const computeOverviewGoal = () => {
    desiredTargetRef.current.set(-0.3, 1.45, -0.15);
    desiredPosRef.current.set(15.2 * aspectScale, 10.8 * aspectScale, 16.0 * aspectScale);
  };

  useEffect(() => {
    computeOverviewGoal();
    if (resetTrigger > 0) {
      if (reducedMotion) {
        camera.position.copy(desiredPosRef.current);
        if (controlsRef.current) {
          controlsRef.current.target.copy(desiredTargetRef.current);
          controlsRef.current.update();
        }
      } else {
        animatingRef.current = true;
      }
    } else if (focusTrigger === 0) {
      camera.position.copy(desiredPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTargetRef.current);
        controlsRef.current.update();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetTrigger, aspectScale]);

  useEffect(() => {
    if (focusTrigger === 0) return;
    const preset = NODE_FOCUS_TARGETS[selectedNode];
    desiredTargetRef.current.set(...preset.target);
    desiredPosRef.current.set(
      preset.target[0] + preset.camOffset[0] * aspectScale,
      preset.target[1] + preset.camOffset[1] * aspectScale,
      preset.target[2] + preset.camOffset[2] * aspectScale,
    );
    if (reducedMotion) {
      camera.position.copy(desiredPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTargetRef.current);
        controlsRef.current.update();
      }
    } else {
      animatingRef.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusTrigger, selectedNode]);

  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    const stopAnim = () => {
      animatingRef.current = false;
    };
    ctrl.addEventListener("start", stopAnim);
    return () => {
      ctrl.removeEventListener("start", stopAnim);
    };
  }, [controlsRef]);

  useFrame(({ clock }, delta) => {
    if (!controlsRef.current) return;
    if (tourActive && !reducedMotion) {
      const t = clock.getElapsedTime() * 0.28;
      const radius = 15.8 * aspectScale;
      desiredPosRef.current.set(Math.cos(t) * radius, 8.8 * aspectScale + Math.sin(t * 2) * 1.6, Math.sin(t) * radius);
      desiredTargetRef.current.set(-0.3, 1.5, -0.2);
      camera.position.lerp(desiredPosRef.current, Math.min(1, delta * 2.4));
      controlsRef.current.target.lerp(desiredTargetRef.current, Math.min(1, delta * 3));
      controlsRef.current.update();
      return;
    }
    if (!animatingRef.current) return;
    const alpha = Math.min(1, delta * 4.5);
    camera.position.lerp(desiredPosRef.current, alpha);
    controlsRef.current.target.lerp(desiredTargetRef.current, alpha);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPosRef.current) < 0.06 &&
      controlsRef.current.target.distanceTo(desiredTargetRef.current) < 0.06
    ) {
      animatingRef.current = false;
    }
  });

  return null;
};
