"use client";

import { useState } from "react";
import TyreIcon from "@/components/simulation/replay/TyreIcon";
import { LivePanel, PanelEmpty } from "@/components/live/shared/LivePanel";
import { COMPOUND_COLOR, GREEN, PIT_BLUE, PURPLE, YELLOW, formatGap, formatLap, timingColor } from "@/components/live/shared/format";
import type { LiveCar } from "@/lib/liveStream";

type BoardView = "lap" | "sector" | "tyre";
const VIEWS: { id: BoardView; label: string }[] = [
  { id: "lap", label: "Lap" },
  { id: "sector", label: "Sector" },
  { id: "tyre", label: "Tyre" },
];

const SEGMENT_COLOR: Record<number, string> = { 2051: PURPLE, 2049: GREEN, 2048: YELLOW, 2064: PIT_BLUE };

const COLUMNS: Record<BoardView, string> = {
  lap: "grid-cols-[26px_3px_44px_74px_70px_74px_minmax(0,1fr)_64px_46px_22px]",
  sector: "grid-cols-[26px_3px_44px_repeat(3,minmax(0,1fr))_80px]",
  tyre: "grid-cols-[26px_3px_44px_46px_minmax(0,1fr)_22px]",
};

// Column labels, the ones at RIGHT indexes sit over right aligned numbers
const HEADERS: Record<BoardView, string[]> = {
  lap: ["", "", "Driver", "Best", "Gap", "Last", "Mini sectors", "", "Tyre", "Pit"],
  sector: ["", "", "Driver", "Sector 1", "Sector 2", "Sector 3", "Last"],
  tyre: ["", "", "Driver", "Tyre", "Stints", "Pit"],
};
const RIGHT: Record<BoardView, number[]> = { lap: [3, 4, 5, 6, 8, 9], sector: [3, 4, 5, 6], tyre: [5] };

/* ==================== Timing Board ==================== */
export function TimingBoard({ order, isRace, totalLaps, selected, onSelect, title, className = "" }: { order: [string, LiveCar][]; isRace: boolean; totalLaps?: number; selected: string | null; onSelect: (code: string) => void; title?: React.ReactNode; className?: string }) {
  const [view, setView] = useState<BoardView>("lap");

  const bestLaps = order.map(([, d]) => d.best_lap_s).filter((v): v is number => v != null);
  const sessionBest = bestLaps.length ? Math.min(...bestLaps) : null;
  const sectorBest = [0, 1, 2].map((i) => {
    const values = order.map(([, d]) => d.best_sectors_s?.[i]).filter((v): v is number => v != null);
    return values.length ? Math.min(...values) : null;
  });
  const lapSpan = Math.max(totalLaps ?? 0, ...order.map(([, d]) => d.lap ?? 0), 1);

  const gapLines = (d: LiveCar, i: number): [string, string] => {
    if (isRace) {
      if (i === 0) return ["Leader", ""];
      return [formatGap(d.gap_to_leader_s), formatGap(d.interval_s)];
    }
    if (d.best_lap_s == null || sessionBest == null) return ["—", ""];
    if (i === 0) return ["Fastest", ""];
    const ahead = order[i - 1]?.[1].best_lap_s;
    return [formatGap(d.best_lap_s - sessionBest), ahead != null ? formatGap(d.best_lap_s - ahead) : ""];
  };

  return (
    <LivePanel
      title={title ?? "Timing"}
      className={className}
      aside={
        <div className="flex border border-line">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setView(v.id)}
              className={`px-4 py-1.5 font-plex-mono text-[11px] font-semibold uppercase tracking-[0.18em] cursor-pointer transition-colors duration-300 ${
                view === v.id ? "bg-paper text-carbon" : "text-mute hover:text-paper"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      }
    >
      {/* ==================== Column Headers ==================== */}
      <div
        className={`grid ${COLUMNS[view]} items-center gap-3 border-b border-line px-4 py-2 font-plex-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-mute`}
      >
        {HEADERS[view].map((h, i) => (
          <span key={i} className={RIGHT[view].includes(i) ? "text-right" : ""}>
            {h}
          </span>
        ))}
      </div>

      {order.length === 0 && <PanelEmpty>Waiting for timing</PanelEmpty>}

      {/* ==================== Rows ==================== */}
      <div className="flex flex-col gap-px bg-line">
        {order.map(([code, d], i) => {
          const active = selected === code;
          const [gap, interval] = gapLines(d, i);
          return (
            <button
              key={code}
              type="button"
              onClick={() => onSelect(code)}
              className={`grid ${COLUMNS[view]} min-h-[36px] items-center gap-3 px-4 py-1 text-left cursor-pointer transition-colors duration-300 ${
                active ? "bg-carbon" : "bg-carbon-2 hover:bg-carbon"
              } ${d.in_pit ? "opacity-60" : ""}`}
            >
              <span className="font-chakra-petch text-[15px] font-bold italic tabular-nums text-paper">
                {isRace ? (d.position ?? "—") : i + 1}
              </span>
              <span className="h-5 w-[3px]" style={{ background: d.color }} />
              <span className="font-chakra-petch text-[15px] font-bold uppercase italic text-paper">{code}</span>

              {view === "lap" && (
                <>
                  <span
                    className="text-right font-plex-mono text-[12px] tabular-nums"
                    style={{ color: d.best_lap_s != null && d.best_lap_s === sessionBest ? PURPLE : GREEN }}
                  >
                    {formatLap(d.best_lap_s)}
                  </span>
                  <span className="text-right font-plex-mono tabular-nums leading-tight">
                    <span className="block text-[12px] text-paper">{gap}</span>
                    <span className="block text-[10px] text-mute">{interval}</span>
                  </span>
                  <span
                    className="text-right font-plex-mono text-[12px] tabular-nums"
                    style={{ color: timingColor(d.last_lap_s, sessionBest, d.best_lap_s) }}
                  >
                    {formatLap(d.last_lap_s)}
                  </span>
                  <span className="flex min-w-0 items-center justify-end gap-1.5 overflow-hidden">
                    {d.minisectors.map((segments, s) => (
                      <span key={s} className="flex gap-[2px]">
                        {segments.map((seg, k) => (
                          <span
                            key={k}
                            className="h-3 w-[4px]"
                            style={{ background: (seg != null && SEGMENT_COLOR[seg]) || "var(--color-line-2)" }}
                          />
                        ))}
                      </span>
                    ))}
                  </span>
                  <span className="flex justify-end">
                    {(d.in_pit || d.pit_out) && (
                      <span
                        className="whitespace-nowrap border px-1.5 py-0.5 font-plex-mono text-[9px] font-semibold uppercase tracking-[0.12em]"
                        style={{
                          color: d.in_pit ? "var(--color-red)" : PIT_BLUE,
                          borderColor: d.in_pit
                            ? "var(--color-red-45)"
                            : `color-mix(in srgb,${PIT_BLUE} 45%,transparent)`,
                        }}
                      >
                        {d.in_pit ? "In pit" : "Pit out"}
                      </span>
                    )}
                  </span>
                  <span className="flex items-center justify-end gap-1.5">
                    <TyreIcon compound={d.compound ?? undefined} tyre={null} size="sm" />
                    <span className="w-4 font-plex-mono text-[11px] tabular-nums text-mute">{d.tyre ?? ""}</span>
                  </span>
                  <span className="text-right font-plex-mono text-[12px] tabular-nums text-paper">
                    {d.pit_count ?? 0}
                  </span>
                </>
              )}

              {view === "sector" && (
                <>
                  {[0, 1, 2].map((s) => {
                    const value = d.sectors_s?.[s];
                    const color = timingColor(value, sectorBest[s], d.best_sectors_s?.[s]);
                    return (
                      <span key={s} className="flex flex-col items-end gap-1">
                        <span className="font-plex-mono text-[12px] tabular-nums" style={{ color }}>
                          {value != null ? value.toFixed(3) : "—"}
                        </span>
                        <span
                          className="h-[2px] w-full max-w-[90px]"
                          style={{ background: value != null ? color : "var(--color-line)" }}
                        />
                      </span>
                    );
                  })}
                  <span
                    className="text-right font-plex-mono text-[12px] tabular-nums"
                    style={{ color: timingColor(d.last_lap_s, sessionBest, d.best_lap_s) }}
                  >
                    {formatLap(d.last_lap_s)}
                  </span>
                </>
              )}

              {view === "tyre" && (
                <>
                  <span className="flex items-center gap-1.5">
                    <TyreIcon compound={d.compound ?? undefined} tyre={null} size="sm" />
                    <span className="font-plex-mono text-[11px] tabular-nums text-mute">{d.tyre ?? ""}</span>
                  </span>
                  <span className="relative flex h-5 overflow-hidden bg-carbon">
                    {(d.stints ?? []).map((st, k) => {
                      const laps = Math.max(1, st.lap_end - st.lap_start + 1);
                      const color = COMPOUND_COLOR[(st.compound ?? "").toUpperCase()] ?? "var(--color-mute)";
                      return (
                        <span
                          key={k}
                          title={`${st.compound ?? "Unknown"}: laps ${st.lap_start} to ${st.lap_end}`}
                          className="flex items-center overflow-hidden border-r-2 border-carbon-2 px-1.5"
                          style={{
                            width: `${(laps / lapSpan) * 100}%`,
                            background: `color-mix(in srgb,${color} 28%,var(--color-carbon))`,
                            boxShadow: `inset 0 -2px 0 ${color}`,
                          }}
                        >
                          <span className="font-plex-mono text-[10px] font-semibold tabular-nums text-paper">
                            {laps}
                          </span>
                        </span>
                      );
                    })}
                  </span>
                  <span className="text-right font-plex-mono text-[12px] tabular-nums text-paper">
                    {d.pit_count ?? 0}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </LivePanel>
  );
}
