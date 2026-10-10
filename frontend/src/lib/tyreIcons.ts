const COMPOUNDS = ["soft", "medium", "hard", "intermediate", "wet"] as const;

/* ==================== Compound Index ==================== */
function compoundIndex(compound?: string, tyre?: number | null): number {
  if (typeof tyre === "number" && Number.isInteger(tyre) && tyre >= 0 && tyre < COMPOUNDS.length)
    return tyre;
  const normalized = compound?.trim().toLowerCase() ?? "";
  if (normalized.includes("inter")) return 3;
  if (normalized.includes("wet")) return 4;
  if (normalized.includes("hard") || normalized === "c1" || normalized === "c2") return 2;
  if (normalized.includes("medium") || normalized === "c3") return 1;
  if (normalized.includes("soft") || normalized === "c4" || normalized === "c5") return 0;
  return -1;
}

/* ==================== Compound Letter ==================== */
export function compoundLetter(compound?: string, tyre?: number | null): string {
  const index = compoundIndex(compound, tyre);
  return index < 0 ? "–" : COMPOUNDS[index][0].toUpperCase();
}

/* ==================== Tyre Icon Src ==================== */
export function tyreIconSrc(compound?: string, tyre?: number | null): string | null {
  const index = compoundIndex(compound, tyre);
  return index < 0 ? null : `/images/tyres/${COMPOUNDS[index]}.png`;
}
