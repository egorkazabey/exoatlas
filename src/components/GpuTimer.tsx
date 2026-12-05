"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";

/**
 * Dev profiler, enabled with `?perf` in the URL. Wraps each whole frame
 * (scene + post-processing) in an EXT_disjoint_timer_query_webgl2 query and
 * publishes a rolling GPU-time average on window.__exoPerf.
 */
export function GpuTimer() {
  const gl = useThree((s) => s.gl);
  const state = useMemo(() => {
    const ctx = gl.getContext() as WebGL2RenderingContext;
    const ext = ctx.getExtension("EXT_disjoint_timer_query_webgl2");
    return { ctx, ext, pending: [] as WebGLQuery[], samples: [] as number[], active: null as WebGLQuery | null };
  }, [gl]);

  useEffect(() => {
    if (!state.ext) console.warn("[perf] EXT_disjoint_timer_query_webgl2 unavailable");
  }, [state]);

  // runs before everything else in the frame
  useFrame(() => {
    const { ctx, ext } = state;
    if (!ext) return;
    // collect finished queries
    while (state.pending.length) {
      const q = state.pending[0];
      if (!ctx.getQueryParameter(q, ctx.QUERY_RESULT_AVAILABLE)) break;
      state.pending.shift();
      if (!ctx.getParameter(ext.GPU_DISJOINT_EXT)) {
        state.samples.push(ctx.getQueryParameter(q, ctx.QUERY_RESULT) / 1e6);
        if (state.samples.length > 120) state.samples.shift();
      }
      ctx.deleteQuery(q);
    }
    const q = ctx.createQuery();
    if (!q) return;
    ctx.beginQuery(ext.TIME_ELAPSED_EXT, q);
    state.active = q;
  }, -1000);

  // runs after the post-processing composer (priority 1) has rendered
  useFrame(() => {
    const { ctx, ext, active } = state;
    if (!ext || !active) return;
    ctx.endQuery(ext.TIME_ELAPSED_EXT);
    state.pending.push(active);
    state.active = null;
    const s = [...state.samples].sort((a, b) => a - b);
    (window as unknown as { __exoPerf: unknown }).__exoPerf = {
      gpuMsAvg: +(s.reduce((a, b) => a + b, 0) / Math.max(1, s.length)).toFixed(2),
      gpuMsP95: +(s[Math.floor(s.length * 0.95)] ?? 0).toFixed(2),
      samples: s.length,
      pixelRatio: gl.getPixelRatio(),
    };
  }, 1000);

  return null;
}
