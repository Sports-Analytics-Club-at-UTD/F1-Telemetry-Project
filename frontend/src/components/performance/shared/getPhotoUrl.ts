"use client";

/* ==================== Get Photo Url ==================== */
export function getPhotoUrl(photoId: string): string | null {
  return `/images/driverbios_photos/${photoId}.jpeg`;
}
