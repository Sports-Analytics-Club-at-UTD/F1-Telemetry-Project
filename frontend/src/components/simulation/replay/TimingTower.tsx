import { useEffect, useMemo, useRef, useState } from "react";
import { MONO_LABEL } from "@/components/layout";
import { teamLogoSlug } from "@/data/simulation/teams";
import { compoundLetter } from "@/lib/tyreIcons";
import type { SessionInfo, TelemetryFrame } from "@/lib/telemetry";
import { intervalLabel, leaderGapLabel, resultLabels, standingRows } from "./standings";

const ROW_MAX = 39;
const ROW_MIN = 18;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const EASE = "cubic-bezier(0.16,1,0.3,1)";
export const TYRE_COLORS: Record<string, string> = {
  S: "#ef4444",
  M: "#facc15",
  H: "#f5f5f3",
  I: "#22c55e",
  W: "#3b82f6",
};

/* ==================== Team Badge ==================== */
export function TeamBadge({ team, color, size }: { team?: string; color: string; size: number }) {
  const [failed, setFailed] = useState(false);
  const slug = team ? teamLogoSlug(team) : null;
  if (slug && !failed) {
    return (
      <img
        src={`/team-logos/${slug}.webp`}
        alt=""
        title={team}
        className="object-contain opacity-90"
        style={{ width: size, height: size }}
        onError={() => setFailed(true)}
      />
    );
  }
  const initials = (team ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span
      title={team}
      className="flex items-center justify-center rounded-[3px] font-plex-mono text-[8px] font-bold text-paper"
      style={{ background: color, width: size, height: size }}
    >
      {initials || "—"}
    </span>
  );
}

/* ==================== Timing Tower ==================== */
export function TimingTower({ frame, sessionInfo, gridMode, selected, onSelect, className = "", style }: { frame: TelemetryFrame | null; sessionInfo: SessionInfo | null; gridMode: boolean; selected: string | null; onSelect: (code: string) => void; className?: string; style?: React.CSSProperties }) {
  const [mode, setMode] = useState<"interval" | "gap">("interval");
  const rows = useMemo(() => standingRows(frame, gridMode), [frame, gridMode]);
  const predictive = Boolean(frame?.predictive_gap_model);
  const results = gridMode ? null : resultLabels(rows);
  const leaderLap = rows[0]?.[1].lap ?? 1;

  const listRef = useRef<HTMLDivElement>(null);
  const [listH, setListH] = useState(0);
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setListH(entry.contentRect.height));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const rowH = rows.length && listH ? clamp(Math.floor(listH / rows.length), ROW_MIN, ROW_MAX) : ROW_MAX;
  const nameSize = clamp(rowH * 0.48, 12, 18);
  const gapSize = clamp(rowH * 0.36, 10.5, 13.5);
  const badge = clamp(rowH - 10, 12, 20);
  const tyre = clamp(rowH - 9, 13, 21);

  const valueFor = (i: number) => {
    const [code, d] = rows[i];
    if (gridMode) return { text: `GRID ${i + 1}`, tone: "text-mute" };
    if (d.out) return { text: "OUT", tone: "text-mute" };
    if (d.pitting) return { text: "PIT", tone: "pit" };
    const result = results?.get(code);
    if (result) return { text: result, tone: i === 0 ? "text-paper" : "text-[#c8c8cf]" };
    if (i === 0) return { text: d.finished ? "FINISH" : `LAP ${leaderLap}`, tone: "text-mute" };
    const text = mode === "interval" ? intervalLabel(rows, i, predictive) : leaderGapLabel(rows, i, predictive);
    return { text, tone: "text-[#c8c8cf]" };
  };

  return (
    <div className={`flex flex-col overflow-hidden ${className}`} style={style}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        {gridMode ? (
          <span className={MONO_LABEL}>Starting grid</span>
        ) : (
          <span className="flex items-baseline gap-2">
            <span className={MONO_LABEL}>Lap</span>
            <span className="font-chakra-petch text-[21px] font-bold italic leading-none tabular-nums text-paper">
              {leaderLap}
              {sessionInfo?.total_laps ? <span className="text-mute"> / {sessionInfo.total_laps}</span> : null}
            </span>
          </span>
        )}
        <div className="flex border border-line">
          {(["interval", "gap"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              aria-pressed={mode === m}
              disabled={gridMode}
              className={`px-2.5 py-1 font-plex-mono text-[11px] font-semibold uppercase tracking-[0.12em] cursor-pointer transition-colors duration-300 disabled:cursor-default disabled:opacity-40 ${
                mode === m ? "bg-paper text-carbon" : "text-mute hover:text-paper"
              }`}
            >
              {m === "interval" ? "Int" : "Gap"}
            </button>
          ))}
        </div>
      </div>

      <div ref={listRef} className="min-h-0 flex-1 overflow-hidden">
        <div className="relative" style={{ height: rows.length * rowH }}>
          {rows.map(([code, d], i) => {
            const v = valueFor(i);
            const letter = compoundLetter(d.compound, d.tyre);
            const isSel = code === selected;
            return (
              <button
                key={code}
                type="button"
                onClick={() => onSelect(code)}
                aria-pressed={isSel}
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
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    className={`font-chakra-petch font-bold uppercase ${d.out ? "text-mute" : "text-paper"}`}
                    style={{ fontSize: nameSize }}
                  >
                    {d.abbrev ?? code}
                  </span>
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
