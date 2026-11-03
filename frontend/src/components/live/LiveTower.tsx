"use client";

import { useEffect, useRef, useState } from "react";
import { MONO_LABEL } from "@/components/layout";
import { TYRE_COLORS, TeamBadge } from "@/components/simulation/replay/TimingTower";
import { formatClock, formatGap, formatLap } from "@/components/live/shared/format";
import { compoundLetter } from "@/lib/tyreIcons";
import type { LiveCar } from "@/lib/liveStream";

const ROW_MAX = 39;
const ROW_MIN = 18;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== Live Tower ==================== */
// Simulation timing tower for live data, races show gaps and other sessions best laps
export function LiveTower({ feed, remainingMs, order, isRace, lap, totalLaps, selected, onSelect, className = "", style }: { feed: "live" | "replay" | "final" | "connecting"; remainingMs: number | null; order: [string, LiveCar][]; isRace: boolean; lap?: number; totalLaps?: number; selected: string | null; onSelect: (code: string) => void; className?: string; style?: React.CSSProperties }) {
  const [mode, setMode] = useState<"interval" | "gap">("interval");
  const fastest = order[0]?.[1].best_lap_s ?? null;

  const listRef = useRef<HTMLDivElement>(null);
  const [listH, setListH] = useState(0);
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setListH(entry.contentRect.height));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const rowH = order.length && listH ? clamp(Math.floor(listH / order.length), ROW_MIN, ROW_MAX) : ROW_MAX;
  const nameSize = clamp(rowH * 0.48, 12, 18);
  const gapSize = clamp(rowH * 0.36, 10.5, 13.5);
  const badge = clamp(rowH - 10, 12, 20);
  const tyre = clamp(rowH - 9, 13, 21);

  const valueFor = (i: number): { text: string; tone: string } => {
    const d = order[i][1];
    if (d.in_pit) return { text: "PIT", tone: "pit" };
    if (!isRace) {
      if (d.best_lap_s == null) return { text: "No time", tone: "text-mute" };
      if (i === 0 || fastest == null) return { text: formatLap(d.best_lap_s), tone: "text-paper" };
      const ahead = order[i - 1][1].best_lap_s;
      const gap = mode === "gap" || ahead == null ? d.best_lap_s - fastest : d.best_lap_s - ahead;
      return { text: formatGap(gap), tone: "text-[#c8c8cf]" };
    }
    if (i === 0) return { text: `LAP ${lap ?? d.lap ?? "—"}`, tone: "text-mute" };
    return { text: formatGap(mode === "interval" ? d.interval_s : d.gap_to_leader_s), tone: "text-[#c8c8cf]" };
  };

  return (
    <div className={`flex flex-col overflow-hidden ${className}`} style={style}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <span className="flex items-baseline gap-3">
          {/* Red dot while live or replaying */}
          {(feed === "live" || feed === "replay") && (
            <span className="relative flex h-2 w-2 self-center" title={feed === "live" ? "Live" : "Replay"}>
              <span className="absolute inset-0 animate-ping rounded-full bg-red opacity-75 motion-reduce:animate-none" />
              <span className="relative h-2 w-2 rounded-full bg-red" />
            </span>
          )}
          <span className={MONO_LABEL}>{isRace ? "Lap" : "Left"}</span>
          <span className="font-chakra-petch text-[21px] font-bold italic leading-none tabular-nums text-paper">
            {isRace ? (
              <>
                {lap ?? "—"}
                {totalLaps ? <span className="text-mute"> / {totalLaps}</span> : null}
              </>
            ) : feed === "final" ? (
              "Ended"
            ) : remainingMs != null ? (
              formatClock(remainingMs)
            ) : (
              "—"
            )}
          </span>
        </span>
        <div className="flex border border-line">
          {(["interval", "gap"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-2.5 py-1 font-plex-mono text-[11px] font-semibold uppercase tracking-[0.12em] cursor-pointer transition-colors duration-300 ${
                mode === m ? "bg-paper text-carbon" : "text-mute hover:text-paper"
              }`}
            >
              {m === "interval" ? "Int" : isRace ? "Gap" : "Best"}
            </button>
          ))}
        </div>
      </div>

      <div ref={listRef} className="min-h-0 flex-1 overflow-hidden">
        <div className="relative" style={{ height: order.length * rowH }}>
          {order.map(([code, d], i) => {
            const v = valueFor(i);
            const letter = compoundLetter(d.compound ?? undefined, d.tyre ?? undefined);
            const isSel = code === selected;
            return (
              <button
                key={code}
                type="button"
                onClick={() => onSelect(code)}
                className={`absolute inset-x-0 top-0 grid items-center gap-3 px-4 text-left cursor-pointer transition-colors duration-200 ${
                  isSel ? "bg-white/[0.08]" : "hover:bg-white/[0.04]"
                }`}
                style={{
                  gridTemplateColumns: `28px 3px ${badge}px 1fr auto ${tyre}px`,
                  height: rowH,
                  translate: `0 ${i * rowH}px`,
                  transition: `translate 0.6s ${EASE}, background-color 0.2s`,
                }}
              >
                <span
                  className={`font-chakra-petch font-bold italic tabular-nums ${isSel ? "text-paper" : "text-[#c8c8cf]"}`}
                  style={{ fontSize: nameSize }}
                >
                  {i + 1}
                </span>
                <span className="w-[3px]" style={{ height: badge, background: d.color || "#9b9ba4" }} />
                <TeamBadge team={d.team} color={d.color || "#33333d"} size={badge} />
                <span className="font-chakra-petch font-bold uppercase text-paper" style={{ fontSize: nameSize }}>
                  {code}
                </span>
                {v.tone === "pit" ? (
                  <span className="bg-red px-1.5 py-px font-plex-mono text-[11px] font-bold tracking-[0.1em] text-paper">
                    PIT
                  </span>
                ) : (
                  <span className={`font-plex-mono tabular-nums ${v.tone}`} style={{ fontSize: gapSize }}>
                    {v.text}
                  </span>
                )}
                <span
                  className="flex items-center justify-center rounded-full border-[2px] font-plex-mono font-bold text-paper"
                  style={{
                    width: tyre,
                    height: tyre,
                    fontSize: clamp(tyre * 0.45, 7.5, 9.5),
                    borderColor: TYRE_COLORS[letter] ?? "#33333d",
                  }}
                  title={d.compound || undefined}
                >
                  {letter === "–" ? "" : letter}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
