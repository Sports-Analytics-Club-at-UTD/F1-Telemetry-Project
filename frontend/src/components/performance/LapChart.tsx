"use client";

import { MONO_LABEL } from "@/components/layout";
import { LapChartSvg } from "@/components/performance/shared/LapChartSvg";
import { TOTAL_LAPS } from "@/data/performance/data";

/* ==================== Lap Chart ==================== */
export function LapChart({ race, d1Code, d2Code, d1, d2, laps1, laps2 }: { race: string; d1Code: string; d2Code: string; d1: { color: string; name: string }; d2: { color: string; name: string }; laps1: { ms: number; time: string }[]; laps2: { ms: number; time: string }[]}) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-line bg-carbon-2 animate-fade-up motion-reduce:animate-none">
      <div className="flex items-center justify-between gap-6 border-b border-line px-6 py-4">
        <div>
          <h2 className={`${MONO_LABEL} mb-1`}>Lap time comparison</h2>
          <p className="font-chakra-petch text-[22px] font-bold uppercase italic leading-none text-paper">{race}</p>
        </div>
        <div className="flex items-center gap-6">
          {[
            { code: d1Code, color: d1.color, name: d1.name },
            { code: d2Code, color: d2.color, name: d2.name },
          ].map((x) => (
            <span
              key={x.code}
              className="flex items-center gap-2 font-plex-mono text-[11px] uppercase tracking-[0.14em]"
            >
              <span className="h-[2px] w-6" style={{ background: x.color }} />
              <span className="text-paper">{x.code}</span>
              <span className="text-mute">{x.name.split(" ").pop()}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="relative px-6 pt-5 pb-3">
        <div className="absolute inset-0 dot-grid opacity-20 pointer-events-none" />
        <div className="relative">
          <LapChartSvg laps1={laps1} laps2={laps2} c1={d1.color} c2={d2.color} d1Code={d1Code} d2Code={d2Code} />
        </div>
        <div className="relative mt-2 flex justify-between">
          {Array.from({ length: TOTAL_LAPS }, (_, i) => i + 1)
            .filter((_, i) => i === 0 || i === 4 || i === 9 || i === 14 || i === TOTAL_LAPS - 1)
            .map((n) => (
              <span key={n} className="font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">
                L{n}
              </span>
            ))}
        </div>
      </div>
    </div>
  );
}
