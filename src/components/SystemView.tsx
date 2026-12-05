"use client";

import { Billboard, Line } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { KIND_INFO, kelvinToRGB, systemLayout, type PlanetLayout } from "@/lib/astro";
import { livePlanets, useAtlas } from "@/lib/store";
import { coronaFragment, planetFragment, planetVertex, sunFragment, sunVertex, uvVertex } from "@/shaders";

export function SystemView() {
  const systems = useAtlas((s) => s.systems);
  const selected = useAtlas((s) => s.selected);
  const sys = selected != null ? systems[selected] : null;
  const layout = useMemo(() => (sys ? systemLayout(sys) : null), [sys]);
  const starColor = useMemo(() => new THREE.Color(...kelvinToRGB(sys?.teff ?? 5700)), [sys]);

  if (!sys || !layout) return null;

  return (
    <group>
      <Sun radius={layout.starR} color={starColor} />
      <HabitableZone inner={layout.hz[0]} outer={layout.hz[1]} />
      {layout.planets.map((p, i) => (
        <Orbit key={p.planet.name} layout={p} index={i} />
      ))}
      {layout.planets.map((p, i) => (
        <PlanetBody key={p.planet.name + "-body"} layout={p} index={i} starColor={starColor} />
      ))}
    </group>
  );
}

function Sun({ radius, color }: { radius: number; color: THREE.Color }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uColor: { value: color } }), [color]);
  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime;
  });
  return (
    <group onClick={(e) => { e.stopPropagation(); useAtlas.getState().focusPlanet(null); }}>
      <mesh>
        <sphereGeometry args={[radius, 64, 64]} />
        <shaderMaterial vertexShader={sunVertex} fragmentShader={sunFragment} uniforms={uniforms} toneMapped={false} />
      </mesh>
      <Billboard>
        <mesh>
          <planeGeometry args={[radius * 7, radius * 7]} />
          <shaderMaterial
            vertexShader={uvVertex}
            fragmentShader={coronaFragment}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      </Billboard>
    </group>
  );
}

function HabitableZone({ inner, outer }: { inner: number; outer: number }) {
  return (
    <mesh rotation-x={-Math.PI / 2}>
      <ringGeometry args={[inner, outer, 128]} />
      <meshBasicMaterial color="#3dffa8" transparent opacity={0.06} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}

function ellipsePoint(l: PlanetLayout, theta: number, out: THREE.Vector3) {
  const e = l.ecc;
  const r = (l.orbit * (1 - e * e)) / (1 + e * Math.cos(theta));
  out.set(Math.cos(theta) * r, 0, Math.sin(theta) * r);
  out.applyAxisAngle(X_AXIS, l.tilt);
  return out;
}
const X_AXIS = new THREE.Vector3(1, 0, 0);

function Orbit({ layout, index }: { layout: PlanetLayout; index: number }) {
  const active = useAtlas((s) => s.planet === index);
  const points = useMemo(
    () => Array.from({ length: 257 }, (_, i) => ellipsePoint(layout, (i / 256) * Math.PI * 2, new THREE.Vector3())),
    [layout],
  );
  return (
    <Line
      points={points}
      color={layout.habitable ? "#5dffb5" : "#9cc4ff"}
      transparent
      opacity={active ? 0.75 : 0.22}
      lineWidth={active ? 1.6 : 1}
    />
  );
}

function PlanetBody({ layout, index, starColor }: { layout: PlanetLayout; index: number; starColor: THREE.Color }) {
  const group = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.Mesh>(null);
  const theta = useRef(layout.phase);
  const info = KIND_INFO[layout.kind];
  const uniforms = useMemo(
    () => ({
      uKind: { value: info.id },
      uSeed: { value: layout.seed },
      uTime: { value: 0 },
      uA: { value: new THREE.Color(info.colors[0]) },
      uB: { value: new THREE.Color(info.colors[1]) },
      uC: { value: new THREE.Color(info.colors[2]) },
      uAtmo: { value: new THREE.Color(info.atmo) },
      uStar: { value: starColor.clone().lerp(new THREE.Color(1, 1, 1), 0.55) },
    }),
    [info, layout.seed, starColor],
  );
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, dt) => {
    const scale = useAtlas.getState().timeScale;
    // Kepler-ish: faster near periastron
    const r = ellipsePoint(layout, theta.current, tmp).length();
    theta.current += layout.speed * dt * scale * Math.pow(layout.orbit / Math.max(r, 0.1), 2) * 0.35;
    ellipsePoint(layout, theta.current, tmp);
    group.current?.position.copy(tmp);
    if (mesh.current) mesh.current.rotation.y += dt * 0.25 * scale;
    uniforms.uTime.value = clock.elapsedTime;
    const live = (livePlanets[index] ??= { x: 0, y: 0, z: 0, size: 0 });
    live.x = tmp.x;
    live.y = tmp.y;
    live.z = tmp.z;
    live.size = layout.size;
  });

  return (
    <group ref={group}>
      <mesh
        ref={mesh}
        rotation-z={layout.tilt * 3}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 4) return;
          useAtlas.getState().focusPlanet(index);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          useAtlas.getState().hoverPlanet(index);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          useAtlas.getState().hoverPlanet(null);
          document.body.style.cursor = "";
        }}
      >
        <sphereGeometry args={[layout.size, 64, 64]} />
        <shaderMaterial vertexShader={planetVertex} fragmentShader={planetFragment} uniforms={uniforms} />
      </mesh>
      {/* oversized invisible hit area so tiny planets are easy to click */}
      <mesh
        visible={false}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 4) return;
          useAtlas.getState().focusPlanet(index);
        }}
      >
        <sphereGeometry args={[Math.max(layout.size * 1.8, 0.9), 12, 12]} />
      </mesh>
    </group>
  );
}
