"use client";

import { useEffect, useMemo, useState } from "react";
import { MONO_LABEL } from "@/components/layout";
import { DRIVERS } from "@/data/drivers/drivers";
import { fetchLapAnalysis, type LapAnalysis, type LapTrace } from "@/lib/api";
import type { TelemetryFrame, TrackBoundaries } from "@/lib/telemetry";
import { compoundLetter } from "@/lib/tyreIcons";
import { TraceChart } from "./charts";
import { intervalLabel, leaderGapLabel, type Row } from "./standings";
import TyreIcon from "./TyreIcon";
import { buildTrackGeometry } from "./trackGeometry";

const PURPLE = "#a855f7";
const GREEN = "#22c55e";
const YELLOW = "#eab308";
const PENDING = "#26262e";

const BEST_COLOR = "#f5f5f3";
const BEST_FALLBACK = "#9b9ba4";

const cache = new Map<string, Promise<LapAnalysis>>();
const load = (key: string, code: string) => {
  if (!cache.has(key))
    cache.set(
      key,
      fetchLapAnalysis(code).catch((e) => (cache.delete(key), Promise.reject(e))),
    );
  return cache.get(key)!;
};

const lapTime = (s: number | null | undefined) => {
  if (s == null || !Number.isFinite(s)) return "—";
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(3).padStart(6, "0")}`;
};
const COMPOUND_NAME: Record<string, string> = { S: "Soft", M: "Medium", H: "Hard", I: "Inter", W: "Wet" };
const signed = (s: number) => `${s >= 0 ? "+" : "−"}${Math.abs(s).toFixed(3)}`;

/* ==================== Live Lap Panel ==================== */
export function LiveLapPanel({ code, frame, rows, predictive, trackBoundaries, sessionKey, watch, extra }: { code: string; frame: TelemetryFrame | null; rows: Row[]; predictive: boolean; trackBoundaries?: TrackBoundaries; sessionKey: string; watch?: (code: string, fn: (data: LapAnalysis) => void) => () => void; extra?: React.ReactNode }) {
  const [res, setRes] = useState<{ key: string; data?: LapAnalysis; error?: string } | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const key = `${sessionKey}|${code}`;

  useEffect(() => {
    // Live pushes laps down its socket as they come, a replay loads them once
    if (watch) return watch(code, (data) => setRes({ key, data }));
    let live = true;
    load(key, code)
      .then((data) => live && setRes({ key, data }))
      .catch((e: unknown) => live && setRes({ key, error: e instanceof Error ? e.message : "Couldn't load laps" }));
    return () => {
      live = false;
    };
  }, [key, code, watch]);

  const data = res?.key === key ? res.data : undefined;
  const now = Number(frame?.t ?? 0);
  const car = frame?.drivers[code];
  const color = car?.color || "#9b9ba4";

  const view = useMemo(() => {
    if (!data || !data.laps.length) return null;
    const clean = (l: { pit: boolean; lap: number }) => !l.pit && l.lap > 1;
    const done = data.laps.filter((l) => l.end_t <= now);
    const current = data.laps.find((l) => l.start_t <= now && now < l.end_t) ?? null;
    const pb = done.filter(clean).reduce<LapTrace | null>((b, l) => (!b || l.time_s < b.time_s ? l : b), null);
    const n = data.edges.length - 1;
    const fieldBest = Array.from({ length: n }, () => Infinity);
    for (const laps of Object.values(data.field)) {
      for (const l of laps) {
        if (l.end_t > now || !clean(l)) continue;
        l.minis.forEach((v, m) => (fieldBest[m] = Math.min(fieldBest[m], v)));
      }
    }
    const ownBest = Array.from({ length: n }, () => Infinity);
    for (const l of done) if (clean(l)) l.minis.forEach((v, m) => (ownBest[m] = Math.min(ownBest[m], v)));
    const tone = (v: number, m: number) =>
      v <= fieldBest[m] + 1e-3 ? PURPLE : v <= ownBest[m] + 1e-3 ? GREEN : YELLOW;

    let k = -1;
    if (current) {
      const into = now - current.start_t;
      while (k + 1 < current.at.length && current.at[k + 1] <= into) k++;
    }
    const liveMinis = current
      ? Array.from({ length: n }, (_, m) =>
          data.edges[m + 1] <= k ? tone(current.at[data.edges[m + 1]] - current.at[data.edges[m]], m) : PENDING,
        )
      : [];
    const sessionBest = Object.values(data.field)
      .flat()
      .filter((l) => l.end_t <= now && clean(l))
      .reduce(
        (b, l) =>
          Math.min(
            b,
            l.minis.reduce((a, v) => a + v, 0),
          ),
        Infinity,
      );
    return { done, current, pb, k, liveMinis, tone, sessionBest };
  }, [data, now]);

  const map = useMemo(() => {
    const g = buildTrackGeometry(trackBoundaries);
    if (!g || !data) return null;
    const pts = g.centre;
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const box = {
      x: Math.min(...xs),
      y: Math.min(...ys),
      w: Math.max(...xs) - Math.min(...xs),
      h: Math.max(...ys) - Math.min(...ys),
    };
    const pad = Math.max(box.w, box.h) * 0.08;
    const n = data.edges.length - 1;
    const seg = (m: number) => {
      const a = Math.floor((m / n) * (pts.length - 1));
      const b = Math.floor(((m + 1) / n) * (pts.length - 1));
      return pts
        .slice(a, b + 1)
        .map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(0)},${p.y.toFixed(0)}`)
        .join("");
    };
    const lapLength = data.grid.at(-1) ?? 0;
    const corners = g.corners.map((c) => {
      let best = 0;
      let bestD = Infinity;
      pts.forEach((p, i) => {
        const d = (p.x - c.at.x) ** 2 + (p.y - c.at.y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      const num = parseInt(c.label, 10);
      return {
        number: num,
        letter: c.label.slice(String(num).length),
        distance: (best / (pts.length - 1)) * lapLength,
      };
    });
    return {
      pts,
      box: { x: box.x - pad, y: box.y - pad, w: box.w + pad * 2, h: box.h + pad * 2 },
      segs: Array.from({ length: n }, (_, m) => seg(m)),
      corners,
    };
  }, [trackBoundaries, data]);

  const sectors = useMemo(() => {
    const n = data ? data.edges.length - 1 : 25;
    const splits = trackBoundaries?.sectorSplits?.length === 2 ? trackBoundaries.sectorSplits : [1 / 3, 2 / 3];
    const groups: number[][] = [[], [], []];
    for (let m = 0; m < n; m++) {
      const mid = (m + 0.5) / n;
      groups[mid < splits[0] ? 0 : mid < splits[1] ? 1 : 2].push(m);
    }
    return groups;
  }, [data, trackBoundaries]);

  const abbrev = car?.abbrev ?? data?.abbrev ?? code;
  const name = DRIVERS.find((x) => x.short === abbrev)?.name ?? abbrev;
  const index = rows.findIndex(([c]) => c === code);
  const lap = view?.current?.lap ?? car?.lap ?? null;
  const throttle = Math.max(0, Math.min(100, car?.throttle ?? 0));
  const brakeRaw = car?.brake ?? 0;
  const brake = Math.max(0, Math.min(100, brakeRaw <= 1 ? brakeRaw * 100 : brakeRaw));
  const drsOpen = (car?.drs ?? 0) >= 10;
  const grid = typeof car?.grid_position === "number" && car.grid_position < 99 ? car.grid_position : null;
  const gained = grid != null && index >= 0 ? grid - (index + 1) : null;
  const gridLabel = grid != null ? `P${grid}${gained ? ` ${gained > 0 ? "▲" : "▼"}${Math.abs(gained)}` : ""}` : "—";
  const gridTone = gained && gained > 0 ? "text-[#22c55e]" : gained && gained < 0 ? "text-red" : undefined;
  const best = color.toLowerCase() === BEST_COLOR ? BEST_FALLBACK : BEST_COLOR;
  const corners = map?.corners ?? [];
  const cursor = hover ?? (view && view.k >= 0 ? view.k : null);
  const trace = (pick: (l: LapTrace) => number[]) => [
    ...(view?.current ? [{ values: pick(view.current), color, label: abbrev, until: view.k }] : []),
    ...(view?.pb ? [{ values: pick(view.pb), color: best, label: `Best L${view.pb.lap}` }] : []),
  ];
  const miniBar = (colors: string[], h: string) => (
    <span className="flex gap-4">
      {sectors.map((g, si) => (
        <span
          key={si}
          className="grid gap-[3px]"
          style={{ flex: g.length, gridTemplateColumns: `repeat(${g.length}, 1fr)` }}
        >
          {g.map((m) => (
            <span key={m} className={h} style={{ background: colors[m] ?? PENDING, transition: "background 0.3s" }} />
          ))}
        </span>
      ))}
    </span>
  );

  const stats = [
    { label: "Grid", value: gridLabel, tone: gridTone },
    { label: "Gap to leader", value: index <= 0 ? "Leader" : leaderGapLabel(rows, index, predictive) },
    { label: "Interval", value: index <= 0 ? "—" : intervalLabel(rows, index, predictive) },
    { label: "Personal best", value: lapTime(view?.pb?.time_s) },
    {
      label: "Session best",
      value: lapTime(view && Number.isFinite(view.sessionBest) ? view.sessionBest : null),
      tone: "text-[#a855f7]",
    },
  ];

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      {/* ==================== Driver + Race Read-out ==================== */}
      <div className="border-b border-line px-7 pb-5 pt-6">
        <h3 className="font-chakra-petch text-[28px] font-bold uppercase italic leading-none" style={{ color }}>
          {name}
          {lap != null && <span className="ml-3 text-paper">Lap {lap}</span>}
        </h3>
        <p className="mt-1.5 truncate font-plex-mono text-[11px] uppercase tracking-[0.14em] text-mute">
          {car?.team ?? "—"}
        </p>
        <div className="mt-5 grid grid-cols-3 gap-x-6 gap-y-4">
          <div>
            <p className="font-plex-mono text-[9px] uppercase tracking-[0.16em] text-mute">Tyre</p>
            <p className="flex items-center gap-2 font-chakra-petch text-[22px] font-bold italic text-paper">
              <TyreIcon compound={car?.compound} tyre={car?.tyre} size="sm" />
              {COMPOUND_NAME[compoundLetter(car?.compound, car?.tyre)] ?? "—"}
            </p>
          </div>
          {stats.map((s) => (
            <div key={s.label}>
              <p className="font-plex-mono text-[9px] uppercase tracking-[0.16em] text-mute">{s.label}</p>
              <p className={`font-chakra-petch text-[22px] font-bold italic tabular-nums ${s.tone ?? "text-paper"}`}>
                {s.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-7 pb-8 pt-5 [&>*]:shrink-0">
        {/* Anything the page adds for this driver, like Live team radio */}
        {extra}
        {!data && (
          <p
            className={`font-plex-mono text-[11px] uppercase tracking-[0.12em] ${res?.error ? "text-red" : "text-mute"}`}
          >
            {res?.key === key && res.error ? res.error : "Taking every lap apart…"}
          </p>
        )}

        {data && view && (
          <>
            {/* ==================== This Lap ==================== */}
            <div className="flex flex-col">
              <div className="flex items-baseline justify-between gap-3">
                <span className={MONO_LABEL}>This lap</span>
                <span className="flex gap-3 font-plex-mono text-[10px] uppercase tracking-[0.12em]">
                  <span style={{ color: PURPLE }}>Fastest</span>
                  <span style={{ color: GREEN }}>Own best</span>
                  <span style={{ color: YELLOW }}>Slower</span>
                </span>
              </div>
              {map && (
                <svg viewBox={`${map.box.x} ${map.box.y} ${map.box.w} ${map.box.h}`} className="mt-3 h-[220px] w-full">
                  {map.segs.map((d, m) => (
                    <path
                      key={m}
                      d={d}
                      fill="none"
                      stroke={view.liveMinis[m] ?? PENDING}
                      strokeWidth={map.box.w * 0.022}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                  {view.current && view.k >= 0 && (
                    <circle
                      cx={map.pts[Math.floor((view.k / (data.grid.length - 1)) * (map.pts.length - 1))].x}
                      cy={map.pts[Math.floor((view.k / (data.grid.length - 1)) * (map.pts.length - 1))].y}
                      r={map.box.w * 0.022}
                      fill="#f5f5f3"
                      stroke="#08080a"
                      strokeWidth={map.box.w * 0.008}
                    />
                  )}
                </svg>
              )}
              <div className="mt-4 flex flex-col gap-1.5">
                <span className="flex gap-4">
                  {sectors.map((g, si) => (
                    <span
                      key={si}
                      style={{ flex: g.length }}
                      className="font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute"
                    >
                      Sector {si + 1}
                    </span>
                  ))}
                </span>
                {miniBar(view.liveMinis, "h-2.5")}
              </div>
            </div>

            {/* ==================== Lap History ==================== */}
            <div className="flex flex-col">
              <p className={`${MONO_LABEL} mb-3`}>Every lap taken apart</p>
              {view.done.length ? (
                <>
                  <div className="mb-2 grid grid-cols-[44px_84px_72px_1fr_36px] items-baseline gap-3 font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">
                    <span>Lap</span>
                    <span>Time</span>
                    <span>To best</span>
                    <span className="flex gap-4">
                      {sectors.map((g, si) => (
                        <span key={si} style={{ flex: g.length }}>
                          S{si + 1}
                        </span>
                      ))}
                    </span>
                    <span />
                  </div>
                  <div className="flex max-h-[240px] flex-col gap-1.5 overflow-y-auto pr-1">
                    {[...view.done].reverse().map((l) => (
                      <div key={l.lap} className="grid grid-cols-[44px_84px_72px_1fr_36px] items-center gap-3">
                        <span className="font-chakra-petch text-[15px] font-bold italic text-paper">L{l.lap}</span>
                        <span className="font-plex-mono text-[12px] tabular-nums text-paper">{lapTime(l.time_s)}</span>
                        <span
                          className={`font-plex-mono text-[12px] tabular-nums ${
                            view.pb && l.lap === view.pb.lap ? "text-[#a855f7]" : "text-mute"
                          }`}
                        >
                          {view.pb ? (l.lap === view.pb.lap ? "Best" : signed(l.time_s - view.pb.time_s)) : "—"}
                        </span>
                        {miniBar(
                          l.minis.map((v, m) => (l.pit || l.lap === 1 ? "#33333d" : view.tone(v, m))),
                          "h-2",
                        )}
                        <span className="text-right font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">
                          {l.pit ? "Pit" : l.lap === 1 ? "Start" : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="font-chakra-petch text-[14px] text-mute">Laps appear here as {abbrev} completes them.</p>
              )}
            </div>

            {/* ==================== Traces ==================== */}
            <div className="flex flex-col">
              <TraceChart
                title="Speed"
                unit="km/h"
                live={
                  <span className="flex items-end gap-5">
                    <Readout value={Math.round(car?.speed ?? 0)} unit="km/h" width="3ch" />
                    <Readout label="Gear" value={car?.gear ? car.gear : "N"} width="1ch" />
                    {drsOpen && (
                      <span className="mb-1 bg-[#22c55e] px-1.5 py-0.5 font-plex-mono text-[10px] font-bold text-carbon">
                        DRS
                      </span>
                    )}
                  </span>
                }
                distance={data.grid}
                series={trace((l) => l.speed)}
                corners={corners}
                cursor={cursor}
                onCursor={setHover}
                height={200}
              />
              <TraceChart
                title="Throttle"
                unit="%"
                live={<Readout value={Math.round(throttle)} unit="%" width="3ch" tone="text-[#22c55e]" />}
                distance={data.grid}
                series={trace((l) => l.throttle)}
                corners={corners}
                cursor={cursor}
                onCursor={setHover}
                domain={[0, 100]}
                height={130}
              />
              <TraceChart
                title="Brake"
                unit="%"
                live={<Readout value={Math.round(brake)} unit="%" width="3ch" tone="text-red" />}
                distance={data.grid}
                series={trace((l) => l.brake)}
                corners={corners}
                cursor={cursor}
                onCursor={setHover}
                domain={[0, 100]}
                height={130}
                step
              />
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/* ==================== Readout ==================== */
function Readout({ label, value, unit, width, tone = "text-paper" }: { label?: string; value: string | number; unit?: string; width: string; tone?: string }) {
  return (
    <span className="flex items-end gap-1.5 leading-none">
      {label && (
        <span className="mb-[3px] font-plex-mono text-[9px] uppercase tracking-[0.16em] text-mute">{label}</span>
      )}
      <span
        className={`inline-block text-right font-chakra-petch text-[26px] font-bold italic tabular-nums ${tone}`}
        style={{ width: `calc(${width} + 0.4em)` }}
      >
        {value}
      </span>
      {unit && <span className="mb-[3px] font-plex-mono text-[10px] text-mute">{unit}</span>}
    </span>
  );
}
