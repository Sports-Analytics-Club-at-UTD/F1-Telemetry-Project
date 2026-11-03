"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { MONO_LABEL, PANEL_COPY } from "@/components/layout";
import { StatStrip } from "@/components/shared/StatStrip";
import type { F1SessionFormRenderProps } from "@/components/simulation/F1ReplayRoot";
import { Dropdown } from "@/components/simulation/shared/Dropdown";
import { YEARS } from "@/data/simulation/constants";
import { computeScenarioFromFinishGrid } from "@/lib/whatIfFromSession";
import {
  WHAT_IF_DEFAULT_EXTRAS,
  WHAT_IF_FIRST_LAP_OPTIONS,
  WHAT_IF_OVERTAKING_OPTIONS,
  WHAT_IF_RED_FLAG_OPTIONS,
  WHAT_IF_RELIABILITY_OPTIONS,
  WHAT_IF_SC_OPTIONS,
  WHAT_IF_STRATEGY_OPTIONS,
  WHAT_IF_TRACK_TEMP_OPTIONS,
  WHAT_IF_TYRE_OPTIONS,
  WHAT_IF_WEATHER_OPTIONS,
  type LeaderboardFinishRow,
  type WhatIfExtras,
  type WhatIfOutcome,
  type WhatIfSafetyCar,
  type WhatIfStrategy,
  type WhatIfTyre,
  type WhatIfWeather,
} from "@/lib/whatIfHistorical";

const EASE = "cubic-bezier(0.16,1,0.3,1)";
const ROW_H = 44;
const PREDICT_DELAY_MS = 2200;
const RESHUFFLE_DELAY_MS = 700;

type Phase = 0 | 1 | 2;

/* ==================== What If ==================== */
// Pick the race and every condition, then one click loads the race (if needed) and runs the scenario
export function WhatIf({ p }: { p: F1SessionFormRenderProps }) {
  const [weather, setWeather] = useState<WhatIfWeather>("heavy_rain");
  const [strategy, setStrategy] = useState<WhatIfStrategy>("aggressive");
  const [tyre, setTyre] = useState<WhatIfTyre>("hard_one_stop");
  const [safetyCar, setSafetyCar] = useState<WhatIfSafetyCar>("single");
  const [extras, setExtras] = useState<WhatIfExtras>(WHAT_IF_DEFAULT_EXTRAS);
  const [outcome, setOutcome] = useState<WhatIfOutcome | null>(null);
  const [usedGrid, setUsedGrid] = useState<LeaderboardFinishRow[] | null>(null);
  const [phase, setPhase] = useState<Phase>(0);
  const [runId, setRunId] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const event = p.selectedEventName ?? `${p.year} · Round ${p.roundNum}`;
  const selectionKey = `${p.year}-${p.roundNum}-R`;
  const set =
    <K extends keyof WhatIfExtras>(k: K) =>
    (v: WhatIfExtras[K]) =>
      setExtras((e) => ({ ...e, [k]: v }));

  // Any change to the race or a condition makes the old result stale
  const [inputsKey, setInputsKey] = useState("");
  const key = `${weather}|${strategy}|${tyre}|${safetyCar}|${Object.values(extras).join("|")}|${selectionKey}`;
  if (key !== inputsKey) {
    setInputsKey(key);
    if (outcome) setOutcome(null);
    if (error) setError(null);
  }

  useEffect(() => {
    if (!outcome) return;
    const reveal = setTimeout(() => setPhase(1), PREDICT_DELAY_MS);
    const move = setTimeout(() => setPhase(2), PREDICT_DELAY_MS + RESHUFFLE_DELAY_MS);
    return () => {
      clearTimeout(reveal);
      clearTimeout(move);
    };
  }, [outcome, runId]);

  const simulate = async () => {
    setError(null);
    let rows =
      p.loadedKey === selectionKey ? ((p.raceFinishLeaderboard as LeaderboardFinishRow[] | null) ?? null) : null;
    if (!rows || rows.length < 3) {
      setBusy(true);
      rows = (await p.onLoadSession({ sessionType: "R" })) as LeaderboardFinishRow[] | null;
      setBusy(false);
    }
    if (!rows || rows.length < 3) {
      setError(`Couldn't read a classified result for ${event}.`);
      return;
    }
    setUsedGrid(rows);
    setPhase(0);
    setOutcome(
      computeScenarioFromFinishGrid(rows, event, p.year, weather, strategy, tyre, safetyCar, p.roundNum, extras),
    );
    setRunId((n) => n + 1);
  };

  const status = busy
    ? `Loading ${event} and reading the finishing order…`
    : error
      ? error
      : p.isPredictiveSelection
        ? `${event} hasn't been raced yet. Pick a finished race.`
        : outcome && usedGrid
          ? `${usedGrid.length} classified drivers · ${event}`
          : `Loads ${event} and re-runs it in one go`;

  return (
    <div className="flex flex-col gap-6">
      {/* ==================== Conditions ==================== */}
      <div className="flex flex-col gap-6">
        <div className="flex items-end justify-between gap-6 border-b border-line pb-4">
          <h3 className="font-chakra-petch text-[28px] font-bold uppercase italic leading-none text-paper">
            Change the race
          </h3>
          <p className="max-w-[480px] text-right font-chakra-petch text-[14px] text-mute">
            Pick a finished race and the conditions, then simulate. What If re-runs it from its real finishing order.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-10 gap-y-6">
          <div>
            <p className={`${MONO_LABEL} mb-3`}>Race</p>
            <div className="grid grid-cols-[1fr_2fr] divide-x divide-line border border-line">
              <Dropdown
                value={p.year}
                onChange={p.setYear}
                options={YEARS.map((y) => ({ value: y, label: String(y) }))}
                className={RACE_SELECT_CLS}
              />
              <Dropdown
                value={p.roundNum}
                onChange={p.setRoundNum}
                options={p.roundOptions}
                className={RACE_SELECT_CLS}
              />
            </div>
          </div>
          <Choice label="Weather" value={weather} options={WHAT_IF_WEATHER_OPTIONS} onChange={setWeather} />
          <Choice label="Strategy" value={strategy} options={WHAT_IF_STRATEGY_OPTIONS} onChange={setStrategy} />
          <Choice label="Tyres" value={tyre} options={WHAT_IF_TYRE_OPTIONS} onChange={setTyre} />
          <Choice label="Safety car" value={safetyCar} options={WHAT_IF_SC_OPTIONS} onChange={setSafetyCar} />
          <Choice
            label="Red flag"
            value={extras.redFlag}
            options={WHAT_IF_RED_FLAG_OPTIONS}
            onChange={set("redFlag")}
          />
          <Choice
            label="First lap"
            value={extras.firstLap}
            options={WHAT_IF_FIRST_LAP_OPTIONS}
            onChange={set("firstLap")}
          />
          <Choice
            label="Reliability"
            value={extras.reliability}
            options={WHAT_IF_RELIABILITY_OPTIONS}
            onChange={set("reliability")}
          />
          <Choice
            label="Overtaking"
            value={extras.overtaking}
            options={WHAT_IF_OVERTAKING_OPTIONS}
            onChange={set("overtaking")}
          />
          <Choice
            label="Track temperature"
            value={extras.trackTemp}
            options={WHAT_IF_TRACK_TEMP_OPTIONS}
            onChange={set("trackTemp")}
          />
        </div>
        <div className="flex items-center justify-between gap-6">
          <p className={`font-plex-mono text-[11px] uppercase tracking-[0.12em] ${error ? "text-red" : "text-mute"}`}>
            {status}
          </p>
          <button
            type="button"
            onClick={() => void simulate()}
            disabled={busy || p.isPredictiveSelection || p.scheduleLoading}
            className="group flex items-center gap-2 bg-red px-6 py-3 font-plex-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-paper cursor-pointer transition-opacity duration-300 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? "Loading race…" : outcome ? "Run again" : "Simulate this race"}
            <ArrowRight
              size={15}
              strokeWidth={2}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </button>
        </div>
      </div>

      {/* ==================== Result ==================== */}
      {outcome && usedGrid && <Result key={runId} outcome={outcome} actual={usedGrid} phase={phase} />}
    </div>
  );
}

// Race picker cells read like the condition buttons beside them
const RACE_SELECT_CLS =
  "px-3 py-2.5 font-plex-mono text-[12px] font-semibold uppercase tracking-[0.1em] text-paper cursor-pointer transition-colors duration-300 hover:bg-white/[0.03]";

/* ==================== Choice ==================== */
function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <p className={`${MONO_LABEL} mb-3`}>{label}</p>
      <div className="grid grid-cols-3 border border-line">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={`px-3 py-2.5 font-plex-mono text-[12px] font-semibold uppercase tracking-[0.1em] cursor-pointer transition-colors duration-300 ${
              value === o.value ? "bg-paper text-carbon" : "text-mute hover:text-paper"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ==================== Result ==================== */
function Result({ outcome, actual, phase }: { outcome: WhatIfOutcome; actual: LeaderboardFinishRow[]; phase: Phase }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const real = useMemo(() => [...actual].sort((a, b) => a.pos - b.pos), [actual]);
  const actualPos = useMemo(() => Object.fromEntries(real.map((r) => [r.code, r.pos])), [real]);
  const scenario = outcome.scenarioLeaderboard;
  const scenarioPos = useMemo(() => Object.fromEntries(scenario.map((r, i) => [r.code, i + 1])), [scenario]);
  // Retirements aren't "drops", they're listed as DNF
  const moves = scenario
    .map((r, i) => ({ ...r, newPos: i + 1, delta: (actualPos[r.code] ?? i + 1) - (i + 1) }))
    .filter((r) => !r.dnf);
  const gainer = [...moves].sort((a, b) => b.delta - a.delta)[0];
  const loser = [...moves].sort((a, b) => a.delta - b.delta)[0];
  const realWinner = real[0];
  const newWinner = scenario[0];
  const settled = phase === 2;

  return (
    <div className="flex flex-col gap-4 animate-fade-up motion-reduce:animate-none">
      <div className="flex items-end justify-between gap-6 border-b border-line pb-4">
        <h3 className="font-chakra-petch text-[28px] font-bold uppercase italic leading-none text-paper">Result</h3>
        <p className="max-w-[520px] text-right font-chakra-petch text-[14px] text-mute">{outcome.blurb}</p>
      </div>

      <div className="grid grid-cols-2 items-start gap-3">
        {/* ==================== Actual Order ==================== */}
        <OrderPanel label="Actual result" note="Official classification" count={real.length}>
          {real.map((r, i) => (
            <OrderRow
              key={r.code}
              row={r}
              pos={r.pos}
              hovered={hovered}
              onHover={setHovered}
              style={{ translate: `0 ${i * ROW_H}px`, animationDelay: `${i * 25}ms` }}
              className="animate-fade-up motion-reduce:animate-none"
              trailing={
                <span className="font-plex-mono text-[12px] tabular-nums text-mute">{r.timeDisplay ?? "—"}</span>
              }
            />
          ))}
        </OrderPanel>

        {/* ==================== What-If Order ==================== */}
        <OrderPanel
          label="What if"
          note={phase === 0 ? "Running scenario…" : settled ? "Under your conditions" : "Applying conditions…"}
          count={scenario.length}
          accent
        >
          {phase === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
              <div className="h-[3px] w-48 overflow-hidden bg-line">
                <div
                  className="h-full origin-left bg-red animate-[bar-grow_2.2s_linear_both] motion-reduce:animate-none"
                  style={{ width: "100%" }}
                />
              </div>
              <p className={MONO_LABEL}>Re-running the race</p>
            </div>
          )}
          {phase > 0 &&
            scenario.map((r) => {
              // Starts on the driver's real place so the slide shows exactly who moved where
              const shown = settled ? scenarioPos[r.code] : (actualPos[r.code] ?? scenarioPos[r.code]);
              const delta = (actualPos[r.code] ?? 0) - scenarioPos[r.code];
              return (
                <OrderRow
                  key={r.code}
                  row={r}
                  pos={shown}
                  hovered={hovered}
                  onHover={setHovered}
                  className="animate-fade-in motion-reduce:animate-none"
                  style={{ translate: `0 ${(shown - 1) * ROW_H}px`, transition: `translate 1.2s ${EASE}` }}
                  trailing={
                    <span
                      className={`font-plex-mono text-[12px] font-semibold tabular-nums transition-opacity duration-500 ${
                        r.dnf ? "text-red" : delta > 0 ? "text-[#22c55e]" : delta < 0 ? "text-red" : "text-mute"
                      }`}
                      style={{ opacity: settled ? 1 : 0, transitionDelay: settled ? "0.8s" : "0s" }}
                    >
                      {r.dnf ? "DNF" : delta > 0 ? `▲ ${delta}` : delta < 0 ? `▼ ${-delta}` : "—"}
                    </span>
                  }
                />
              );
            })}
        </OrderPanel>
      </div>

      {/* ==================== Summary ==================== */}
      {settled && (
        <div
          className="flex flex-col gap-3 animate-fade-up motion-reduce:animate-none"
          style={{ animationDelay: "0.9s" }}
        >
          <StatStrip
            cells={[
              { label: "Real winner", value: realWinner ? `${realWinner.code} · ${realWinner.name}` : "—" },
              { label: "What-if winner", value: newWinner ? `${newWinner.code} · ${newWinner.name}` : "—" },
              {
                label: "Biggest gain",
                value: gainer && gainer.delta > 0 ? `${gainer.code} · ▲${gainer.delta} to P${gainer.newPos}` : "—",
              },
              {
                label: "Biggest drop",
                value: loser && loser.delta < 0 ? `${loser.code} · ▼${-loser.delta} to P${loser.newPos}` : "—",
              },
            ]}
          />
          <div className="grid grid-cols-12 items-stretch gap-3">
            <div className="col-span-5 rounded-[10px] border border-line bg-carbon-2 p-5">
              <p className={`${MONO_LABEL} mb-4`}>Win chance under these conditions</p>
              <div className="flex flex-col gap-4">
                {outcome.predictedWinPct.map((x) => (
                  <div key={x.code}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-3">
                      <span className="min-w-0 truncate">
                        <span className="font-chakra-petch text-[16px] font-bold uppercase italic text-paper">
                          {x.code}
                        </span>
                        <span className="ml-2 font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">
                          {x.name}
                        </span>
                      </span>
                      <span className="font-chakra-petch text-[22px] font-bold italic tabular-nums text-paper">
                        {x.winPct}%
                      </span>
                    </div>
                    <div className="h-[4px] w-full bg-line">
                      <div
                        className="h-full origin-left bg-red animate-[bar-grow_0.9s_cubic-bezier(0.16,1,0.3,1)_both] motion-reduce:animate-none"
                        style={{ width: `${x.winPct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="col-span-7 rounded-[10px] border border-line bg-carbon-2 p-5">
              <p className={`${MONO_LABEL} mb-2`}>Why</p>
              <p className={`${PANEL_COPY} text-[14px]`}>{outcome.paceNote}</p>
              <p className="mt-3 font-plex-mono text-[10px] uppercase tracking-[0.12em] leading-relaxed text-mute">
                Rule-based model on the real result · chances are illustrative, not betting odds
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== Order Panel ==================== */
function OrderPanel({
  label,
  note,
  count,
  accent,
  children,
}: {
  label: string;
  note: string;
  count: number;
  accent?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-line bg-carbon-2">
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
        <span className="flex items-center gap-2.5">
          <span className={`h-3 w-[3px] ${accent ? "bg-red" : "bg-paper/60"}`} />
          <span className="font-chakra-petch text-[16px] font-bold uppercase italic text-paper">{label}</span>
        </span>
        <span className={MONO_LABEL}>{note}</span>
      </div>
      {/* Rows are placed by translate, so a new order animates the whole field moving */}
      <div className="relative" style={{ height: count * ROW_H }}>
        {children}
      </div>
    </div>
  );
}

/* ==================== Order Row ==================== */
function OrderRow({
  row,
  pos,
  hovered,
  onHover,
  trailing,
  className = "",
  style,
}: {
  row: LeaderboardFinishRow;
  pos: number;
  hovered: string | null;
  onHover: (code: string | null) => void;
  trailing: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  const dim = hovered != null && hovered !== row.code;
  return (
    <div
      onMouseEnter={() => onHover(row.code)}
      onMouseLeave={() => onHover(null)}
      className={`absolute inset-x-0 top-0 border-b border-line/60 transition-colors duration-300 ${
        hovered === row.code ? "bg-white/[0.04]" : "bg-carbon-2"
      } ${className}`}
      style={{ height: ROW_H, ...style }}
    >
      <div
        className="grid h-full grid-cols-[48px_4px_1fr_auto] items-center gap-4 px-5 transition-opacity duration-300"
        style={{ opacity: dim ? 0.4 : 1 }}
      >
        <span className="font-chakra-petch text-[18px] font-bold italic tabular-nums text-paper">P{pos}</span>
        <span className="h-6 w-[3px]" style={{ background: row.color ?? "var(--color-mute)" }} />
        <span className="min-w-0 truncate">
          <span className="font-chakra-petch text-[16px] font-bold uppercase italic text-paper">{row.code}</span>
          <span className="ml-3 font-plex-mono text-[11px] uppercase tracking-[0.12em] text-mute">{row.name}</span>
        </span>
        <span className="text-right">{trailing}</span>
      </div>
    </div>
  );
}
