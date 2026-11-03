/* ==================== Timing Colours ==================== */
// Broadcast timing colours, purple session best, green personal best, yellow otherwise
export const PURPLE = "#a855f7";
export const GREEN = "#22c55e";
export const YELLOW = "#eab308";
export const PIT_BLUE = "#3b82f6";

/* ==================== Flag Colours ==================== */
export const FLAG_COLOR: Record<string, string> = {
  GREEN: "#22c55e",
  CLEAR: "#22c55e",
  YELLOW: "#eab308",
  "DOUBLE YELLOW": "#eab308",
  SC: "#eab308",
  VSC: "#eab308",
  RED: "var(--color-red)",
  BLUE: "#3b82f6",
  CHEQUERED: "var(--color-paper)",
  "BLACK AND WHITE": "var(--color-paper)",
};

/* ==================== Compound Colours ==================== */
export const COMPOUND_COLOR: Record<string, string> = {
  SOFT: "#ef4444",
  MEDIUM: "#eab308",
  HARD: "#e5e7eb",
  INTERMEDIATE: "#22c55e",
  WET: "#3b82f6",
};

/* ==================== Format Gap ==================== */
export function formatGap(seconds?: number | null): string {
  if (seconds == null || !Number.isFinite(seconds)) return "—";
  return `${seconds < 0 ? "−" : "+"}${Math.abs(seconds).toFixed(3)}`;
}

/* ==================== Format Clock ==================== */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/* ==================== Time Ago ==================== */
// Relative to the session clock being followed, so a replay reads as if it were live
export function timeAgo(iso: string, now: number): string {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return `${h} h ${m % 60} min ago`;
}

/* ==================== Clock Time ==================== */
export function clockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

/* ==================== Timing Colour ==================== */
export function timingColor(
  value: number | null | undefined,
  sessionBest: number | null,
  personalBest: number | null | undefined,
) {
  if (value == null) return "var(--color-mute)";
  if (sessionBest != null && value <= sessionBest + 1e-6) return PURPLE;
  if (personalBest != null && value <= personalBest + 1e-6) return GREEN;
  return YELLOW;
}

/* ==================== Format Lap ==================== */
export function formatLap(seconds?: number | null): string {
  if (seconds == null || !Number.isFinite(seconds)) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m > 0 ? `${m}:${s.toFixed(3).padStart(6, "0")}` : s.toFixed(3);
}

/* ==================== Live Delays ==================== */
// Seconds the live picture runs behind, at least 10 so cars move smoothly
export const DELAYS_S = [10, 15, 20, 30];
