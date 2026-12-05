"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { livePlanets, useAtlas } from "@/lib/store";

// scratch vectors reused every frame (no per-frame allocations)
const GOAL = new THREE.Vector3();
const PREV = new THREE.Vector3();
const OFFSET = new THREE.Vector3();
const PERF = typeof window !== "undefined" && new URLSearchParams(location.search).has("perf");
const SYSTEM_HOME = new THREE.Vector3(0, 16, 38);
const GALAXY_HOME = new THREE.Vector3(40, 95, 250);

export function CameraDirector() {
  const controls = useRef<OrbitControlsImpl>(null);
  const camera = useThree((s) => s.camera);
  const view = useAtlas((s) => s.view);
  const selected = useAtlas((s) => s.selected);
  const started = useAtlas((s) => s.started);
  const planet = useAtlas((s) => s.planet);
  const hovering = useAtlas((s) => s.hovered != null);
  const busy = useRef(false);
  const zoomT = useRef(1);

  // intro dolly
  useEffect(() => {
    camera.position.set(60, 260, 700);
    if (!started) return;
    busy.current = true;
    gsap.to(camera.position, {
      ...vec(GALAXY_HOME),
      duration: 3.2,
      ease: "power3.inOut",
      onComplete: () => void (busy.current = false),
    });
  }, [started, camera]);

  // fly to a star from the galaxy, then warp into the system
  useEffect(() => {
    const c = controls.current;
    if (!c || selected == null || view !== "galaxy" || !started) return;
    const st = useAtlas.getState();
    const star = new THREE.Vector3().fromArray(st.positions, selected * 3);
    const dir = camera.position.clone().sub(star).normalize();
    busy.current = true;
    const tl = gsap.timeline({
      onComplete: () => {
        st.enterSystem();
        camera.position.copy(SYSTEM_HOME).multiplyScalar(2.2);
        c.target.set(0, 0, 0);
        gsap.to(camera.position, {
          ...vec(SYSTEM_HOME),
          duration: 2.2,
          ease: "expo.out",
          onComplete: () => void (busy.current = false),
        });
        setTimeout(() => useAtlas.getState().setFade(false), 120);
      },
    });
    tl.to(c.target, { ...vec(star), duration: 1.1, ease: "power2.inOut" }, 0);
    tl.to(camera.position, { ...vec(star.clone().add(dir.multiplyScalar(2.5))), duration: 1.7, ease: "power3.in" }, 0.15);
    tl.call(() => useAtlas.getState().setFade(true), [], 1.45);
    return () => void tl.kill();
  }, [selected, view, started, camera]);

  // back to galaxy: start inside the star we left and pull out
  const returnFrom = useAtlas((s) => s.returnFrom);
  useEffect(() => {
    const c = controls.current;
    if (!c || view !== "galaxy" || returnFrom == null) return;
    const st = useAtlas.getState();
    const star = new THREE.Vector3().fromArray(st.positions, returnFrom * 3);
    const out = star.clone().normalize().add(new THREE.Vector3(0, 0.35, 0)).normalize();
    c.target.copy(star);
    camera.position.copy(star).add(out.clone().multiplyScalar(2));
    busy.current = true;
    const tw = gsap.to(camera.position, {
      ...vec(star.clone().add(out.multiplyScalar(55))),
      duration: 2.2,
      ease: "expo.out",
      onComplete: () => void (busy.current = false),
    });
    useAtlas.setState({ returnFrom: null });
    setTimeout(() => useAtlas.getState().setFade(false), 80);
    return () => void tw.progress(1);
  }, [returnFrom, view, camera]);

  // re-frame when hopping between systems from search
  useEffect(() => {
    const c = controls.current;
    if (!c || view !== "system") return;
    c.target.set(0, 0, 0);
    camera.position.copy(SYSTEM_HOME);
  }, [selected, view, camera]);

  useEffect(() => {
    zoomT.current = 0;
    if (planet == null && controls.current && view === "system") {
      gsap.to(controls.current.target, { x: 0, y: 0, z: 0, duration: 1.2, ease: "power2.inOut" });
    }
  }, [planet, view]);

  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    const st = useAtlas.getState();
    if (!busy.current && st.view === "system" && st.planet != null && livePlanets[st.planet]) {
      const p = livePlanets[st.planet];
      const goal = GOAL.set(p.x, p.y, p.z);
      const prev = PREV.copy(c.target);
      c.target.lerp(goal, zoomT.current < 1 ? 0.08 : 0.5);
      camera.position.add(prev.subVectors(c.target, prev));
      if (zoomT.current < 1) {
        zoomT.current = Math.min(1, zoomT.current + dt / 1.6);
        const offset = OFFSET.subVectors(camera.position, c.target);
        const desired = Math.max(p.size * 6, 3.2);
        offset.setLength(THREE.MathUtils.lerp(offset.length(), desired, 0.06));
        camera.position.copy(c.target).add(offset);
      }
    }
    c.enabled = !busy.current;
    c.update();
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.06}
      rotateSpeed={0.5}
      zoomSpeed={0.8}
      minDistance={1.5}
      maxDistance={view === "galaxy" ? 480 : 140}
      autoRotate={view === "galaxy" && selected == null && !hovering && !PERF}
      autoRotateSpeed={0.15}
    />
  );
}

const vec = (v: THREE.Vector3) => ({ x: v.x, y: v.y, z: v.z });
