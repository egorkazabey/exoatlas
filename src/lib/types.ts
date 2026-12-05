export interface Planet {
  name: string;
  rade: number | null; // Earth radii
  mass: number | null; // Earth masses
  per: number | null; // orbital period, days
  a: number | null; // semi-major axis, AU
  ecc: number | null;
  eqt: number | null; // equilibrium temperature, K
  insol: number | null; // insolation, Earth = 1
  year: number;
  method: string;
}

export interface StarSystem {
  name: string;
  ra: number;
  dec: number;
  dist: number; // light years
  teff: number | null; // K
  srad: number | null; // solar radii
  spec: string | null;
  planets: Planet[];
}

export type PlanetKind =
  | "lava"
  | "rocky"
  | "ocean"
  | "ice"
  | "neptune"
  | "hotjupiter"
  | "jupiter";
