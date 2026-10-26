"use client";

import { MOCK_PROFILE, TOTAL_LAPS } from "@/data/performance/data";

/* ==================== Seeded Random ==================== */
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ==================== Build Laps ==================== */
export function buildLaps(code: string, race: string) {
  const p = MOCK_PROFILE[code];
  const random = seeded(`${code}:${race}`);
  return Array.from({ length: TOTAL_LAPS }, (_, i) => {
    const ms = p.base + (random() - 0.48) * p.variance;
    const sec = Math.round(ms) / 1000;
    const m = Math.floor(sec / 60);
    const s = (sec % 60).toFixed(3).padStart(6, "0");
    return { lap: i + 1, ms, time: `${m}:${s}` };
  });
}
