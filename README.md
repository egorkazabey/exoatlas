# EXOATLAS

**🔭 Živá ukázka: [exoatlas.vercel.app](https://exoatlas.vercel.app)**

**Interaktivní atlas exoplanet.** 3D mapa všech potvrzených exoplanet (≈ 6 400 planet u ≈ 4 800 hvězd)
postavená na skutečných datech z [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/).
Každý bod je skutečná hvězda ve svém směru na obloze. Kliknutím na hvězdu spustíte filmový přelet
do její soustavy, kde planety obíhají po skutečných drahách a jsou vykresleny procedurálními shadery.

## Funkce

- **Galaxie 4 800 hvězd v jediném draw callu** — `THREE.Points` + vlastní GLSL shader
  (barva podle teploty hvězdy přes aproximaci černého tělesa, třpyt, difrakční paprsky, zvýraznění).
- **Skutečné souřadnice**: rektascenze a deklinace → 3D, vzdálenost logaritmicky stlačená, aby se na jednu
  mapu vešly hvězdy ve vzdálenosti 4 i 28 000 světelných let.
- **Přelet do soustavy**: časová osa kamery v GSAP + „warp“ záblesk, cesta zpět vyjíždí z hvězdy.
- **Procedurální planety**: jeden shader na simplex noise / fbm kreslí 7 typů světů — lávové, kamenné,
  podobné Zemi s mraky a polárními čepičkami, ledové, neptuny, plynné obry s bouřemi a horké jupitery.
  Typ se odvozuje z poloměru, hmotnosti a teploty.
- **Dráhy podle dat**: velká poloosa, výstřednost (hvězda v ohnisku elipsy), rychlost roste u periastra.
- **Obyvatelná zóna** se počítá ze zářivého výkonu hvězdy (L = R²·(T/5772)⁴) a zobrazuje se jako prstenec.
- **Filtry a stroj času**: „v obyvatelné zóně“, „do 100 sv. let“ a posuvník roku, který přehraje
  historii objevů od roku 1992.
- **Vyhledávání** v 11 000+ názvech s řazením (přesná shoda → předpona → výskyt).
- **Tři jazyky — čeština, angličtina, ruština**: volba na úvodní obrazovce i přepínač v záhlaví,
  automatická detekce podle seznamu jazyků prohlížeče (`navigator.languages`; slovenština → čeština),
  odkaz s `?lang=cs`, zapamatování volby, správné tvary množného čísla (1 / 2–4 / 5+)
  a místní formát čísel.
- Postprocessing: bloom, viněta, filmové zrno.

## Výkon

Měřeno v dev buildu, MacBook (Apple M4), retina (dpr 2):

| Scéna | Před | Po |
|---|---|---|
| Galaxie | 27 FPS, nejhorší snímek 51 ms | 60 FPS, 18 ms |
| Detail planety | ~25 FPS | 52–60 FPS |

- **Obloha zapečená do cubemapy.** Mlhovina stojí ~15 volání simplex noise na pixel; místo výpočtu
  v každém snímku se jednou vykreslí `CubeCamera` do textury 768² a obloha je pak jediné čtení `textureCube`.
- **Adaptivní rozlišení**: vlastní regulátor každé 2 s měří průměrné FPS a mění pixel ratio
  po krocích 0,25 s hysterezí 45–57 FPS; první 3 s (kompilace shaderů) ignoruje.
- **Žádné alokace ve smyčce snímků** — dočasné vektory se znovu používají, méně práce pro GC.
- **Hover bez zbytečných raycastů**: hvězdné pole nemá R3F handlery (jinak by R3F procházel všech
  4 840 bodů při *každé* události myši). Výběr probíhá ručně v `useFrame` nejvýše jednou za snímek
  a jen když se pohne kurzor nebo kamera.
- **Galaxie se neodpojuje** při vstupu do soustavy — návrat bez přestavby geometrie.
- **Kompaktní katalog**: n-tice místo objektů — 1,4 MB → 0,66 MB, ~22 % méně přes síť, parsování 1,5× rychlejší.
- **GPU profiler** `?perf`: měří čas snímku přes `EXT_disjoint_timer_query_webgl2`
  (výsledek ve `window.__exoPerf`). Ukázal, že nejdražší je bloom (~60 % snímku), zatímco samotných
  4 840 hvězd stojí ~0,3 ms.
- **Paralelní načítání**: katalog se přednačítá z HTML přes `ReactDOM.preload` a chunk s three.js
  se stahuje hned, ne až po datech.

## Technologie

Next.js (App Router) · TypeScript · React Three Fiber · drei · three.js · GLSL · GSAP · Zustand ·
@react-three/postprocessing

## Architektura

```
scripts/build-data.mjs      NASA TAP API → kompaktní public/data/systems.json
src/lib/astro.ts            „fyzika“: souřadnice, barva hvězdy, klasifikace planet, dráhy, obyvatelná zóna
src/lib/catalog.ts          dekódování kompaktního katalogu
src/lib/store.ts            Zustand: pohled, výběr, filtry, jazyk
src/lib/i18n.tsx            slovníky cs / en / ru, množné číslo, detekce jazyka
src/shaders/                GLSL: hvězdné pole, mlhovina, povrch hvězdy, koróna, planety
src/components/Galaxy.tsx   hvězdné pole + výběr paprskem podle úhlové vzdálenosti
src/components/SystemView   hvězda, dráhy, obyvatelná zóna, planety
src/components/CameraDirector.tsx   všechny přechody kamery
src/components/Labels.tsx   DOM popisky promítané z 3D v každém snímku
src/components/Interface.tsx        úvod, vyhledávání, filtry, panely
```

## Spuštění

```bash
npm install
npm run data   # (volitelné) znovu stáhnout katalog z NASA
npm run dev
```

## Nápady na další rozvoj

- Příběhová „prohlídka“ při scrollování po milnících objevů (51 Pegasi b, TRAPPIST-1, Proxima b).
- Ambientní zvuk podle typu hvězdy.
- Podpora `prefers-reduced-motion` a zjednodušený režim pro slabší telefony.
- Galaktické souřadnice místo rovníkových, aby rovina Mléčné dráhy byla vodorovná.

Data: NASA Exoplanet Archive, tabulka Planetary Systems Composite Parameters (`pscomppars`).
