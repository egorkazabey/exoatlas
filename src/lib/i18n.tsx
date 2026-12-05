import type { ReactNode } from "react";
import type { PlanetKind } from "./types";

export type Lang = "ru" | "en" | "cs";
export const LANGS: { id: Lang; label: string }[] = [
  { id: "ru", label: "Русский" },
  { id: "en", label: "English" },
  { id: "cs", label: "Čeština" },
];

type StarClass = "B" | "A" | "F" | "G" | "K" | "M";

export interface Dict {
  locale: string;
  title: string;
  plural: (n: number, forms: [string, string, string]) => string;
  intro: {
    eyebrow: string;
    loading: string;
    lead: (planets: ReactNode, stars: ReactNode) => ReactNode;
    leadLine2: string;
    start: string;
    language: string;
  };
  units: { ly: string; days: string; hours: string; au: string; earthR: string; earthM: string };
  search: { placeholder: string; star: string };
  planets: [string, string, string];
  systems: [string, string, string];
  filters: { habitable: string; near: string; history: string };
  system: {
    back: string;
    eyebrow: string;
    distance: string;
    star: string;
    light: (when: string) => string;
    maybeHabitable: string;
    speed: string;
    noData: string;
    classSuffix: string;
  };
  planet: {
    close: string;
    habNote: string;
    earth: string;
    estimate: string;
    mass: string;
    year: string;
    toStar: string;
    temperature: string;
    eccentricity: string;
    discovered: string;
  };
  labels: { sun: string };
  hint: { galaxy: string; system: string };
  departure: (year: number) => string;
  kinds: Record<PlanetKind, string>;
  methods: Record<string, string>;
  dwarf: Record<StarClass, string>;
  giant: Partial<Record<StarClass, string>>;
  giantFallback: string;
}

const ruPlural = (n: number, [one, few, many]: [string, string, string]) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};

const ru: Dict = {
  locale: "ru-RU",
  title: "Exoatlas — интерактивный атлас экзопланет",
  plural: ruPlural,
  intro: {
    eyebrow: "Интерактивный атлас · данные NASA Exoplanet Archive",
    loading: "Загружаем каталог планет…",
    lead: (p, s) => (
      <>
        {p} подтверждённых миров у {s} звёзд.
      </>
    ),
    leadLine2: "Каждая точка — настоящая звезда на своём месте в небе.",
    start: "Отправиться",
    language: "Язык",
  },
  units: { ly: "св. лет", days: "дн.", hours: "ч", au: "а. е.", earthR: "R⊕", earthM: "M⊕" },
  search: { placeholder: "Найти звезду или планету — например, TRAPPIST-1", star: "звезда" },
  planets: ["планета", "планеты", "планет"],
  systems: ["система", "системы", "систем"],
  filters: { habitable: "В зоне обитаемости", near: "Ближе 100 св. лет", history: "История открытий" },
  system: {
    back: "← К галактике",
    eyebrow: "Звёздная система",
    distance: "Расстояние",
    star: "Звезда",
    light: (when) => `Свет, который вы видите от этой звезды, вышел в путь в ${when}`,
    maybeHabitable: "обитаема?",
    speed: "Скорость времени",
    noData: "нет данных",
    classSuffix: "-класс",
  },
  planet: {
    close: "Закрыть",
    habNote: "Находится в зоне, где на поверхности может существовать жидкая вода",
    earth: "Земля",
    estimate: "оценка",
    mass: "Масса",
    year: "Год длится",
    toStar: "До звезды",
    temperature: "Температура",
    eccentricity: "Эксцентриситет",
    discovered: "Открыта",
  },
  labels: { sun: "Солнце" },
  hint: {
    galaxy: "Тяните — вращать · колесо — приближать · клик по звезде — полететь",
    system: "Клик по планете — рассмотреть · Esc — назад",
  },
  departure: (y) => (y > 0 ? `${y} году` : `${(-y + 1).toLocaleString("ru-RU")} году до н. э.`),
  kinds: {
    lava: "Лавовый мир",
    rocky: "Каменистая планета",
    ocean: "Землеподобная",
    ice: "Ледяной мир",
    neptune: "Нептуноподобная",
    hotjupiter: "Горячий юпитер",
    jupiter: "Газовый гигант",
  },
  methods: {
    Transit: "Транзитный метод",
    "Radial Velocity": "Метод лучевых скоростей",
    Microlensing: "Гравитационное микролинзирование",
    Imaging: "Прямое наблюдение",
    "Transit Timing Variations": "Вариации времени транзита",
    "Eclipse Timing Variations": "Вариации времени затмений",
    "Pulsar Timing": "Тайминг пульсара",
    "Orbital Brightness Modulation": "Модуляция яркости",
    Astrometry: "Астрометрия",
    "Disk Kinematics": "Кинематика диска",
    "Pulsation Timing Variations": "Вариации пульсаций",
  },
  dwarf: {
    B: "голубая звезда",
    A: "белая звезда",
    F: "жёлто-белая звезда",
    G: "жёлтый карлик, как Солнце",
    K: "оранжевый карлик",
    M: "красный карлик",
  },
  giant: { G: "жёлтый гигант", K: "оранжевый гигант", M: "красный гигант" },
  giantFallback: "гигант",
};

const en: Dict = {
  locale: "en-US",
  title: "Exoatlas — an interactive atlas of exoplanets",
  plural: (n, [one, , many]) => (n === 1 ? one : many),
  intro: {
    eyebrow: "Interactive atlas · NASA Exoplanet Archive data",
    loading: "Loading the planet catalogue…",
    lead: (p, s) => (
      <>
        {p} confirmed worlds around {s} stars.
      </>
    ),
    leadLine2: "Every point is a real star in its true place in the sky.",
    start: "Launch",
    language: "Language",
  },
  units: { ly: "ly", days: "d", hours: "h", au: "AU", earthR: "R⊕", earthM: "M⊕" },
  search: { placeholder: "Find a star or planet — e.g. TRAPPIST-1", star: "star" },
  planets: ["planet", "planets", "planets"],
  systems: ["system", "systems", "systems"],
  filters: { habitable: "In habitable zone", near: "Within 100 ly", history: "Discovery history" },
  system: {
    back: "← Back to galaxy",
    eyebrow: "Star system",
    distance: "Distance",
    star: "Star",
    light: (when) => `The light you see from this star set off in ${when}`,
    maybeHabitable: "habitable?",
    speed: "Time speed",
    noData: "no data",
    classSuffix: "-type",
  },
  planet: {
    close: "Close",
    habNote: "Orbits in the zone where liquid water could exist on the surface",
    earth: "Earth",
    estimate: "estimate",
    mass: "Mass",
    year: "Year length",
    toStar: "Distance to star",
    temperature: "Temperature",
    eccentricity: "Eccentricity",
    discovered: "Discovered",
  },
  labels: { sun: "Sun" },
  hint: {
    galaxy: "Drag to rotate · scroll to zoom · click a star to fly there",
    system: "Click a planet to inspect · Esc to go back",
  },
  departure: (y) => (y > 0 ? `${y}` : `${(-y + 1).toLocaleString("en-US")} BC`),
  kinds: {
    lava: "Lava world",
    rocky: "Rocky planet",
    ocean: "Earth-like",
    ice: "Ice world",
    neptune: "Neptune-like",
    hotjupiter: "Hot Jupiter",
    jupiter: "Gas giant",
  },
  methods: {},
  dwarf: {
    B: "blue star",
    A: "white star",
    F: "yellow-white star",
    G: "yellow dwarf, like the Sun",
    K: "orange dwarf",
    M: "red dwarf",
  },
  giant: { G: "yellow giant", K: "orange giant", M: "red giant" },
  giantFallback: "giant",
};

const cs: Dict = {
  locale: "cs-CZ",
  title: "Exoatlas — interaktivní atlas exoplanet",
  plural: (n, [one, few, many]) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many),
  intro: {
    eyebrow: "Interaktivní atlas · data NASA Exoplanet Archive",
    loading: "Načítáme katalog planet…",
    lead: (p, s) => (
      <>
        {p} potvrzených světů u {s} hvězd.
      </>
    ),
    leadLine2: "Každý bod je skutečná hvězda na svém místě na obloze.",
    start: "Vyrazit",
    language: "Jazyk",
  },
  units: { ly: "sv. let", days: "d", hours: "h", au: "au", earthR: "R⊕", earthM: "M⊕" },
  search: { placeholder: "Najít hvězdu nebo planetu — např. TRAPPIST-1", star: "hvězda" },
  planets: ["planeta", "planety", "planet"],
  systems: ["soustava", "soustavy", "soustav"],
  filters: { habitable: "V obyvatelné zóně", near: "Do 100 sv. let", history: "Historie objevů" },
  system: {
    back: "← Zpět do galaxie",
    eyebrow: "Hvězdná soustava",
    distance: "Vzdálenost",
    star: "Hvězda",
    light: (when) => `Světlo, které z této hvězdy vidíte, se vydalo na cestu v ${when}`,
    maybeHabitable: "obyvatelná?",
    speed: "Rychlost času",
    noData: "bez údajů",
    classSuffix: " třída",
  },
  planet: {
    close: "Zavřít",
    habNote: "Obíhá v zóně, kde by na povrchu mohla existovat kapalná voda",
    earth: "Země",
    estimate: "odhad",
    mass: "Hmotnost",
    year: "Délka roku",
    toStar: "Vzdálenost od hvězdy",
    temperature: "Teplota",
    eccentricity: "Výstřednost",
    discovered: "Objevena",
  },
  labels: { sun: "Slunce" },
  hint: {
    galaxy: "Táhněte — otáčet · kolečko — přiblížit · klik na hvězdu — letět",
    system: "Klik na planetu — prohlédnout · Esc — zpět",
  },
  departure: (y) => (y > 0 ? `roce ${y}` : `roce ${(-y + 1).toLocaleString("cs-CZ")} př. n. l.`),
  kinds: {
    lava: "Lávový svět",
    rocky: "Kamenná planeta",
    ocean: "Podobná Zemi",
    ice: "Ledový svět",
    neptune: "Podobná Neptunu",
    hotjupiter: "Horký Jupiter",
    jupiter: "Plynný obr",
  },
  methods: {
    Transit: "Tranzitní metoda",
    "Radial Velocity": "Metoda radiálních rychlostí",
    Microlensing: "Gravitační mikročočkování",
    Imaging: "Přímé zobrazení",
    "Transit Timing Variations": "Variace časování tranzitů",
    "Eclipse Timing Variations": "Variace časování zákrytů",
    "Pulsar Timing": "Časování pulzaru",
    "Orbital Brightness Modulation": "Modulace jasnosti",
    Astrometry: "Astrometrie",
    "Disk Kinematics": "Kinematika disku",
    "Pulsation Timing Variations": "Variace pulzací",
  },
  dwarf: {
    B: "modrá hvězda",
    A: "bílá hvězda",
    F: "žlutobílá hvězda",
    G: "žlutý trpaslík, jako Slunce",
    K: "oranžový trpaslík",
    M: "červený trpaslík",
  },
  giant: { G: "žlutý obr", K: "oranžový obr", M: "červený obr" },
  giantFallback: "obr",
};

export const DICTS: Record<Lang, Dict> = { ru, en, cs };

const STORAGE_KEY = "exoatlas-lang";

/** Browser languages mapped onto the ones the atlas speaks. */
const LANG_MAP: Record<string, Lang> = {
  ru: "ru",
  be: "ru", // Belarusian
  kk: "ru", // Kazakh
  cs: "cs",
  sk: "cs", // Slovak readers understand Czech well
  en: "en",
};

/**
 * Picks the interface language: a ?lang= link parameter, then an explicit earlier
 * choice, otherwise the
 * first of the visitor's preferred browser languages (navigator.languages, in
 * their order) that we support, otherwise English.
 */
export function detectLang(): Lang {
  if (typeof window === "undefined") return "en";
  const forced = new URLSearchParams(location.search).get("lang");
  if (forced === "ru" || forced === "en" || forced === "cs") return forced;
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === "ru" || saved === "en" || saved === "cs") return saved;
  const prefs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const tag of prefs) {
    const hit = LANG_MAP[tag.toLowerCase().split("-")[0]];
    if (hit) return hit;
  }
  return "en";
}

export function rememberLang(lang: Lang) {
  localStorage.setItem(STORAGE_KEY, lang);
}
