import type { Planet, StarSystem } from "./types";

type N = number | null;
type PlanetRow = [string, N, N, N, N, N, N, N, number, number];
type SystemRow = [string, number, number, number, N, N, string | null, PlanetRow[]];
interface CompactCatalog {
  v: 1;
  methods: string[];
  systems: SystemRow[];
}

/** Expands the compact tuple catalogue written by scripts/build-data.mjs. */
export function decodeCatalog(data: CompactCatalog): StarSystem[] {
  if (data.v !== 1) throw new Error(`Unknown catalogue version ${data.v}`);
  return data.systems.map(([name, ra, dec, dist, teff, srad, spec, rows]) => ({
    name,
    ra,
    dec,
    dist,
    teff,
    srad,
    spec,
    planets: rows.map(
      ([pname, rade, mass, per, a, ecc, eqt, insol, year, m]): Planet => ({
        name: pname,
        rade,
        mass,
        per,
        a,
        ecc,
        eqt,
        insol,
        year,
        method: data.methods[m],
      }),
    ),
  }));
}
