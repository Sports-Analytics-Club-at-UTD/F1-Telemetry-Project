"use client";

import {
  getLeaderFinishSecondsFromGrid,
  whatIfScenarioTotalTimeDisplay,
} from "@/lib/whatIfFromSession";
import { parseFinishClockToSeconds } from "@/lib/raceLeaderboardDisplay";
import type { LeaderboardFinishRow } from "@/lib/whatIfHistorical";
import { F1_RACE_POINTS, SCENARIO_ROW_FLIP_MS } from "@/data/simulation/constants";

export { SCENARIO_ROW_FLIP_MS };

/* ==================== Ease In Out Cubic ==================== */
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/* ==================== Interpolate Scenario Leaderboard ==================== */
export function interpolateScenarioLeaderboard(
  actualRows: LeaderboardFinishRow[],
  scenarioFinal: LeaderboardFinishRow[],
  tRaw: number,
  scenarioLocked?: boolean,
): LeaderboardFinishRow[] {
  const leaderFinishSec = getLeaderFinishSecondsFromGrid(actualRows);
  const t = easeInOutCubic(Math.min(1, Math.max(0, tRaw)));
  const scenByCode = new Map(scenarioFinal.map((r) => [r.code, r]));
  const scenIdx = new Map(scenarioFinal.map((r, i) => [r.code, i]));
  const keyed = actualRows.map((a) => {
    const sf = scenByCode.get(a.code);
    if (!sf) return { code: a.code, sortKey: a.pos, tie: 999 };
    const sortKey = a.pos * (1 - t) + sf.pos * t;
    return { code: a.code, sortKey, tie: scenIdx.get(a.code) ?? 0 };
  });
  keyed.sort((u, v) => (u.sortKey === v.sortKey ? u.tie - v.tie : u.sortKey - v.sortKey));
  return keyed.map((k, i) => {
    const a = actualRows.find((r) => r.code === k.code)!;
    const sf = scenByCode.get(a.code);
    const pos = i + 1;
    const slotPct = t >= 0.9 && sf?.slotPct != null ? sf.slotPct : undefined;
    const scen = scenarioLocked === true ? sf : undefined;
    return {
      ...a,
      pos,
      team: a.team ?? sf?.team,
      name: a.name || sf?.name || a.code,
      timeDisplay:
        scen != null
          ? (scen.timeDisplay ?? whatIfScenarioTotalTimeDisplay(a, leaderFinishSec))
          : whatIfScenarioTotalTimeDisplay(a, leaderFinishSec),
      finish_time_seconds:
        scen != null
          ? typeof scen.finish_time_seconds === "number" &&
            Number.isFinite(scen.finish_time_seconds)
            ? scen.finish_time_seconds
            : scen.finish_time_seconds == null
              ? null
              : a.finish_time_seconds
          : a.finish_time_seconds,
      slotPct,
    };
  });
}

/* ==================== Points For Classified Position ==================== */
export function pointsForClassifiedPosition(pos: number): number {
  if (pos < 1 || pos > F1_RACE_POINTS.length) return 0;
  return F1_RACE_POINTS[pos - 1]!;
}

/* ==================== Fmt Lb Cell ==================== */
export function fmtLbCell(v: string | number | undefined | null): string {
  if (v === undefined || v === null || v === "") return "—";
  return String(v);
}

/* ==================== Leaderboard Finish Seconds ==================== */
export function leaderboardFinishSeconds(r: LeaderboardFinishRow): number | null {
  const raw = r.finish_time_seconds;
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    return raw;
  }
  const fromDisplay = parseFinishClockToSeconds(r.timeDisplay ?? undefined);
  if (fromDisplay != null && Number.isFinite(fromDisplay) && fromDisplay > 0) {
    return fromDisplay;
  }
  return null;
}

/* ==================== Scenario Time Increased Vs Actual ==================== */
export function scenarioTimeIncreasedVsActual(
  scenarioRow: LeaderboardFinishRow,
  actualByCode: Map<string, LeaderboardFinishRow>,
): boolean {
  const act = actualByCode.get(scenarioRow.code);
  if (!act) return false;
  const s = leaderboardFinishSeconds(scenarioRow);
  const a = leaderboardFinishSeconds(act);
  if (s == null) return false;
  if (a == null) return false;
  return s > a + 1e-3;
}
