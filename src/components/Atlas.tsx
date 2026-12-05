"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { detectLang } from "@/lib/i18n";
import { applyLang, useAtlas } from "@/lib/store";
import { decodeCatalog } from "@/lib/catalog";
import { Interface } from "./Interface";

const loadScene = () => import("./Scene");
const Scene = dynamic(loadScene, { ssr: false });

export function Atlas() {
  const load = useAtlas((s) => s.load);
  const loaded = useAtlas((s) => s.systems.length > 0);

  useEffect(() => {
    const lang = detectLang();
    applyLang(lang);
    useAtlas.setState({ lang });
  }, []);

  useEffect(() => {
    // fetch the 3D engine chunk in parallel with the catalogue instead of after it
    void loadScene();
    fetch("/data/systems.json")
      .then((r) => r.json())
      .then((data) => load(decodeCatalog(data)))
      .catch((e) => console.error("Failed to load systems", e));
  }, [load]);

  return (
    <main className="atlas">
      {loaded && <Scene />}
      <Interface loaded={loaded} />
    </main>
  );
}
