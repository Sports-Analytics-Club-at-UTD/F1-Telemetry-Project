import { formatFinishClockSeconds, parseFinishClockToSeconds } from "./raceLeaderboardDisplay";
import type {
  LeaderboardFinishRow,
  WhatIfOutcome,
  WhatIfSafetyCar,
  WhatIfStrategy,
  WhatIfTyre,
  WhatIfWeather,
} from "./whatIfHistorical";

/* ==================== Get Leader Finish Seconds From Grid ==================== */
export function getLeaderFinishSecondsFromGrid(rows: LeaderboardFinishRow[]): number | null {
  const leader = rows.find((row) => row.pos === 1) ?? rows[0];
  if (!leader) return null;
  if (
    typeof leader.finish_time_seconds === "number" &&
    Number.isFinite(leader.finish_time_seconds)
  ) {
    return leader.finish_time_seconds;
  }
  return parseFinishClockToSeconds(leader.timeDisplay);
}

/* ==================== What If Scenario Total Time Display ==================== */
export function whatIfScenarioTotalTimeDisplay(
  row: LeaderboardFinishRow,
  leaderFinishSec: number | null,
): string {
  if (typeof row.finish_time_seconds === "number" && Number.isFinite(row.finish_time_seconds)) {
    if (row.pos === 1 || leaderFinishSec == null)
      return formatFinishClockSeconds(row.finish_time_seconds) ?? "—";
    return `+${Math.max(0, row.finish_time_seconds - leaderFinishSec).toFixed(3)}s`;
  }
  return row.timeDisplay ?? "—";
}

/* ==================== Stable Noise ==================== */
function stableNoise(key: string): number {
  let value = 2166136261;
  for (let index = 0; index < key.length; index += 1) {
    value ^= key.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  return (value >>> 0) / 0xffffffff;
}

/* ==================== Rain Skill ==================== */
function rainSkill(code: string): number {
  return (
    ({ VER: 1.2, HAM: 0.9, NOR: 0.6, GAS: 0.4, ALO: 0.3 } as Record<string, number>)[code] ?? 0
  );
}

/* ==================== Compute Scenario From Finish Grid ==================== */
export function computeScenarioFromFinishGrid(
  grid: LeaderboardFinishRow[],
  eventLabel: string,
  year: number,
  weather: WhatIfWeather,
  strategy: WhatIfStrategy,
  tyre: WhatIfTyre,
  safetyCar: WhatIfSafetyCar,
  roundNum: number,
): WhatIfOutcome {
  const actualLeaderboard = [...grid]
    .filter((row) => Number.isFinite(row.pos) && row.pos > 0)
    .sort((a, b) => a.pos - b.pos);
  const leaderFinishSec = getLeaderFinishSecondsFromGrid(actualLeaderboard) ?? 5400;
  const scenarioKey = `${eventLabel}:${year}:${roundNum}:${weather}:${strategy}:${tyre}:${safetyCar}`;

  const scored = actualLeaderboard.map((row) => {
    const noise = stableNoise(`${scenarioKey}:${row.code}`) - 0.5;
    const rain =
      weather === "heavy_rain"
        ? rainSkill(row.code)
        : weather === "light_rain"
          ? rainSkill(row.code) * 0.45
          : 0;
    const paceBias =
      strategy === "aggressive"
        ? row.pos <= 10
          ? 0.32
          : -0.05
        : strategy === "conservative"
          ? -0.08
          : 0.08;
    const tyreBias =
      tyre === "soft_two_stop"
        ? row.pos <= 10
          ? 0.2
          : 0.05
        : tyre === "hard_one_stop"
          ? row.pos > 5
            ? 0.16
            : -0.08
          : 0.06;
    const safetyBias =
      safetyCar === "multiple" ? noise * 1.3 : safetyCar === "single" ? noise * 0.75 : noise * 0.2;
    return { row, score: -row.pos + rain + paceBias + tyreBias + safetyBias };
  });
  scored.sort((a, b) => b.score - a.score);

  const scenarioLeaderboard = scored.map(({ row, score }, index) => {
    const pos = index + 1;
    const actualTime =
      typeof row.finish_time_seconds === "number" && Number.isFinite(row.finish_time_seconds)
        ? row.finish_time_seconds
        : leaderFinishSec + Math.max(0, row.pos - 1) * 1.45;
    const modeledTime = Math.max(
      0,
      actualTime +
        (row.pos - pos) * 1.15 +
        (0.5 - stableNoise(`${scenarioKey}:time:${row.code}`)) * 1.4,
    );
    return {
      ...row,
      pos,
      finish_time_seconds: modeledTime,
      timeDisplay:
        pos === 1
          ? formatFinishClockSeconds(modeledTime)
          : `+${Math.max(0, modeledTime - leaderFinishSec).toFixed(3)}s`,
      slotPct: Math.max(1, Math.min(99, Math.round(100 / (1 + Math.exp(-(score + 5) / 2))))),
    };
  });

  const predictedTop = scored.slice(0, 10);
  const weights = predictedTop.map(({ score }) =>
    Math.exp((score - (predictedTop[0]?.score ?? 0)) / 2.4),
  );
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0) || 1;
  const predictedWinPct = predictedTop.slice(0, 3).map(({ row }, index) => ({
    code: row.code,
    name: row.name || row.code,
    winPct: Math.max(1, Math.round(((weights[index] ?? 0) / totalWeight) * 100)),
  }));
  const podiumRows = scenarioLeaderboard.slice(0, 3);
  const podiumWeights = podiumRows.map((_, index) => 1 / (index + 1));
  const podiumWeightTotal = podiumWeights.reduce((sum, weight) => sum + weight, 0) || 1;
  const predictedPodium = podiumRows.map((row, index) => ({
    code: row.code,
    name: row.name || row.code,
    probability: Math.round((podiumWeights[index] / podiumWeightTotal) * 100),
  }));
  const actualPodium = actualLeaderboard.slice(0, 3).map((row, index) => ({
    code: row.code,
    place: index + 1,
    name: row.name || row.code,
  }));

  return {
    actualPodium,
    actualLeaderboard,
    scenarioLeaderboard,
    predictedWinPct,
    predictedPodium,
    scenarioLocked: false,
    blurb: `${eventLabel}: the modeled order responds to ${weather.replace("_", " ")} conditions and the selected race plan.`,
    paceNote:
      "This is a deterministic, rule-based comparison of the loaded finish order, not a calibrated forecast.",
  };
}
