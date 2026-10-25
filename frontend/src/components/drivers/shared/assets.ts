"use client";

import type { Series } from "@/data/drivers/types";

/* ==================== Get Persona Asset ==================== */
export function getPersonaAsset(series: Series, id: string): string {
  return `/images/driver_personas/${series}/${id}.webp`;
}

/* ==================== Get Moment Asset ==================== */
export function getMomentAsset(id: string): string | null {
  return `/images/driverbios_moments/${id}.jpg`;
}

/* ==================== Persona Backdrop ==================== */
export function personaBackdrop(color: string): string {
  const mix = (pct: number) => `color-mix(in srgb,${color} ${pct}%,var(--color-carbon))`;
  return `radial-gradient(110% 75% at 68% 30%,${mix(46)} 0%,${mix(16)} 46%,var(--color-carbon) 84%)`;
}

/* ==================== Persona Hover Light ==================== */
export function personaHoverLight(color: string): string {
  return `radial-gradient(70% 55% at 66% 32%,color-mix(in srgb,${color} 55%,transparent) 0%,transparent 72%)`;
}
