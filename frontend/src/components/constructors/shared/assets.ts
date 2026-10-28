/* ==================== Get Logo Url ==================== */
export function getLogoUrl(teamId: string): string | null {
  if (!teamId) return null;
  return `/images/constructor_logos/${teamId}logowhite.avif`;
}

/* ==================== Get Car Url ==================== */
export function getCarUrl(teamId: string): string | null {
  if (!teamId) return null;
  return `/images/constructor_logos/${teamId}carright.avif`;
}

/* ==================== Get Car HD Url ==================== */
export function getCarHdUrl(teamId: string): string | null {
  if (!teamId) return null;
  return `/images/constructor_logos/${teamId}carright-hd.webp`;
}
