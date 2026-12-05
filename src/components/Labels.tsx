"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { distanceToRadius, fmt } from "@/lib/astro";
import { livePlanets, useAtlas } from "@/lib/store";
import { useT } from "@/lib/useT";

/**
 * Screen-space labels live in the regular DOM (not inside the WebGL tree).
 * Each label carries data-l="<kind>:<payload>"; <LabelProjector/> runs inside
 * the canvas and moves them to their projected 3D position every frame.
 */
const RINGS = [10, 100, 1000, 10000];

export function Labels() {
  const t = useT();
  const started = useAtlas((s) => s.started);
  const view = useAtlas((s) => s.view);
  const systems = useAtlas((s) => s.systems);
  const hovered = useAtlas((s) => s.hovered);
  const selected = useAtlas((s) => s.selected);
  const planet = useAtlas((s) => s.planet);
  const planetHover = useAtlas((s) => s.planetHover);
  if (!started) return null;

  if (view === "galaxy") {
    const tip = hovered ?? selected;
    const sys = tip != null ? systems[tip] : null;
    return (
      <div className="labels">
        <div className="l3d label label--sun" data-l="fixed:0,0.9,0">
          {t.labels.sun}
        </div>
        {RINGS.map((ly) => (
          <div key={ly} className="l3d label label--ring" data-l={`fixed:${distanceToRadius(ly)},0,0`}>
            {fmt(ly, 0, t.units.ly, t.locale)}
          </div>
        ))}
        {sys && (
          <div className="l3d l3d--tip" data-l={`star:${tip}`}>
            <div className="star-tip">
              <strong>{sys.name}</strong>
              <span>
                {fmt(sys.dist, 1, t.units.ly, t.locale)} · {sys.planets.length}{" "}
                {t.plural(sys.planets.length, t.planets)}
              </span>
            </div>
          </div>
        )}
      </div>
    );
  }

  const sys = selected != null ? systems[selected] : null;
  const shown = [...new Set([planet, planetHover].filter((i): i is number => i != null))];
  return (
    <div className="labels">
      {sys &&
        shown.map((i) => {
          const p = sys.planets[i];
          if (!p) return null;
          return (
            <div key={p.name} className="l3d label label--planet" data-l={`planet:${i}`}>
              <span>{p.name}</span>
            </div>
          );
        })}
    </div>
  );
}

export function LabelProjector() {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const els = document.querySelectorAll<HTMLElement>("[data-l]");
    if (!els.length) return;
    const { positions } = useAtlas.getState();
    els.forEach((el) => {
      const [kind, payload] = el.dataset.l!.split(":");
      if (kind === "fixed") {
        const [x, y, z] = payload.split(",").map(Number);
        v.set(x, y, z);
      } else if (kind === "star") {
        v.fromArray(positions, Number(payload) * 3);
      } else {
        const p = livePlanets[Number(payload)];
        if (!p) return;
        v.set(p.x, p.y + p.size + 0.5, p.z);
      }
      v.project(camera);
      const visible = v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2;
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.style.visibility = visible ? "visible" : "hidden";
    });
  });
  return null;
}
