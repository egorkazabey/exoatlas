"use client";

import { Line } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { distanceToRadius, kelvinToRGB } from "@/lib/astro";
import { systemMatches, useAtlas } from "@/lib/store";
import { starPointsFragment, starPointsVertex } from "@/shaders";

const RINGS = [10, 100, 1000, 10000];
const ORIGIN = new THREE.Vector3();
const POINTER = new THREE.Vector2();
const HITS: THREE.Intersection[] = [];
// R3F must never raycast the star field itself; we call Points.prototype.raycast by hand
const NO_RAYCAST = () => null;

export function Galaxy({ visible = true }: { visible?: boolean }) {
  const systems = useAtlas((s) => s.systems);
  const positions = useAtlas((s) => s.positions);
  const firstYear = useAtlas((s) => s.firstYear);
  const filters = useAtlas((s) => s.filters);
  const pointsRef = useRef<THREE.Points>(null);
  const gl = useThree((s) => s.gl);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const n = systems.length;
    const color = new Float32Array(n * 3);
    const size = new Float32Array(n);
    const seed = new Float32Array(n);
    const index = new Float32Array(n);
    const active = new Float32Array(n).fill(1);
    systems.forEach((s, i) => {
      color.set(kelvinToRGB(s.teff), i * 3);
      size[i] = 1.1 + Math.min(s.planets.length, 7) * 0.28 + Math.min(s.srad ?? 1, 3) * 0.25;
      seed[i] = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      index[i] = i;
    });
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    g.setAttribute("aIndex", new THREE.BufferAttribute(index, 1));
    g.setAttribute("aActive", new THREE.BufferAttribute(active, 1));
    g.computeBoundingSphere();
    return g;
  }, [systems, positions]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: starPointsVertex,
        fragmentShader: starPointsFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: 1 },
          uHover: { value: -1 },
          uSelected: { value: -1 },
        },
      }),
    [],
  );

  useEffect(() => {
    const attr = geometry.getAttribute("aActive") as THREE.BufferAttribute;
    systems.forEach((s, i) => attr.setX(i, systemMatches(s, firstYear[i], filters) ? 1 : 0));
    attr.needsUpdate = true;
  }, [filters, geometry, systems, firstYear]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  // Hover picking runs at most once per frame, and only when the cursor moved
  // or the camera changed. Points carry no R3F pointer handlers on purpose: any
  // handler makes R3F raycast all 4 840 points on every single mouse event.
  const pointer = useMemo(() => ({ x: 0, y: 0, inside: false, dirty: false, downX: 0, downY: 0 }), []);
  const lastCam = useMemo(() => new THREE.Matrix4(), []);

  useEffect(() => {
    const el = gl.domElement;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      pointer.inside = true;
      pointer.dirty = true;
    };
    const leave = () => {
      pointer.inside = false;
      pointer.dirty = true;
    };
    const down = (e: PointerEvent) => {
      pointer.downX = e.clientX;
      pointer.downY = e.clientY;
    };
    const up = (e: PointerEvent) => {
      if (!visible || Math.hypot(e.clientX - pointer.downX, e.clientY - pointer.downY) > 4) return;
      // the star the user sees highlighted (the map keeps auto-rotating)
      const i = useAtlas.getState().hovered;
      if (i != null) useAtlas.getState().select(i);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerup", up);
    };
  }, [gl, pointer, visible]);

  useFrame(({ clock, camera, raycaster, controls }) => {
    if (!visible) return;
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uPixelRatio.value = gl.getPixelRatio();
    const st = useAtlas.getState();
    material.uniforms.uHover.value = st.hovered ?? -1;
    material.uniforms.uSelected.value = st.selected ?? -1;

    const camMoved = !lastCam.equals(camera.matrixWorld);
    if (!pointer.dirty && !(camMoved && pointer.inside)) return;
    lastCam.copy(camera.matrixWorld);
    pointer.dirty = false;

    let hit: number | null = null;
    if (pointer.inside && pointsRef.current) {
      const target = (controls as unknown as { target?: THREE.Vector3 })?.target ?? ORIGIN;
      raycaster.params.Points.threshold = Math.max(0.15, camera.position.distanceTo(target) * 0.012);
      raycaster.setFromCamera(POINTER.set(pointer.x, pointer.y), camera);
      HITS.length = 0;
      THREE.Points.prototype.raycast.call(pointsRef.current, raycaster, HITS);
      let best = Infinity;
      for (const h of HITS) {
        // angular closeness to the cursor ray, so near and far stars compete fairly
        const score = (h.distanceToRay ?? 0) / h.distance;
        if (score < best && h.index != null) {
          best = score;
          hit = h.index;
        }
      }
    }
    if (hit !== st.hovered) {
      st.hover(hit);
      document.body.style.cursor = hit != null ? "pointer" : "";
    }
  });

  return (
    <group visible={visible}>
      <points ref={pointsRef} geometry={geometry} material={material} raycast={NO_RAYCAST} />

      {/* The Sun */}
      <mesh>
        <sphereGeometry args={[0.35, 16, 16]} />
        <meshBasicMaterial color="#ffe9b0" toneMapped={false} />
      </mesh>

      {/* Distance rings */}
      {RINGS.map((ly) => {
        const r = distanceToRadius(ly);
        const pts = Array.from({ length: 129 }, (_, i) => {
          const a = (i / 128) * Math.PI * 2;
          return new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
        });
        return (
          <group key={ly}>
            <Line points={pts} color="#7fb4ff" transparent opacity={0.13} lineWidth={1} dashed dashSize={0.8} gapSize={0.8} />
          </group>
        );
      })}

    </group>
  );
}

