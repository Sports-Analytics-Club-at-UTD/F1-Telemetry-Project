"use client";

import { MONO_LABEL } from "@/components/layout";
import { TOTAL_LAPS } from "@/data/performance/data";

const COLS = "grid grid-cols-[56px_1fr_minmax(0,1.2fr)_96px_1fr_24px] items-center gap-4";

/* ==================== Lap Table ==================== */
export function LapTable({ laps1, laps2, d1Code, d2Code, d1, d2, deltas }: { laps1: { lap: number; ms: number; time: string }[]; laps2: { lap: number; ms: number; time: string }[]; d1Code: string; d2Code: string; d1: { color: string }; d2: { color: string }; deltas: number[] }) {
  const d1Wins = deltas.filter((d) => d < 0).length;
  const avgDelta = deltas.reduce((a, b) => a + b, 0) / TOTAL_LAPS;
  const summary = [
    { label: `${d1Code} faster laps`, value: `${d1Wins} / ${TOTAL_LAPS}`, color: d1.color },
    { label: `${d2Code} faster laps`, value: `${TOTAL_LAPS - d1Wins} / ${TOTAL_LAPS}`, color: d2.color },
    { label: "Overall edge", value: avgDelta < 0 ? d1Code : d2Code, color: avgDelta < 0 ? d1.color : d2.color },
  ];

  return (
    <div className="overflow-hidden rounded-[10px] border border-line bg-carbon-2 animate-fade-up motion-reduce:animate-none">
      <div className="border-b border-line px-6 py-4">
        <h2 className={`${MONO_LABEL} mb-1`}>Lap by lap</h2>
        <p className="font-chakra-petch text-[22px] font-bold uppercase italic leading-none text-paper">Breakdown</p>
      </div>

      <div className={`${COLS} border-b border-line px-6 py-3`}>
        {["Lap", d1Code, "Gap", "Δ", d2Code, ""].map((h, i) => (
          <span key={i} className={`${MONO_LABEL} ${i === 4 ? "text-right" : i === 3 ? "text-center" : ""}`}>
            {h}
          </span>
        ))}
      </div>

      <div className="relative">
        <div className="flex max-h-[520px] flex-col gap-px overflow-y-auto bg-line">
          {laps1.map((lap, i) => {
            const l2 = laps2[i];
            const delta = lap.ms - l2.ms;
            const d1Win = delta < 0;
            const winColor = d1Win ? d1.color : d2.color;
            const abs = (Math.abs(delta) / 1000).toFixed(3);
            return (
              <div key={i} className={`${COLS} bg-carbon-2 px-6 py-2.5 transition-colors duration-300 hover:bg-carbon`}>
                <span className="font-chakra-petch text-[17px] font-bold italic tabular-nums text-mute">
                  L{lap.lap}
                </span>
                <span className={`font-plex-mono text-[14px] tabular-nums ${d1Win ? "text-paper" : "text-mute"}`}>
                  {lap.time}
                </span>
                {/* Centre line is level; the bar extends toward whoever was quicker */}
                <span className="relative h-[4px] w-full bg-line">
                  <span
                    className="absolute inset-y-0"
                    style={{
                      width: `${Math.min((Math.abs(delta) / 1500) * 50, 50)}%`,
                      background: winColor,
                      right: d1Win ? "50%" : undefined,
                      left: d1Win ? undefined : "50%",
                    }}
                  />
                  <span className="absolute -inset-y-1 left-1/2 w-px bg-paper/30" />
                </span>
                <span className="text-center font-plex-mono text-[13px] tabular-nums" style={{ color: winColor }}>
                  {d1Win ? `−${abs}` : `+${abs}`}
                </span>
                <span
                  className={`text-right font-plex-mono text-[14px] tabular-nums ${d1Win ? "text-mute" : "text-paper"}`}
                >
                  {l2.time}
                </span>
                <span className="ml-auto h-2 w-2" style={{ background: winColor }} />
              </div>
            );
          })}
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-carbon-2 to-transparent" />
      </div>

      <div className="grid grid-cols-3 gap-px border-t border-line bg-line">
        {summary.map((s) => (
          <div key={s.label} className="bg-carbon-2 px-6 py-4">
            <p className={MONO_LABEL}>{s.label}</p>
            <p
              className="mt-1.5 font-chakra-petch text-[32px] font-bold italic leading-none tabular-nums"
              style={{ color: s.color }}
            >
              {s.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
