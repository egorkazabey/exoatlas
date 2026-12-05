"use client";

import { Stars } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { useAtlas } from "@/lib/store";
import { nebulaFragment, nebulaVertex, skyFragment } from "@/shaders";
import { CameraDirector } from "./CameraDirector";
import { Galaxy } from "./Galaxy";
import { GpuTimer } from "./GpuTimer";
import { LabelProjector } from "./Labels";
import { SystemView } from "./SystemView";

/**
 * The nebula is ~15 simplex-noise evaluations per pixel. Instead of paying that
 * on every pixel of every frame, render it once into a cube map at startup and
 * draw the sky as a single texture lookup.
 */
function Nebula() {
  const gl = useThree((s) => s.gl);
  const target = useMemo(() => {
    const rt = new THREE.WebGLCubeRenderTarget(768, { type: THREE.HalfFloatType, generateMipmaps: false });
    const bakeScene = new THREE.Scene();
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(10, 64, 64),
      new THREE.ShaderMaterial({
        vertexShader: nebulaVertex,
        fragmentShader: nebulaFragment,
        uniforms: { uTime: { value: 0 } },
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    bakeScene.add(sphere);
    new THREE.CubeCamera(0.1, 100, rt).update(gl, bakeScene);
    sphere.geometry.dispose();
    (sphere.material as THREE.Material).dispose();
    return rt;
  }, [gl]);
  useEffect(() => () => target.dispose(), [target]);
  const uniforms = useMemo(() => ({ uSky: { value: target.texture } }), [target]);

  return (
    <mesh renderOrder={-1} raycast={() => null}>
      <sphereGeometry args={[900, 32, 32]} />
      <shaderMaterial
        vertexShader={nebulaVertex}
        fragmentShader={skyFragment}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}

/**
 * Keeps the frame rate up by trading resolution: every 2 s it looks at the
 * average frame time and steps the pixel ratio by 0.25 between 1 and the
 * device ratio. The first seconds (shader compilation, data upload) are ignored.
 */
function AdaptiveResolution({ max, onChange }: { max: number; onChange: (fn: (d: number) => number) => void }) {
  const acc = useMemo(() => ({ t: 0, frames: 0, warmup: 3 }), []);
  useFrame((_, dt) => {
    if (acc.warmup > 0) {
      acc.warmup -= dt;
      return;
    }
    acc.t += dt;
    acc.frames++;
    if (acc.t < 2) return;
    const fps = acc.frames / acc.t;
    acc.t = 0;
    acc.frames = 0;
    if (fps < 45) onChange((d) => Math.max(1, d - 0.25));
    else if (fps > 57) onChange((d) => Math.min(max, d + 0.25));
  });
  return null;
}

const perf0 = () => typeof window !== "undefined" && new URLSearchParams(location.search).has("perf");

export default function Scene() {
  const view = useAtlas((s) => s.view);
  // Start at up to 1.5x and let the monitor raise or lower resolution with the real frame rate.
  const maxDpr = typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio, 2);
  const [dpr, setDpr] = useState(() => Math.min(maxDpr, perf0() ? 2 : 1.5));
  const [perf] = useState(() => typeof window !== "undefined" && new URLSearchParams(location.search).has("perf"));
  return (
    <Canvas
      className="scene"
      dpr={dpr}
      camera={{ fov: 50, near: 0.05, far: 3000, position: [60, 260, 700] }}
      gl={{ antialias: false, powerPreference: "high-performance" }}
      onPointerMissed={() => {
        const st = useAtlas.getState();
        if (st.view === "system") st.focusPlanet(null);
      }}
    >
      <color attach="background" args={["#020208"]} />
      <Nebula />
      <Stars radius={600} depth={200} count={4000} factor={6} saturation={0.4} fade speed={0.4} />
      {/* the galaxy stays mounted (just hidden) so returning to it needs no rebuild */}
      <Galaxy visible={view === "galaxy"} />
      {view === "system" && <SystemView />}
      <CameraDirector />
      <LabelProjector />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={1.05} luminanceThreshold={0.25} luminanceSmoothing={0.3} radius={0.75} />
        <Noise opacity={0.035} />
        <Vignette offset={0.25} darkness={0.75} />
      </EffectComposer>
      {perf ? <GpuTimer /> : <AdaptiveResolution max={maxDpr} onChange={setDpr} />}
    </Canvas>
  );
}
