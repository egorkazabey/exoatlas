// Fetches the NASA Exoplanet Archive composite table and writes a compact
// systems file for the client: public/data/systems.json
// Usage: node scripts/build-data.mjs [optional-local-raw.json]
import { readFile, writeFile, mkdir } from "node:fs/promises";

const COLUMNS = [
  "pl_name", "hostname", "ra", "dec", "sy_dist", "pl_rade", "pl_bmasse",
  "pl_orbper", "pl_orbsmax", "pl_orbeccen", "pl_eqt", "pl_insol",
  "disc_year", "discoverymethod", "st_teff", "st_rad", "st_spectype",
];
const URL =
  "https://exoplanetarchive.ipac.caltech.edu/TAP/sync?format=json&query=" +
  encodeURIComponent(`select ${COLUMNS.join(",")} from pscomppars`);

const round = (v, d = 3) => (v == null ? null : Number(v.toFixed(d)));

async function load() {
  const local = process.argv[2];
  if (local) return JSON.parse(await readFile(local, "utf8"));
  const res = await fetch(URL);
  if (!res.ok) throw new Error(`NASA archive responded ${res.status}`);
  return res.json();
}

const rows = await load();
const systems = new Map();

for (const r of rows) {
  if (r.ra == null || r.dec == null || r.sy_dist == null) continue;
  let s = systems.get(r.hostname);
  if (!s) {
    s = {
      name: r.hostname,
      ra: round(r.ra, 4),
      dec: round(r.dec, 4),
      dist: round(r.sy_dist * 3.26156, 1), // parsecs -> light years
      teff: round(r.st_teff, 0),
      srad: round(r.st_rad, 3),
      spec: r.st_spectype,
      planets: [],
    };
    systems.set(r.hostname, s);
  }
  s.planets.push({
    name: r.pl_name,
    rade: round(r.pl_rade, 2),
    mass: round(r.pl_bmasse, 2),
    per: round(r.pl_orbper, 3),
    a: round(r.pl_orbsmax, 4),
    ecc: round(r.pl_orbeccen, 3),
    eqt: round(r.pl_eqt, 0),
    insol: round(r.pl_insol, 3),
    year: r.disc_year,
    method: r.discoverymethod,
  });
}

const out = [...systems.values()]
  .map((s) => ({ ...s, planets: s.planets.sort((a, b) => (a.a ?? 0) - (b.a ?? 0)) }))
  .sort((a, b) => a.dist - b.dist);

// Compact tuple format: ~55% smaller raw, ~17% smaller over brotli, faster to parse.
// Decoded on the client by src/lib/catalog.ts.
const methods = [...new Set(out.flatMap((s) => s.planets.map((p) => p.method)))];
const compact = {
  v: 1,
  methods,
  systems: out.map((s) => [
    s.name, s.ra, s.dec, s.dist, s.teff, s.srad, s.spec,
    s.planets.map((p) => [p.name, p.rade, p.mass, p.per, p.a, p.ecc, p.eqt, p.insol, p.year, methods.indexOf(p.method)]),
  ]),
};

await mkdir("public/data", { recursive: true });
await writeFile("public/data/systems.json", JSON.stringify(compact));
console.log(`${out.length} systems, ${out.reduce((n, s) => n + s.planets.length, 0)} planets`);
