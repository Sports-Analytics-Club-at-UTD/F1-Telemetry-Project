"use client";

import { LivePanel, PanelEmpty } from "@/components/live/shared/LivePanel";
import { formatGap } from "@/components/live/shared/format";
import type { LiveCar } from "@/lib/liveStream";

const SIZE = 400;
const C = SIZE / 2;
const R = 138;
const CROWD_DEG = 7;
const DEFAULT_LAP_S = 90;

type Placed = { code: string; car: LiveCar; gap: number; angle: number; lane: number };

function polar(angleDeg: number, radius: number) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return { x: C + Math.cos(a) * radius, y: C + Math.sin(a) * radius };
}

/* ==================== Gap Ring ==================== */
export function GapRing({ order, isRace, selected, onSelect, title, className = "" }: { order: [string, LiveCar][]; isRace: boolean; selected: string | null; onSelect: (code: string) => void; title?: React.ReactNode; className?: string }) {
  const leader = order[0]?.[1];
  const best = order.map(([, d]) => d.best_lap_s).filter((v): v is number => v != null);
  const fastest = best.length ? Math.min(...best) : null;

  const gaps = order
    .map(([code, car], i) => {
      if (isRace) return { code, car, gap: i === 0 ? 0 : car.gap_to_leader_s };
      return { code, car, gap: car.best_lap_s != null && fastest != null ? car.best_lap_s - fastest : null };
    })
    .filter((g): g is { code: string; car: LiveCar; gap: number } => g.gap != null && Number.isFinite(g.gap));

  const spread = Math.max(...gaps.map((g) => g.gap), 0);
  const fullCircle = isRace ? (leader?.last_lap_s ?? DEFAULT_LAP_S) : Math.max(spread * 1.15, 2);

  const placed: Placed[] = [];
  for (const g of gaps) {
    const angle = ((g.gap / fullCircle) * 360) % 360;
    let lane = 0;
    while (placed.some((p) => p.lane === lane && Math.abs(p.angle - angle) < CROWD_DEG)) lane++;
    placed.push({ ...g, angle, lane: Math.min(lane, 3) });
  }

  const p2 = order[1];

  return (
    <LivePanel
      title={title ?? (isRace ? "Gap to leader" : "Best lap delta")}
      className={className}
      aside={
        <span className="font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">
          {isRace ? `Full circle ${fullCircle.toFixed(0)}s` : `Full circle ${fullCircle.toFixed(1)}s`}
        </span>
      }
    >
      {placed.length === 0 ? (
        <PanelEmpty>Waiting for times</PanelEmpty>
      ) : (
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="mx-auto block w-full max-w-[460px]"
          role="img"
          aria-label="Gap to the leader around one lap"
        >
          {/* ==================== Ring ==================== */}
          <circle cx={C} cy={C} r={R} fill="none" stroke="var(--color-line-2)" strokeWidth={10} />
          {[0.25, 0.5, 0.75].map((f) => {
            const a = polar(f * 360, R - 9);
            const b = polar(f * 360, R + 9);
            return <line key={f} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--color-line)" strokeWidth={1.5} />;
          })}
          {/* The leader's mark, a red notch at the top of the ring */}
          <line x1={C} y1={C - R - 12} x2={C} y2={C - R + 12} stroke="var(--color-red)" strokeWidth={2} />

          {/* ==================== Cars ==================== */}
          {[...placed].reverse().map((p) => {
            const radius = R - p.lane * 18;
            const dot = polar(p.angle, radius);
            const outward = p.lane === 0;
            const label = polar(p.angle, outward ? R + 26 : radius - 22);
            const on = selected === p.code;
            const right = p.angle > 2 && p.angle < 178;
            const left = p.angle > 182 && p.angle < 358;
            const anchor = outward
              ? right
                ? "start"
                : left
                  ? "end"
                  : "middle"
              : right
                ? "end"
                : left
                  ? "start"
                  : "middle";
            return (
              <g key={p.code} onClick={() => onSelect(p.code)} className="cursor-pointer">
                <circle
                  cx={dot.x}
                  cy={dot.y}
                  r={on ? 9 : 6.5}
                  fill={p.car.color}
                  stroke={on ? "var(--color-paper)" : "var(--color-carbon-2)"}
                  strokeWidth={on ? 2.5 : 2}
                />
                <text
                  x={label.x}
                  y={label.y + 3}
                  textAnchor={anchor}
                  className={`font-chakra-petch text-[11px] font-bold italic ${on ? "fill-paper" : "fill-[#c8c8cf]"}`}
                >
                  {p.code}
                  {on && p.gap > 0 && (
                    <tspan className="fill-mute font-plex-mono text-[9px] not-italic">{` ${formatGap(p.gap)}`}</tspan>
                  )}
                </text>
              </g>
            );
          })}

          {/* ==================== Centre ==================== */}
          {leader && (
            <>
              <text
                x={C}
                y={C - 22}
                textAnchor="middle"
                className="fill-mute font-plex-mono text-[10px] uppercase tracking-[0.2em]"
              >
                P1
              </text>
              <text
                x={C}
                y={C + 2}
                textAnchor="middle"
                className="font-chakra-petch text-[26px] font-bold italic"
                style={{ fill: leader.color }}
              >
                {order[0][0]}
              </text>
              {p2 && (
                <text x={C} y={C + 26} textAnchor="middle" className="fill-mute font-plex-mono text-[11px]">
                  {`P2 ${p2[0]} ${formatGap(isRace ? p2[1].gap_to_leader_s : p2[1].best_lap_s != null && fastest != null ? p2[1].best_lap_s - fastest : null)}`}
                </text>
              )}
            </>
          )}
        </svg>
      )}
    </LivePanel>
  );
}
