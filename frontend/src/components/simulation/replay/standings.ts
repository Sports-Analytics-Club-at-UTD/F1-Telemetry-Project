import type { DriverTelemetry, SessionInfo, TelemetryFrame } from "@/lib/telemetry";
import { FASTEST_LAP_PLAUSIBLE_MAX_S, FASTEST_LAP_PLAUSIBLE_MIN_S } from "@/data/simulation/leaderboard";

export type Row = [string, DriverTelemetry];

/* ==================== Format Lap Time ==================== */
export function formatLapTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, "0")}`;
}

/* ==================== Format Race Clock ==================== */
export function formatRaceClock(seconds: number): string {
  const t = Math.max(0, Math.floor(seconds));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
}

/* ==================== Format Race Result Time ==================== */
function formatRaceResultTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toFixed(3).padStart(6, "0")}`;
  return `${m}:${s.toFixed(3).padStart(6, "0")}`;
}

/* ==================== Fastest Lap ==================== */
function isPlausibleFastestLap(fl: { time_seconds?: number } | null | undefined): boolean {
  const t = fl?.time_seconds;
  return (
    typeof t === "number" && Number.isFinite(t) && t >= FASTEST_LAP_PLAUSIBLE_MIN_S && t <= FASTEST_LAP_PLAUSIBLE_MAX_S
  );
}

export function pickDisplayFastestLap(
  frameFl: SessionInfo["fastest_lap"],
  sessionFl: SessionInfo["fastest_lap"],
): SessionInfo["fastest_lap"] {
  if (isPlausibleFastestLap(frameFl ?? undefined)) return frameFl;
  if (isPlausibleFastestLap(sessionFl ?? undefined)) return sessionFl;
  return null;
}

/* ==================== Standing Rows ==================== */
export function standingRows(frame: TelemetryFrame | null, gridMode: boolean): Row[] {
  if (!frame) return [];
  const byPos = Object.entries(frame.drivers).sort((a, b) => {
    const pa = a[1].position ?? Number.MAX_SAFE_INTEGER;
    const pb = b[1].position ?? Number.MAX_SAFE_INTEGER;
    return pa !== pb ? pa - pb : a[0].localeCompare(b[0]);
  });
  if (!gridMode) return byPos;
  return [...byPos]
    .sort((a, b) => {
      const ga = typeof a[1].grid_position === "number" ? a[1].grid_position : Number.MAX_SAFE_INTEGER;
      const gb = typeof b[1].grid_position === "number" ? b[1].grid_position : Number.MAX_SAFE_INTEGER;
      return ga !== gb ? ga - gb : a[0].localeCompare(b[0]);
    })
    .map(([code, d], i) => [code, { ...d, position: i + 1, lap: 1, finished: false, out: false, pitting: false }]);
}

/* ==================== Gap In Seconds ==================== */
function gapSeconds(metres: number, me: DriverTelemetry, predictive: boolean) {
  return predictive ? metres / 52 : metres / Math.max((me.speed ?? 0) / 3.6, 25);
}

function formatGap(sec: number): string {
  if (sec > 0 && sec < 0.001) return "+0.001";
  if (sec < 600) return `+${sec.toFixed(3)}`;
  return `+${(sec / 60).toFixed(1)}m`;
}

/* ==================== Interval Label ==================== */
export function intervalLabel(rows: Row[], index: number, predictive: boolean): string {
  if (index === 0) return "Interval";
  const ahead = rows[index - 1][1];
  const me = rows[index][1];
  const laps = (ahead.lap ?? 0) - (me.lap ?? 0);
  if (laps !== 0) return laps >= 1 ? `+${laps} LAP${laps > 1 ? "S" : ""}` : "—";
  let gapM =
    ahead.gap_to_leader_m != null && me.gap_to_leader_m != null
      ? Math.max(0, me.gap_to_leader_m - ahead.gap_to_leader_m)
      : Math.abs((ahead.dist ?? 0) - (me.dist ?? 0));
  if (gapM < 0.5) gapM = Math.abs((ahead.dist ?? 0) - (me.dist ?? 0));
  return formatGap(gapSeconds(gapM, me, predictive));
}

/* ==================== Gap To Leader Label ==================== */
export function leaderGapLabel(rows: Row[], index: number, predictive: boolean): string {
  if (index === 0) return "Leader";
  const lead = rows[0][1];
  const me = rows[index][1];
  const laps = (lead.lap ?? 0) - (me.lap ?? 0);
  if (laps >= 1) return `+${laps} LAP${laps > 1 ? "S" : ""}`;
  const gapM = me.gap_to_leader_m ?? Math.abs((lead.dist ?? 0) - (me.dist ?? 0));
  return formatGap(gapSeconds(gapM, me, predictive));
}

/* ==================== Result Labels ==================== */
export function resultLabels(rows: Row[]): Map<string, string> | null {
  const lead = rows[0]?.[1];
  if (!lead?.finished || typeof lead.finish_time_seconds !== "number") return null;
  const t0 = lead.finish_time_seconds;
  const out = new Map<string, string>();
  rows.forEach(([code, d], i) => {
    if (i === 0) out.set(code, formatRaceResultTime(t0));
    else if (typeof d.finish_time_seconds === "number")
      out.set(code, `+${Math.max(0, d.finish_time_seconds - t0).toFixed(3)}`);
  });
  return out;
}
