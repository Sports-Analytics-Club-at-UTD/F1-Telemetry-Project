import type { WeekendSession } from "./api";

export type SessionStatus = "upcoming" | "live" | "finished";

/* ==================== Session Lengths ==================== */
const DURATION_MIN: Record<string, number> = { FP1: 60, FP2: 60, FP3: 60, SQ: 45, S: 45, Q: 60, R: 120 };

/* ==================== Session Status ==================== */
export function sessionStatus(session: WeekendSession, now: number): SessionStatus {
  const start = Date.parse(session.start_utc);
  const end = start + (DURATION_MIN[session.key] ?? 60) * 60_000;
  if (now < start) return "upcoming";
  return now < end ? "live" : "finished";
}

/* ==================== Format Duration ==================== */
export function formatDuration(duration: number): string {
  const ms = Math.max(0, duration);
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s` : `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/* ==================== Countdown ==================== */
export function countdown(toUtc: string, now: number): string {
  return formatDuration(Date.parse(toUtc) - now);
}

/* ==================== Local Time Label ==================== */
export function sessionTimeLabel(startUtc: string): { day: string; time: string } {
  const date = new Date(startUtc);
  return {
    day: new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" }).format(date),
    time: new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(date),
  };
}

/* ==================== Short Session Label ==================== */
export const SESSION_SHORT: Record<string, string> = {
  FP1: "FP1",
  FP2: "FP2",
  FP3: "FP3",
  SQ: "Sprint Quali",
  S: "Sprint",
  Q: "Qualifying",
  R: "Race",
};
