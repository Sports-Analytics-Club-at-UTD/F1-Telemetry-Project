"use client";

import { MOCK_PROFILE, TOTAL_LAPS } from "@/data/performance/data";

/* ==================== Build Laps ==================== */
export function buildLaps(code: string) {
  const p = MOCK_PROFILE[code];
  return Array.from({ length: TOTAL_LAPS }, (_, i) => {
    const ms = p.base + (Math.random() - 0.48) * p.variance;
    const sec = Math.round(ms) / 1000;
    const m = Math.floor(sec / 60);
    const s = (sec % 60).toFixed(3).padStart(6, "0");
    return { lap: i + 1, ms, time: `${m}:${s}` };
  });
}
