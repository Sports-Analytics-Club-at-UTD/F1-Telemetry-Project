"use client";

/* ==================== Get Photo Asset ==================== */
export function getPhotoAsset(id: string): string | null {
  return `/images/driverbios_photos/${id}.jpeg`;
}

/* ==================== Get Moment Asset ==================== */
export function getMomentAsset(id: string): string | null {
  return `/images/driverbios_moments/${id}.jpg`;
}
