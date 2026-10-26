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
  if (typeof leader.finish_time_seconds === "number" && Number.isFinite(leader.finish_time_seconds)) {
    return leader.finish_time_seconds;
  }
  return parseFinishClockToSeconds(leader.timeDisplay);
}

/* ==================== What If Scenario Total Time Display ==================== */
export function whatIfScenarioTotalTimeDisplay(row: LeaderboardFinishRow, leaderFinishSec: number | null): string {
  if (typeof row.finish_time_seconds === "number" && Number.isFinite(row.finish_time_seconds)) {
    if (row.pos === 1 || leaderFinishSec == null) return formatFinishClockSeconds(row.finish_time_seconds) ?? "—";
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
    (
      {
        VER: 1.2,
        HAM: 1.0,
        ALO: 0.8,
        NOR: 0.6,
        GAS: 0.5,
        OCO: 0.4,
        RUS: 0.4,
        LEC: 0.3,
        SAI: 0.3,
        PER: -0.4,
      } as Record<string, number>
    )[code] ?? 0
  );
}

/* ==================== Scenario Notes ==================== */
function scenarioNotes(
  weather: WhatIfWeather,
  strategy: WhatIfStrategy,
  tyre: WhatIfTyre,
  safetyCar: WhatIfSafetyCar,
): string[] {
  const notes: string[] = [];
  if (weather === "heavy_rain")
    notes.push("Heavy rain rewards the strongest wet-weather drivers and mixes up the order.");
  if (weather === "light_rain") notes.push("Light rain gives the best wet-weather drivers a small edge.");
  if (safetyCar === "multiple")
    notes.push("Several safety cars bunch the field up again and again, so gaps disappear.");
  if (safetyCar === "single")
    notes.push("A safety car erases the gaps once, giving cars further back a chance to attack.");
  if (strategy === "aggressive")
    notes.push("Aggressive calls let the midfield try undercuts. Some work and some cost time.");
  if (strategy === "conservative")
    notes.push("Conservative calls keep everyone where they are, with few gains or losses.");
  if (tyre === "soft_two_stop") notes.push("A soft two-stop favours the fastest cars at the front.");
  if (tyre === "hard_one_stop")
    notes.push("A hard one-stop helps the midfield keep track position against the cars that stop twice.");
  return notes;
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
  const swing = (salt: string, code: string) => (stableNoise(`${scenarioKey}:${salt}:${code}`) - 0.5) * 2;

  const scored = actualLeaderboard.map((row) => {
    const rain =
      weather === "heavy_rain"
        ? rainSkill(row.code) * 2.5 + swing("rain", row.code) * 2.5
        : weather === "light_rain"
          ? rainSkill(row.code) * 1.2 + swing("rain", row.code) * 1.2
          : 0;
    const plan =
      strategy === "aggressive"
        ? swing("plan", row.code) * 2 + (row.pos >= 4 && row.pos <= 12 ? 0.6 : 0)
        : strategy === "conservative"
          ? swing("plan", row.code) * 0.3
          : 0;
    const tyres =
      tyre === "soft_two_stop"
        ? row.pos <= 6
          ? 0.9
          : 0
        : tyre === "hard_one_stop"
          ? row.pos >= 7 && row.pos <= 15
            ? 1.4
            : row.pos <= 3
              ? -0.5
              : 0
          : 0;
    const neutralised =
      safetyCar === "multiple" ? swing("sc", row.code) * 3.5 : safetyCar === "single" ? swing("sc", row.code) * 2 : 0;
    return { row, score: -row.pos + rain + plan + tyres + neutralised };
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
      actualTime + (row.pos - pos) * 1.15 + (0.5 - stableNoise(`${scenarioKey}:time:${row.code}`)) * 1.4,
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
  const weights = predictedTop.map(({ score }) => Math.exp((score - (predictedTop[0]?.score ?? 0)) / 2.4));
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

  const notes = scenarioNotes(weather, strategy, tyre, safetyCar);

  return {
    actualPodium,
    actualLeaderboard,
    scenarioLeaderboard,
    predictedWinPct,
    predictedPodium,
    scenarioLocked: false,
    blurb: notes.length
      ? `${eventLabel} with ${notes.length} condition${notes.length > 1 ? "s" : ""} changed from the real race.`
      : `${eventLabel} under the real conditions. Change something above to see a different result.`,
    paceNote: notes.length ? notes.join(" ") : "No condition changed, so the result matches the real race.",
  };
}
