"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { KIND_INFO, classify, departureYear, estimateRadius, fmt, isHabitable, semiMajor } from "@/lib/astro";
import { LANGS, type Dict } from "@/lib/i18n";
import { systemMatches, useAtlas } from "@/lib/store";
import type { Planet, StarSystem } from "@/lib/types";
import { useT } from "@/lib/useT";
import { Labels } from "./Labels";

export function Interface({ loaded }: { loaded: boolean }) {
  const started = useAtlas((s) => s.started);
  const view = useAtlas((s) => s.view);
  const fade = useAtlas((s) => s.fade);
  const langReady = useAtlas((s) => s.lang != null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const st = useAtlas.getState();
      if (st.view === "system" && st.planet != null) st.focusPlanet(null);
      else if (st.view === "system") goBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="ui">
      <Labels />
      <div className={`warp ${fade ? "warp--on" : ""}`} />
      {!started && langReady && <Intro loaded={loaded} />}
      {started && (
        <>
          <TopBar />
          {view === "galaxy" ? <GalaxyControls /> : <SystemPanel />}
          {view === "system" && <PlanetCard />}
          <Hint />
        </>
      )}
    </div>
  );
}

function goBack() {
  useAtlas.getState().setFade(true);
  setTimeout(() => useAtlas.getState().back(), 420);
}

/* ---------------- Language ---------------- */
function LangSwitch({ compact = false }: { compact?: boolean }) {
  const lang = useAtlas((s) => s.lang);
  const setLang = useAtlas((s) => s.setLang);
  const t = useT();
  return (
    <div className={`langs ${compact ? "langs--compact" : ""}`} role="radiogroup" aria-label={t.intro.language}>
      {LANGS.map((l) => (
        <button
          key={l.id}
          role="radio"
          aria-checked={lang === l.id}
          className={lang === l.id ? "on" : ""}
          onClick={() => setLang(l.id)}
        >
          {compact ? l.id.toUpperCase() : l.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Intro ---------------- */
function Intro({ loaded }: { loaded: boolean }) {
  const t = useT();
  const systems = useAtlas((s) => s.systems);
  const planets = useMemo(() => systems.reduce((n, s) => n + s.planets.length, 0), [systems]);
  const [leaving, setLeaving] = useState(false);
  return (
    <section className={`intro ${leaving ? "intro--leave" : ""}`}>
      <p className="eyebrow">{t.intro.eyebrow}</p>
      <h1 className="intro__title">
        EXO<span>ATLAS</span>
      </h1>
      <p className="intro__lead">
        {loaded ? (
          <>
            {t.intro.lead(<Counter to={planets} locale={t.locale} />, <Counter to={systems.length} locale={t.locale} />)}
            <br />
            {t.intro.leadLine2}
          </>
        ) : (
          t.intro.loading
        )}
      </p>
      <div className="intro__actions">
        <LangSwitch />
        <button
          className="btn btn--primary"
          disabled={!loaded}
          onClick={() => {
            setLeaving(true);
            setTimeout(() => useAtlas.getState().start(), 600);
          }}
        >
          {t.intro.start}
        </button>
      </div>
    </section>
  );
}

function Counter({ to, locale }: { to: number; locale: string }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 1600);
      setV(Math.round(to * (1 - Math.pow(1 - k, 4))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <b className="num">{v.toLocaleString(locale)}</b>;
}

/* ---------------- Top bar + search ---------------- */
function TopBar() {
  const view = useAtlas((s) => s.view);
  return (
    <header className="topbar">
      <button className="logo" onClick={() => view === "system" && goBack()}>
        EXO<span>ATLAS</span>
      </button>
      <Search />
      <LangSwitch compact />
    </header>
  );
}

function Search() {
  const t = useT();
  const systems = useAtlas((s) => s.systems);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (needle.length < 2) return [];
    const score = (name: string) => {
      const n = name.toLowerCase();
      if (n === needle) return 0;
      if (n.startsWith(needle + " ")) return 1; // the star's own planets
      if (n.startsWith(needle)) return 2;
      return n.includes(needle) ? 3 : -1;
    };
    const out: { sys: number; planet: number | null; label: string; sub: string; rank: number }[] = [];
    systems.forEach((s, i) => {
      const rs = score(s.name);
      if (rs >= 0)
        out.push({ sys: i, planet: null, label: s.name, sub: `${t.search.star} · ${fmt(s.dist, 1, t.units.ly, t.locale)}`, rank: rs });
      s.planets.forEach((p, j) => {
        const rp = score(p.name);
        if (rp >= 0 && p.name !== s.name)
          out.push({ sys: i, planet: j, label: p.name, sub: t.kinds[classify(p)], rank: rp + 0.5 });
      });
    });
    return out.sort((a, b) => a.rank - b.rank || a.label.localeCompare(b.label)).slice(0, 8);
  }, [q, systems, t]);

  return (
    <div className="search">
      <input
        value={q}
        placeholder={t.search.placeholder}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && results.length > 0 && (
        <ul className="search__list">
          {results.map((r) => (
            <li key={r.label}>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  useAtlas.getState().select(r.sys, r.planet);
                  setQ("");
                  setOpen(false);
                }}
              >
                <span>{r.label}</span>
                <small>{r.sub}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------------- Galaxy controls: filters + timeline ---------------- */
function GalaxyControls() {
  const t = useT();
  const systems = useAtlas((s) => s.systems);
  const firstYear = useAtlas((s) => s.firstYear);
  const filters = useAtlas((s) => s.filters);
  const maxYear = useAtlas((s) => s.maxYear);
  const setFilters = useAtlas((s) => s.setFilters);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<number>(0);

  const stats = useMemo(() => {
    let sys = 0;
    let pl = 0;
    systems.forEach((s, i) => {
      if (!systemMatches(s, firstYear[i], filters)) return;
      sys++;
      pl += s.planets.filter((p) => p.year <= filters.year && (!filters.habitable || isHabitable(p))).length;
    });
    return { sys, pl };
  }, [systems, firstYear, filters]);

  useEffect(() => {
    if (!playing) return;
    let y = filters.year >= maxYear ? 1992 : filters.year;
    setFilters({ year: y });
    timer.current = window.setInterval(() => {
      y += 1;
      setFilters({ year: y });
      if (y >= maxYear) setPlaying(false);
    }, 420);
    return () => clearInterval(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  return (
    <>
      <aside className="stats">
        <div>
          <b className="num">{stats.pl.toLocaleString(t.locale)}</b>
          <span>{t.plural(stats.pl, t.planets)}</span>
        </div>
        <div>
          <b className="num">{stats.sys.toLocaleString(t.locale)}</b>
          <span>{t.plural(stats.sys, t.systems)}</span>
        </div>
      </aside>

      {filters.year < maxYear && <div className="bigyear num">{filters.year}</div>}

      <footer className="dock">
        <div className="chips">
          <button
            className={`chip ${filters.habitable ? "chip--on chip--hab" : ""}`}
            onClick={() => setFilters({ habitable: !filters.habitable })}
          >
            <i /> {t.filters.habitable}
          </button>
          <button className={`chip ${filters.near ? "chip--on" : ""}`} onClick={() => setFilters({ near: !filters.near })}>
            <i /> {t.filters.near}
          </button>
        </div>
        <div className="timeline">
          <button className="play" onClick={() => setPlaying((p) => !p)} aria-label={t.filters.history}>
            {playing ? "❚❚" : "▶"}
          </button>
          <span className="num">1992</span>
          <input
            type="range"
            min={1992}
            max={maxYear}
            value={filters.year}
            aria-label={t.filters.history}
            onChange={(e) => {
              setPlaying(false);
              setFilters({ year: Number(e.target.value) });
            }}
          />
          <span className="num">{filters.year}</span>
        </div>
      </footer>
    </>
  );
}

/* ---------------- System panel ---------------- */
function SystemPanel() {
  const t = useT();
  const systems = useAtlas((s) => s.systems);
  const selected = useAtlas((s) => s.selected);
  const planet = useAtlas((s) => s.planet);
  const timeScale = useAtlas((s) => s.timeScale);
  const sys = selected != null ? systems[selected] : null;
  if (!sys) return null;
  return (
    <aside className="panel panel--system" key={sys.name}>
      <button className="back" onClick={goBack}>
        {t.system.back}
      </button>
      <p className="eyebrow">{t.system.eyebrow}</p>
      <h2>{sys.name}</h2>
      <dl className="facts">
        <div>
          <dt>{t.system.distance}</dt>
          <dd>{fmt(sys.dist, 1, t.units.ly, t.locale)}</dd>
        </div>
        <div>
          <dt>{t.system.star}</dt>
          <dd>{starDescription(sys, t)}</dd>
        </div>
      </dl>
      <p className="lightnote">{t.system.light(t.departure(departureYear(sys.dist)))}</p>
      <ul className="planet-list">
        {sys.planets.map((p, i) => (
          <li key={p.name}>
            <button className={planet === i ? "active" : ""} onClick={() => useAtlas.getState().focusPlanet(i)}>
              <i className={`dot dot--${classify(p)}`} />
              <span>{p.name}</span>
              {isHabitable(p) && <em className="badge">{t.system.maybeHabitable}</em>}
            </button>
          </li>
        ))}
      </ul>
      <label className="speed">
        <span>{t.system.speed}</span>
        <input
          type="range"
          min={0}
          max={20}
          step={0.5}
          value={timeScale}
          onChange={(e) => useAtlas.getState().setTimeScale(Number(e.target.value))}
        />
      </label>
    </aside>
  );
}

function starDescription(s: StarSystem, t: Dict) {
  const temp = s.teff;
  if (!temp) return s.spec ?? t.system.noData;
  const cls =
    temp > 10000 ? "B" : temp > 7500 ? "A" : temp > 6000 ? "F" : temp > 5200 ? "G" : temp > 3700 ? "K" : "M";
  // luminosity class I–IV (or a large radius) means an evolved star, not a dwarf
  const giant = /(^|[^V])I{1,3}(?!V)|IV/.test(s.spec ?? "") || (s.srad ?? 0) > 4;
  const name = giant ? t.giant[cls] ?? `${t.dwarf[cls]} (${t.giantFallback})` : t.dwarf[cls];
  return `${s.spec ?? cls + t.system.classSuffix} · ${name} · ${fmt(temp, 0, "K", t.locale)}`;
}

/* ---------------- Planet card ---------------- */
function PlanetCard() {
  const t = useT();
  const systems = useAtlas((s) => s.systems);
  const selected = useAtlas((s) => s.selected);
  const idx = useAtlas((s) => s.planet);
  const p: Planet | undefined = selected != null && idx != null ? systems[selected]?.planets[idx] : undefined;
  if (!p) return null;
  const kind = classify(p);
  const r = estimateRadius(p);
  const hab = isHabitable(p);
  const earthPx = 26;
  const planetPx = Math.min(150, earthPx * r);
  const u = t.units;
  const L = t.locale;
  return (
    <section className="panel panel--planet" key={p.name}>
      <button className="close" onClick={() => useAtlas.getState().focusPlanet(null)} aria-label={t.planet.close}>
        ×
      </button>
      <p className="eyebrow" style={{ color: KIND_INFO[kind].atmo }}>
        {t.kinds[kind]}
      </p>
      <h2>{p.name}</h2>
      {hab && <p className="habnote">{t.planet.habNote}</p>}

      <div className="compare">
        <div>
          <span className="ball ball--earth" style={{ width: earthPx, height: earthPx }} />
          <small>{t.planet.earth}</small>
        </div>
        <div>
          <span className={`ball dot--${kind}`} style={{ width: planetPx, height: planetPx }} />
          <small>{p.rade ? `${fmt(r, 2, "", L)} ${u.earthR}` : `≈ ${fmt(r, 1, "", L)} ${u.earthR} (${t.planet.estimate})`}</small>
        </div>
      </div>

      <dl className="facts facts--grid">
        <div>
          <dt>{t.planet.mass}</dt>
          <dd>{fmt(p.mass, 2, u.earthM, L)}</dd>
        </div>
        <div>
          <dt>{t.planet.year}</dt>
          <dd>{p.per ? (p.per < 2 ? fmt(p.per * 24, 1, u.hours, L) : fmt(p.per, 1, u.days, L)) : "—"}</dd>
        </div>
        <div>
          <dt>{t.planet.toStar}</dt>
          <dd>{fmt(semiMajor(p), 3, u.au, L)}</dd>
        </div>
        <div>
          <dt>{t.planet.temperature}</dt>
          <dd>{p.eqt ? fmt(p.eqt - 273, 0, "°C", L) : "—"}</dd>
        </div>
        <div>
          <dt>{t.planet.eccentricity}</dt>
          <dd>{fmt(p.ecc, 3, "", L)}</dd>
        </div>
        <div>
          <dt>{t.planet.discovered}</dt>
          <dd>{p.year}</dd>
        </div>
      </dl>
      <p className="method">{t.methods[p.method] ?? p.method}</p>
    </section>
  );
}

function Hint() {
  const t = useT();
  const view = useAtlas((s) => s.view);
  return <p className="hint">{view === "galaxy" ? t.hint.galaxy : t.hint.system}</p>;
}
