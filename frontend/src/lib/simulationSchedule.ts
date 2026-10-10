import { API_BASE_URL } from "./api";

export type SimulationRoundInfo = {
  round_number: number;
  event_name: string;
  date: string;
  country?: string;
  type?: string;
};

/* ==================== Simulation Years Descending ==================== */
export function simulationYearsDescending(): number[] {
  const currentYear = new Date().getFullYear();
  return Array.from({ length: currentYear - 1950 + 1 }, (_, index) => currentYear - index);
}

export async function fetchSeasonRoundsForYear(year: number): Promise<SimulationRoundInfo[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/simulation/sessions/${year}`);
    if (!response.ok) return [];
    const payload = (await response.json()) as { rounds?: SimulationRoundInfo[] };
    return Array.isArray(payload.rounds) ? payload.rounds : [];
  } catch {
    return [];
  }
}

/* ==================== Format Session Date Label ==================== */
export function formatSessionDateLabel(date: string): string {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

/* ==================== Is Event Date In Future ==================== */
export function isEventDateInFuture(date: string): boolean {
  const parsed = new Date(`${date.slice(0, 10)}T23:59:59Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.getTime() > Date.now();
}
