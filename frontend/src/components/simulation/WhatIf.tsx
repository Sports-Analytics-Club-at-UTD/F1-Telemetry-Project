"use client";

import { useEffect, useMemo, useState } from "react";
import { H2, META, PANEL, BORDER } from "@/components/layout";
import type { F1SessionFormRenderProps } from "@/components/simulation/F1ReplayRoot";
import { computeScenarioFromFinishGrid } from "@/lib/whatIfFromSession";
import {
  WHAT_IF_SC_OPTIONS,
  WHAT_IF_STRATEGY_OPTIONS,
  WHAT_IF_TYRE_OPTIONS,
  WHAT_IF_WEATHER_OPTIONS,
  type LeaderboardFinishRow,
  type WhatIfOutcome,
  type WhatIfSafetyCar,
  type WhatIfStrategy,
  type WhatIfTyre,
  type WhatIfWeather,
} from "@/lib/whatIfHistorical";
import { Dropdown } from "@/components/simulation/shared/Dropdown";
import { ClassifiedLeaderboardTable } from "@/components/simulation/shared/ClassifiedLeaderboardTable";
import {
  SESSION_SELECT_CLS,
  WHAT_IF_LOAD_MS,
  WHAT_IF_SCENARIO_ANIM_MS,
  WHAT_IF_SCENARIO_HOLD_MS,
} from "@/data/simulation/constants";
import { interpolateScenarioLeaderboard } from "@/components/simulation/shared/helpers";
import { ScenarioLeaderboardSkeleton } from "@/components/simulation/shared/ScenarioLeaderboardSkeleton";

/* ==================== What If ==================== */
export function WhatIf({ p }: { p: F1SessionFormRenderProps }) {
  const [weather, setWeather] = useState<WhatIfWeather>("heavy_rain");
  const [strategy, setStrategy] = useState<WhatIfStrategy>("aggressive");
  const [tyre, setTyre] = useState<WhatIfTyre>("hard_one_stop");
  const [safetyCar, setSafetyCar] = useState<WhatIfSafetyCar>("single");
  const [running, setRunning] = useState(false);
  const [outcome, setOutcome] = useState<WhatIfOutcome | null>(null);
  const [scenarioAnimProgress, setScenarioAnimProgress] = useState(0);
  const [scenarioLbRunId, setScenarioLbRunId] = useState(0);

  const outcomeActualRows = useMemo((): LeaderboardFinishRow[] | null => {
    if (!outcome) return null;
    return outcome.actualLeaderboard && outcome.actualLeaderboard.length > 0
      ? outcome.actualLeaderboard
      : outcome.actualPodium.map((r) => ({ code: r.code, pos: r.place, name: r.name }));
  }, [outcome]);

  const scenarioAnimatedRows = useMemo((): LeaderboardFinishRow[] => {
    if (!outcome?.scenarioLeaderboard?.length || !outcomeActualRows)
      return outcome?.scenarioLeaderboard ?? [];
    if (scenarioAnimProgress >= 1) return outcome.scenarioLeaderboard;
    return interpolateScenarioLeaderboard(
      outcomeActualRows,
      outcome.scenarioLeaderboard,
      scenarioAnimProgress,
      outcome.scenarioLocked === true,
    );
  }, [outcome, outcomeActualRows, scenarioAnimProgress]);

  useEffect(() => {
    if (!outcome?.scenarioLeaderboard?.length) return;
    let cancelled = false;
    let raf = 0;
    setScenarioAnimProgress(0);
    const t0 = performance.now();
    const totalMs = WHAT_IF_SCENARIO_HOLD_MS + WHAT_IF_SCENARIO_ANIM_MS;
    const step = (now: number) => {
      if (cancelled) return;
      const elapsed = now - t0;
      let prog = 0;
      if (elapsed >= WHAT_IF_SCENARIO_HOLD_MS) {
        prog = Math.min(1, (elapsed - WHAT_IF_SCENARIO_HOLD_MS) / WHAT_IF_SCENARIO_ANIM_MS);
      }
      setScenarioAnimProgress(prog);
      if (elapsed < totalMs) raf = requestAnimationFrame(step);
      else setScenarioAnimProgress(1);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [outcome]);

  const gridReady =
    p.sessionLoaded &&
    !p.localPredictive &&
    !p.isPredictiveSelection &&
    (p.raceFinishLeaderboard?.length ?? 0) >= 3 &&
    !p.raceFinishLoading;

  const resolveOutcome = async (
    w: WhatIfWeather,
    s: WhatIfStrategy,
    t: WhatIfTyre,
    sc: WhatIfSafetyCar,
  ) => {
    setRunning(true);
    setOutcome(null);
    setScenarioAnimProgress(0);
    const grid = p.raceFinishLeaderboard;
    if (!grid || grid.length < 3) {
      await new Promise((r) => setTimeout(r, 200));
      setRunning(false);
      return;
    }
    await new Promise((r) => setTimeout(r, WHAT_IF_LOAD_MS));
    const eventLabel = p.selectedEventName ?? `${p.year} · R${p.roundNum}`;
    const next = computeScenarioFromFinishGrid(grid, eventLabel, p.year, w, s, t, sc, p.roundNum);
    setScenarioAnimProgress(0);
    setOutcome(next);
    setScenarioLbRunId((k) => k + 1);
    setRunning(false);
  };

  const runScenario = () => void resolveOutcome(weather, strategy, tyre, safetyCar);

  return (
    <div className="flex flex-col gap-5">
      <div className={`${PANEL}`}>
        {running && (
          <div className="mb-3 h-[2px] w-full rounded-full bg-f1-steel-15 overflow-hidden">
            <div className="h-full w-1/2 rounded-full bg-f1-slate/80 animate-pulse" />
          </div>
        )}

        <h3 className={`${H2} mb-2`}>What If Scenarios Controls</h3>
        <p className={`${META} text-[13px] mb-3`}>
          Uses the same race session you load above: classified order is read from the last
          telemetry frame, then a small rule-based model re-sorts the field for weather, tyre bias,
          SC density, and strategy. Win shares for the modeled top three are illustrative softmax
          weights, not calibrated odds.
        </p>
        {p.raceFinishLoading && (
          <p className={`${META} text-[13px] mb-3 text-[#a5b4fc]`}>
            <i className="fa-solid fa-circle-notch fa-spin mr-2" />
            Capturing classified order from the last frame…
          </p>
        )}
        {!p.raceFinishLoading &&
          p.sessionLoaded &&
          !p.localPredictive &&
          !p.isPredictiveSelection &&
          !p.raceFinishLeaderboard?.length && (
            <p className={`${META} text-[13px] mb-3 text-[#fde68a]`}>
              Finish order not available yet — try reloading the race session, or ensure the backend
              exposes driver positions on the final frame.
            </p>
          )}
        {!p.sessionLoaded && (
          <p className={`${META} text-[13px] mb-3 text-f1-lav`}>
            Load a historical race session above to enable comparisons.
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          <div>
            <label className="block font-alumni-sans text-[11px] text-f1-lav tracking-[0.6px] uppercase mb-1.5">
              Weather
            </label>
            <Dropdown<WhatIfWeather>
              value={weather}
              onChange={setWeather}
              options={WHAT_IF_WEATHER_OPTIONS}
              className={SESSION_SELECT_CLS}
            />
          </div>
          <div>
            <label className="block font-alumni-sans text-[11px] text-f1-lav tracking-[0.6px] uppercase mb-1.5">
              Race strategy
            </label>
            <Dropdown<WhatIfStrategy>
              value={strategy}
              onChange={setStrategy}
              options={WHAT_IF_STRATEGY_OPTIONS}
              className={SESSION_SELECT_CLS}
            />
          </div>
          <div>
            <label className="block font-alumni-sans text-[11px] text-f1-lav tracking-[0.6px] uppercase mb-1.5">
              Tyre / stint shape
            </label>
            <Dropdown<WhatIfTyre>
              value={tyre}
              onChange={setTyre}
              options={WHAT_IF_TYRE_OPTIONS}
              className={SESSION_SELECT_CLS}
            />
          </div>
          <div>
            <label className="block font-alumni-sans text-[11px] text-f1-lav tracking-[0.6px] uppercase mb-1.5">
              Safety car
            </label>
            <Dropdown<WhatIfSafetyCar>
              value={safetyCar}
              onChange={setSafetyCar}
              options={WHAT_IF_SC_OPTIONS}
              className={SESSION_SELECT_CLS}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => void runScenario()}
          disabled={running || !gridReady}
          className="font-zen-dots text-[12px] text-white px-6 py-2.5 rounded-lg transition-all duration-200 border-none"
          style={{
            background: running || !gridReady ? "var(--color-f1-red-35)" : "var(--color-f1-red)",
            cursor: running || !gridReady ? "not-allowed" : "pointer",
          }}
        >
          {running ? (
            <span className="flex items-center gap-2">
              <i className="fa-solid fa-circle-notch fa-spin" /> Updating comparison…
            </span>
          ) : (
            <span>
              <i className="fa-solid fa-play mr-2" />
              Run comparison
            </span>
          )}
        </button>

        <div className="mt-7" style={{ overflowAnchor: "none" }}>
          {running && gridReady && (p.raceFinishLeaderboard?.length ?? 0) >= 3 && !outcome && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl p-5 border border-f1-steel-20 bg-f1-surface w-full">
                <div className="flex items-center justify-start gap-2 mb-2 text-left">
                  <i className="fa-solid fa-flag-checkered text-f1-lav text-[15px]" />
                  <span className="font-zen-dots text-[14px] text-[#d1d5dc]">
                    Classified Leaderboard
                  </span>
                </div>
                <p className={`${META} text-[13px] mb-1.5 leading-relaxed text-[#c4c8d4]`}>
                  Finish snapshot from the last telemetry frame — unchanged while the model runs.
                </p>
                <p className="font-alumni-sans text-[12px] text-[#64748b] mb-3 leading-snug">
                  PTS uses current F1 race points for positions 1–10 (0 beyond). NO. / TIME as
                  captured from the session.
                </p>
                <ClassifiedLeaderboardTable
                  rows={p.raceFinishLeaderboard as LeaderboardFinishRow[]}
                  variant="actual"
                />
              </div>
              <div className="rounded-xl p-5 border border-f1-steel-20 bg-f1-surface w-full">
                <div className="flex items-center justify-start gap-2 mb-2 text-left">
                  <i className="fa-solid fa-shuffle text-f1-lav text-[15px]" />
                  <span className="font-zen-dots text-[14px] text-[#d1d5dc]">
                    Scenario Leaderboard
                  </span>
                </div>
                <p className={`${META} text-[13px] mb-1.5 leading-relaxed text-[#c4c8d4]`}>
                  Loading — then this table will start matching the left column and animate into the
                  modeled order.
                </p>
                <p className="font-alumni-sans text-[12px] text-[#64748b] mb-3 leading-snug">
                  Typical wait ~{Math.round(WHAT_IF_LOAD_MS / 1000)}s, then the grid matches actual
                  for {Math.round(WHAT_IF_SCENARIO_HOLD_MS / 1000)}s before row swap animation into
                  the scenario order (~
                  {Math.round(WHAT_IF_SCENARIO_ANIM_MS / 1000)}s).
                </p>
                <ScenarioLeaderboardSkeleton rowCount={p.raceFinishLeaderboard?.length ?? 12} />
              </div>
            </div>
          )}

          {outcome &&
            outcomeActualRows &&
            (() => {
              const actualRows = outcomeActualRows;
              const actualPositionByCode = Object.fromEntries(
                actualRows.map((r) => [r.code, r.pos]),
              ) as Record<string, number>;
              return (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="rounded-xl p-5 border border-f1-steel-20 bg-f1-surface w-full">
                      <div className="flex items-center justify-start gap-2 mb-2 text-left">
                        <i className="fa-solid fa-flag-checkered text-f1-lav text-[15px]" />
                        <span className="font-zen-dots text-[14px] text-[#d1d5dc]">
                          Classified Leaderboard
                        </span>
                      </div>
                      {!outcome.scenarioLocked && (
                        <p className={`${META} text-[11px] text-[#64748b] mb-2`}>
                          Last frame snapshot — TIME / LAPS from telemetry.
                        </p>
                      )}
                      <ClassifiedLeaderboardTable rows={actualRows} variant="actual" />
                    </div>

                    <div className="rounded-xl p-5 border border-f1-steel-20 bg-f1-surface w-full">
                      <div className="flex items-center justify-start gap-2 mb-2 text-left">
                        <i className="fa-solid fa-shuffle text-f1-lav text-[15px]" />
                        <span className="font-zen-dots text-[14px] text-[#d1d5dc]">
                          Scenario Leaderboard
                        </span>
                      </div>
                      {!outcome.scenarioLocked && (
                        <p className={`${META} text-[11px] text-[#93c5fd] mb-2`}>
                          Modeled finish — TIME is a synthetic race clock (not the left-column
                          telemetry). LAPS show modeled race distance where applied.
                        </p>
                      )}
                      <ClassifiedLeaderboardTable
                        key={`scenario-lb-${scenarioLbRunId}`}
                        rows={scenarioAnimatedRows}
                        variant="scenario"
                        actualPositionByCode={actualPositionByCode}
                        flipRowAnimation
                        actualLeaderboardForTimeCompare={actualRows}
                      />
                    </div>
                  </div>

                  {outcome.predictedWinPct && outcome.predictedWinPct.length > 0 && (
                    <div>
                      <p className="font-alumni-sans text-[11px] uppercase tracking-wide text-f1-lav mb-2">
                        Modeled top three — win share (scenario conditions)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {outcome.predictedWinPct.map((x, i) => (
                          <div
                            key={x.code}
                            className="rounded-xl border border-f1-steel-20 bg-f1-card px-4 py-3 text-center"
                          >
                            <div className="font-alumni-sans text-[10px] uppercase text-f1-slate mb-1">
                              Model P{i + 1}
                            </div>
                            <div className="font-zen-dots text-[16px] text-white mb-1">
                              {x.code}
                            </div>
                            <div className="font-alumni-sans text-[12px] text-[#cbd5e1] truncate mb-2">
                              {x.name}
                            </div>
                            <div className="font-zen-dots text-[22px] text-[#a5b4fc]">
                              {x.winPct}%
                            </div>
                            <div className="font-alumni-sans text-[10px] text-[#64748b] mt-1">
                              Softmax share vs top 10
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <p className="font-alumni-sans text-[14px] text-[#c4c8d4] leading-relaxed border-l-2 border-f1-steel-35 pl-3">
                    <span className="text-[#d1d5dc]">{outcome.blurb}</span> {outcome.paceNote}
                  </p>

                  <div className="rounded-xl p-5 border border-f1-steel-20 bg-f1-surface w-full">
                    <div className="flex items-center gap-2 mb-3">
                      <i className="fa-solid fa-chart-simple text-f1-lav" />
                      <span className="font-zen-dots text-[12px] text-[#d1d5dc]">
                        Scenario podium — normalized weights
                      </span>
                    </div>
                    <p className={`${META} text-[11px] mb-3`}>
                      Podium probabilities for the modeled P1–P3 order (sum 100%).
                    </p>
                    <ul className="space-y-2">
                      {outcome.predictedPodium.map((row, i) => (
                        <li
                          key={`${row.code}-${i}-det`}
                          className="flex items-baseline justify-between gap-2 font-alumni-sans text-[#e5e7eb]"
                        >
                          <span className="text-f1-lav w-8 shrink-0">P{i + 1}</span>
                          <span className="flex-1 min-w-0 text-[16px]">
                            <span className="text-[#fb923c] font-semibold mr-2">{row.code}</span>
                            {row.name}
                          </span>
                          <span className="shrink-0 text-[#a5b4fc] font-zen-dots text-[13px]">
                            {row.probability}%
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })()}
        </div>

        <div className={BORDER} />
        <p className={`${META} text-[11px] mt-4`}>
          Win-share bars use a softmax over the front of the field; podium % rows renormalize to
          100% for the modeled P1–P3 only.
        </p>
      </div>
    </div>
  );
}
