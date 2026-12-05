"use client";

import { create } from "zustand";
import { galaxyPosition, isHabitable } from "./astro";
import { DICTS, rememberLang, type Lang } from "./i18n";
import type { StarSystem } from "./types";

export type View = "galaxy" | "system";

export interface Filters {
  habitable: boolean;
  near: boolean;
  year: number;
}

interface AtlasState {
  systems: StarSystem[];
  positions: Float32Array;
  firstYear: Int16Array;
  maxYear: number;
  started: boolean;
  /** null until the browser language is detected on the client */
  lang: Lang | null;
  view: View;
  hovered: number | null;
  selected: number | null;
  returnFrom: number | null;
  planet: number | null;
  planetHover: number | null;
  pendingPlanet: number | null;
  fade: boolean;
  timeScale: number;
  filters: Filters;
  load: (systems: StarSystem[]) => void;
  start: () => void;
  setLang: (lang: Lang) => void;
  hover: (i: number | null) => void;
  select: (i: number, planet?: number | null) => void;
  enterSystem: () => void;
  back: () => void;
  focusPlanet: (i: number | null) => void;
  hoverPlanet: (i: number | null) => void;
  setFade: (v: boolean) => void;
  setTimeScale: (v: number) => void;
  setFilters: (f: Partial<Filters>) => void;
}

export const useAtlas = create<AtlasState>((set, get) => ({
  systems: [],
  positions: new Float32Array(),
  firstYear: new Int16Array(),
  maxYear: 2026,
  started: false,
  lang: null,
  view: "galaxy",
  hovered: null,
  selected: null,
  returnFrom: null,
  planet: null,
  planetHover: null,
  pendingPlanet: null,
  fade: false,
  timeScale: 3,
  filters: { habitable: false, near: false, year: 2026 },

  load: (systems) => {
    const positions = new Float32Array(systems.length * 3);
    const firstYear = new Int16Array(systems.length);
    let maxYear = 1992;
    systems.forEach((s, i) => {
      positions.set(galaxyPosition(s), i * 3);
      firstYear[i] = Math.min(...s.planets.map((p) => p.year));
      maxYear = Math.max(maxYear, ...s.planets.map((p) => p.year));
    });
    set({ systems, positions, firstYear, maxYear, filters: { ...get().filters, year: maxYear } });
  },
  start: () => set({ started: true }),
  setLang: (lang) => {
    rememberLang(lang);
    applyLang(lang);
    set({ lang });
  },
  hover: (hovered) => set({ hovered }),
  select: (selected, planet = null) => {
    const { view } = get();
    if (view === "system") {
      // jump straight between systems
      set({ fade: true });
      setTimeout(() => set({ selected, planet, pendingPlanet: null, fade: false }), 450);
      return;
    }
    set({ selected, planet: null, pendingPlanet: planet });
  },
  enterSystem: () => {
    const { pendingPlanet } = get();
    set({ view: "system", planet: pendingPlanet, pendingPlanet: null, hovered: null, planetHover: null });
  },
  back: () => set({ view: "galaxy", planet: null, returnFrom: get().selected, selected: null }),
  focusPlanet: (planet) => set({ planet }),
  hoverPlanet: (planetHover) => set({ planetHover }),
  setFade: (fade) => set({ fade }),
  setTimeScale: (timeScale) => set({ timeScale }),
  setFilters: (f) => set({ filters: { ...get().filters, ...f } }),
}));

export function systemMatches(s: StarSystem, firstYear: number, f: Filters) {
  if (firstYear > f.year) return false;
  if (f.near && s.dist > 100) return false;
  if (f.habitable && !s.planets.some(isHabitable)) return false;
  return true;
}

/** Live planet positions written by the system scene, read by the camera. */
export const livePlanets: { x: number; y: number; z: number; size: number }[] = [];

/** Reflect the language in <html lang> and the tab title. */
export function applyLang(lang: Lang) {
  document.documentElement.lang = lang;
  document.title = DICTS[lang].title;
}
