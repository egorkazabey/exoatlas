# EXOATLAS

**🔭 Živá ukázka: [exoatlas.vercel.app](https://exoatlas.vercel.app)** · [Čeština](#čeština) · [Русский](#русский)

> Interaktivní 3D atlas všech potvrzených exoplanet · Интерактивный 3D-атлас всех подтверждённых экзопланет

---

## Čeština

**Interaktivní atlas exoplanet.** 3D mapa všech potvrzených exoplanet (≈ 6 400 planet u ≈ 4 800 hvězd)
postavená na skutečných datech z [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/).
Každý bod je skutečná hvězda ve svém směru na obloze. Kliknutím na hvězdu spustíte filmový přelet
do její soustavy, kde planety obíhají po skutečných drahách a jsou vykresleny procedurálními shadery.

### Funkce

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

### Výkon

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

### Technologie

Next.js (App Router) · TypeScript · React Three Fiber · drei · three.js · GLSL · GSAP · Zustand ·
@react-three/postprocessing

### Architektura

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

### Spuštění

```bash
npm install
npm run data   # (volitelné) znovu stáhnout katalog z NASA
npm run dev
```

Data: NASA Exoplanet Archive, tabulka Planetary Systems Composite Parameters (`pscomppars`).

---

## Русский

**Интерактивный атлас экзопланет.** 
3D-карта всех подтверждённых экзопланет (≈6 400 планет у ≈4 800 звёзд) по реальным данным
[NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/). Каждая точка — настоящая
звезда в своём направлении на небе. Клик по звезде запускает кинематографичный перелёт в её систему,
где планеты вращаются по реальным орбитам и отрисованы процедурными шейдерами.

### Возможности

- **Галактика из 4 800 звёзд в одном draw call** — `THREE.Points` + собственный GLSL-шейдер
  (цвет по температуре звезды через приближение чёрного тела, мерцание, дифракционные лучи, подсветка).
- **Реальные координаты**: прямое восхождение и склонение → 3D, расстояние сжато логарифмически,
  чтобы на одной карте поместились и 4 св. года, и 28 000.
- **Перелёт в систему**: GSAP-таймлайн камеры + «варп»-вспышка, обратный путь — выезд из звезды.
- **Процедурные планеты**: один шейдер на simplex-noise/fbm рисует 7 типов миров — лавовые,
  каменистые, землеподобные с облаками и полярными шапками, ледяные, нептуны, газовые гиганты
  со штормами, горячие юпитеры. Тип выводится из радиуса, массы и температуры.
- **Орбиты по данным**: большая полуось, эксцентриситет (звезда в фокусе эллипса), скорость растёт у периастра.
- **Зона обитаемости** считается из светимости звезды (L = R²·(T/5772)⁴) и показывается кольцом.
- **Фильтры и машина времени**: «в зоне обитаемости», «ближе 100 св. лет», ползунок года
  с проигрыванием истории открытий с 1992 года.
- **Поиск** по 11 000+ названий с ранжированием (точное → префикс → вхождение).
- **Три языка — русский, английский, чешский**: выбор на стартовом экране и переключатель в шапке,
  автоопределение по всему списку языков браузера (`navigator.languages`: первый поддерживаемый,
  sk→cs, be/kk→ru, иначе английский), ссылка с `?lang=cs`, запоминание ручного выбора в `localStorage`,
  без мелькания неверного языка при загрузке, правильные формы множественного
  числа (1 / 2–4 / 5+), локальные форматы чисел.
- Постобработка: bloom, виньетка, плёночное зерно.

### Производительность

Замеры в dev-сборке, MacBook, retina (dpr 2):

| Сцена | До | После |
|---|---|---|
| Галактика | 27 FPS, худший кадр 51 мс | 60 FPS, 18 мс |
| Крупный план планеты | ~25 FPS | 52–60 FPS |

Что сделано:

- **Небо запекается в cubemap.** Туманность — около 15 вызовов simplex-noise на пиксель; вместо
  расчёта каждый кадр она один раз рендерится `CubeCamera` в текстуру 768² (half-float),
  а дальше небо — одна выборка `textureCube`.
- **Адаптивное разрешение**: свой регулятор раз в 2 секунды смотрит средний FPS и меняет pixel ratio
  шагом 0.25 (от 1 до dpr устройства) с гистерезисом 45–57 FPS. Первые 3 секунды
  (компиляция шейдеров) игнорируются, чтобы не уронить качество навсегда.
- **Ноль аллокаций в кадровом цикле**: временные векторы переиспользуются, позиции планет пишутся в
  существующие объекты — меньше работы для GC и нет рывков.
- **Hover без лишних raycast-ов**: у звёздного поля нет R3F-обработчиков (иначе R3F перебирает все
  4 840 точек на *каждое* событие мыши — на мышах 1000 Гц это сотни миллисекунд в секунду). Выбор
  делается вручную в `useFrame`: не чаще раза за кадр и только если сдвинулся курсор или камера.
- **Галактика не размонтируется** при входе в систему — возврат без пересборки геометрии.
- **Компактный каталог**: кортежи вместо объектов — 1,4 МБ → 0,66 МБ, ~22 % меньше по сети, парсинг в 1,5 раза быстрее.
- **GPU-профайлер** `?perf`: замеряет время кадра через `EXT_disjoint_timer_query_webgl2`
  (результат в `window.__exoPerf`). Показал, что дороже всего bloom (~60 % кадра), а сами 4 840 звёзд — ~0,3 мс.
- **Параллельная загрузка**: каталог (≈250 КБ brotli) предзагружается из HTML через `ReactDOM.preload`,
  а чанк с three.js начинает качаться сразу, а не после данных.

### Стек

Next.js (App Router) · TypeScript · React Three Fiber · drei · three.js · GLSL · GSAP · Zustand ·
@react-three/postprocessing

### Архитектура

```
scripts/build-data.mjs      NASA TAP API → компактный public/data/systems.json (группировка по звёздам)
src/lib/astro.ts            вся «физика»: координаты, цвет звезды, классификация, раскладка орбит, HZ
src/lib/store.ts            Zustand: состояние вида, выбор, фильтры, язык
src/lib/i18n.tsx            словари ru / en / cs, плюрализация, автоопределение языка
src/shaders/                GLSL: звёздное поле, туманность, поверхность звезды, корона, планеты
src/components/Galaxy.tsx   звёздное поле + выбор лучом с угловой метрикой
src/components/SystemView   звезда, орбиты, зона обитаемости, планеты
src/components/CameraDirector.tsx   все переходы камеры
src/components/Labels.tsx   DOM-подписи, проецируемые из 3D каждый кадр (без отдельных React-root)
src/components/Interface.tsx        интро, поиск, фильтры, панели
```

Интересные решения:

- **Состояние кадра мутируется вне React.** Uniforms и позиции планет обновляются в `useFrame`,
  React перерисовывает только UI. Позиции планет кладутся в общий буфер `livePlanets`,
  из которого их читает камера (следование за планетой) и подписи.
- **Подписи — обычный DOM**, а не `<Html>` из drei: один проектор в render loop двигает
  элементы через `transform`. Это убрало создание React-root на каждую подпись и гонки при размонтировании.
- **Выбор звезды** — по угловому расстоянию до луча (`distanceToRay / distance`), иначе далёкие
  звёзды «перебивали» близкие, а порог raycaster масштабируется с дистанцией камеры.

### Запуск

```bash
npm install
npm run data   # (опционально) заново скачать каталог NASA
npm run dev
```

### Идеи для развития

- Сюжетный «тур» на скролле по вехам открытий (51 Pegasi b, TRAPPIST-1, Proxima b).
- Эмбиент-звук, зависящий от типа звезды.
- Учёт `prefers-reduced-motion` и упрощённый режим для слабых телефонов.
- Галактические координаты вместо экваториальных, чтобы плоскость Млечного Пути была горизонтальной.

Данные: NASA Exoplanet Archive, таблица Planetary Systems Composite Parameters (`pscomppars`).
