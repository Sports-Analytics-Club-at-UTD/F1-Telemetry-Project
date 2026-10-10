"use client";

import { PANEL, BORDER, SUB_CARD } from "@/components/layout";
import { AnimatedH2 } from "@/components/performance/shared/AnimatedH2";
import { TOTAL_LAPS } from "@/data/performance/data";

/* ==================== Lap Table ==================== */
export function LapTable({
  laps1,
  laps2,
  d1Code,
  d2Code,
  d1,
  d2,
  deltas,
}: {
  laps1: { lap: number; ms: number; time: string }[];
  laps2: { lap: number; ms: number; time: string }[];
  d1Code: string;
  d2Code: string;
  d1: { color: string };
  d2: { color: string };
  deltas: number[];
}) {
  return (
    <div className={PANEL}>
      <div className="flex items-center justify-between mb-4">
        <AnimatedH2>Lap-by-Lap Breakdown</AnimatedH2>
      </div>

      <div className="grid grid-cols-[48px_1fr_100px_100px_1fr_48px] gap-2 px-4 pb-3 border-b border-f1-steel-12">
        {["Lap", "", "Gap", "Δ", "", ""].map((h, i) => (
          <span
            key={i}
            className="font-alumni-sans text-[10px] uppercase tracking-[1px]"
            style={{
              color: i === 1 ? d1.color : i === 4 ? d2.color : "var(--color-f1-slate)",
              textAlign: i === 4 || i === 5 ? "right" : undefined,
            }}
          >
            {i === 1 ? d1Code : i === 4 ? d2Code : h}
          </span>
        ))}
      </div>

      <div className="relative">
        <div className="flex flex-col divide-y divide-white/[0.03] max-h-[500px] overflow-y-auto">
          {laps1.map((lap, i) => {
            const l2 = laps2[i];
            const delta = lap.ms - l2.ms;
            const d1Win = delta < 0;
            const abs = (Math.abs(delta) / 1000).toFixed(3);

            return (
              <div
                key={i}
                className="grid grid-cols-[48px_1fr_100px_100px_1fr_48px] gap-2 px-4 py-[9px] items-center transition-colors"
                style={{ background: d1Win ? `${d1.color}06` : `${d2.color}06` }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.background = "var(--color-f1-white-04)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.background = d1Win
                    ? `${d1.color}06`
                    : `${d2.color}06`;
                }}
              >
                <span className="font-zen-dots text-[11px] text-f1-slate">{lap.lap}</span>
                <span
                  className="font-alumni-sans text-[13px] font-semibold"
                  style={{ color: d1Win ? d1.color : "var(--color-f1-lav)" }}
                >
                  {lap.time}
                </span>
                <div className="relative h-1.5 rounded-full overflow-hidden bg-f1-steel-08">
                  <div
                    className="absolute h-full rounded-full"
                    style={{
                      width: `${Math.min((Math.abs(delta) / 1500) * 100, 100)}%`,
                      background: d1Win ? d1.color : d2.color,
                      left: d1Win ? "50%" : undefined,
                      right: d1Win ? undefined : "50%",
                      transform: d1Win ? "translateX(-100%)" : "none",
                    }}
                  />
                  <div
                    className="absolute left-1/2 top-0 bottom-0 w-px"
                    style={{ background: "var(--color-f1-steel-25)" }}
                  />
                </div>
                <span
                  className="font-zen-dots text-[11px] text-center"
                  style={{ color: d1Win ? d1.color : d2.color }}
                >
                  {d1Win ? `−${abs}` : `+${abs}`}
                </span>
                <span
                  className="font-alumni-sans text-[13px] font-semibold text-right"
                  style={{ color: d1Win ? "var(--color-f1-lav)" : d2.color }}
                >
                  {l2.time}
                </span>
                <div className="flex justify-end">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{
                      background: d1Win ? d1.color : d2.color,
                      boxShadow: `0 0 5px ${d1Win ? d1.color : d2.color}`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div
          className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none"
          style={{
            background: "linear-gradient(to top, var(--color-f1-panel) 0%, transparent 100%)",
          }}
        />
      </div>

      <div className="mt-4 pt-4 border-t border-f1-steel-12 grid grid-cols-3 gap-4">
        {(() => {
          const d1Wins = deltas.filter((d) => d < 0).length;
          const avgDelta = deltas.reduce((a, b) => a + b, 0) / TOTAL_LAPS;
          const faster = avgDelta < 0 ? d1 : d2;
          const fasterCode = avgDelta < 0 ? d1Code : d2Code;
          return [
            {
              label: `${d1Code} faster laps`,
              value: `${d1Wins} / ${TOTAL_LAPS}`,
              color: d1.color,
            },
            {
              label: `${d2Code} faster laps`,
              value: `${TOTAL_LAPS - d1Wins} / ${TOTAL_LAPS}`,
              color: d2.color,
            },
            { label: "Overall edge", value: fasterCode, color: faster.color },
          ];
        })().map((s) => (
          <div key={s.label} className={`${SUB_CARD} text-center`}>
            <p
              className="font-alumni-sans-inline text-[26px] leading-none"
              style={{ color: s.color }}
            >
              {s.value}
            </p>
            <p className="font-alumni-sans text-[11px] text-f1-slate mt-1">{s.label}</p>
          </div>
        ))}
      </div>
      <div className={BORDER} />
    </div>
  );
}
