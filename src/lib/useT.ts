"use client";

import { DICTS } from "./i18n";
import { useAtlas } from "./store";

export function useT() {
  return DICTS[useAtlas((s) => s.lang) ?? "en"];
}
