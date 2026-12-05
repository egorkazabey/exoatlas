import type { Planet, PlanetKind, StarSystem } from "./types";

const DEG = Math.PI / 180;

/** Galaxy-map scale: real direction, log-compressed distance. */
export function distanceToRadius(ly: number) {
  return 40 * Math.log10(1 + ly / 10);
}

export function galaxyPosition(s: StarSystem): [number, number, number] {
  const r = distanceToRadius(s.dist);
  const ra = s.ra * DEG;
  const dec = s.dec * DEG;
  return [r * Math.cos(dec) * Math.cos(ra), r * Math.sin(dec), -r * Math.cos(dec) * Math.sin(ra)];
}

/** Approximate black-body colour for a star temperature (Tanner Helland). */
export function kelvinToRGB(kelvin: number | null): [number, number, number] {
  const t = Math.min(40000, Math.max(1000, kelvin ?? 5200)) / 100;
  let r: number, g: number, b: number;
  if (t <= 66) {
    r = 255;
    g = 99.47 * Math.log(t) - 161.12;
    b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
  } else {
    r = 329.7 * Math.pow(t - 60, -0.1332);
    g = 288.12 * Math.pow(t - 60, -0.0755);
    b = 255;
  }
  const c = (v: number) => Math.min(255, Math.max(0, v)) / 255;
  return [c(r), c(g), c(b)];
}

export function estimateRadius(p: Planet): number {
  if (p.rade) return p.rade;
  if (p.mass) return Math.min(13, p.mass < 2 ? Math.pow(p.mass, 0.28) : Math.pow(p.mass, 0.55));
  return 1.5;
}

export function semiMajor(p: Planet): number | null {
  if (p.a) return p.a;
  if (p.per) return Math.pow(p.per / 365.25, 2 / 3);
  return null;
}

export function isHabitable(p: Planet): boolean {
  const r = estimateRadius(p);
  if (r > 2.5) return false;
  if (p.insol != null) return p.insol >= 0.25 && p.insol <= 1.6;
  if (p.eqt != null) return p.eqt >= 180 && p.eqt <= 310;
  return false;
}

export function classify(p: Planet): PlanetKind {
  const r = estimateRadius(p);
  const t = p.eqt ?? 400;
  if (r >= 6 || (p.mass ?? 0) >= 60) return t > 1000 ? "hotjupiter" : "jupiter";
  if (r >= 2) return "neptune";
  if (t > 700) return "lava";
  if (t < 180) return "ice";
  if (isHabitable(p)) return "ocean";
  return "rocky";
}

export const KIND_INFO: Record<PlanetKind, { id: number; colors: [string, string, string]; atmo: string }> = {
  lava: { id: 0, colors: ["#1a0b08", "#ff5a1f", "#ffd27a"], atmo: "#ff7b3a" },
  rocky: { id: 1, colors: ["#5a3b28", "#b98458", "#e8c9a0"], atmo: "#e8b98a" },
  ocean: { id: 2, colors: ["#0b2f6b", "#2f7d3a", "#c9b27c"], atmo: "#6fb6ff" },
  ice: { id: 3, colors: ["#9fb8d6", "#e6f1ff", "#5d7ea8"], atmo: "#bfe3ff" },
  neptune: { id: 4, colors: ["#1d3f8f", "#4f8fe0", "#a7d8ff"], atmo: "#7cc4ff" },
  hotjupiter: { id: 5, colors: ["#3a0f0a", "#c2461c", "#ffb35c"], atmo: "#ff8a4a" },
  jupiter: { id: 6, colors: ["#6b4a2e", "#d8b48a", "#f4e6cf"], atmo: "#f0d4ac" },
};

export function starRadiusVisual(s: StarSystem) {
  return Math.min(4, 1.4 + (s.srad ?? 1) * 0.6);
}

export function orbitScale(au: number, starR: number) {
  return starR + 2 + 9 * Math.log10(1 + au * 25);
}

export interface PlanetLayout {
  planet: Planet;
  kind: PlanetKind;
  habitable: boolean;
  orbit: number; // semi-major axis in scene units
  ecc: number;
  size: number;
  speed: number; // rad / s
  phase: number;
  tilt: number;
  seed: number;
}

function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

export function systemLayout(s: StarSystem) {
  const starR = starRadiusVisual(s);
  let prev = starR + 1.2;
  const planets: PlanetLayout[] = s.planets.map((p, i) => {
    const a = semiMajor(p);
    const size = Math.min(2.4, 0.28 + 0.32 * Math.sqrt(estimateRadius(p)));
    let orbit = a != null ? orbitScale(a, starR) : prev + 3;
    orbit = Math.max(orbit, prev + size + 1.4);
    prev = orbit + size;
    const seed = hash(p.name);
    return {
      planet: p,
      kind: classify(p),
      habitable: isHabitable(p),
      orbit,
      ecc: Math.min(0.85, p.ecc ?? 0),
      size,
      speed: 1.6 / Math.sqrt(p.per ?? 10 * (i + 1)),
      phase: seed * Math.PI * 2,
      tilt: (seed - 0.5) * 0.12,
      seed,
    };
  });

  // Conservative habitable zone (Kopparapu-like flux limits)
  const L = Math.pow(s.srad ?? 1, 2) * Math.pow((s.teff ?? 5772) / 5772, 4);
  const hz: [number, number] = [orbitScale(Math.sqrt(L / 1.1), starR), orbitScale(Math.sqrt(L / 0.53), starR)];
  return { starR, planets, hz };
}

export function fmt(n: number | null | undefined, digits = 2, unit = "", locale = "ru-RU") {
  if (n == null) return "—";
  const v =
    Math.abs(n) >= 100
      ? Math.round(n).toLocaleString(locale)
      : n.toLocaleString(locale, { maximumFractionDigits: digits });
  return unit ? `${v} ${unit}` : v;
}

/** Calendar year the light we see today left the star (may be negative = BC). */
export function departureYear(ly: number) {
  return Math.round(new Date().getFullYear() - ly);
}
