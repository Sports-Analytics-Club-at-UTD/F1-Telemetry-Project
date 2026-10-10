"use client";

import { AnimatedH2 } from "@/components/performance/shared/AnimatedH2";
import { LapChartSvg } from "@/components/performance/shared/LapChartSvg";
import { TOTAL_LAPS } from "@/data/performance/data";

/* ==================== Lap Chart ==================== */
export function LapChart({
  race,
  d1Code,
  d2Code,
  d1,
  d2,
  laps1,
  laps2,
}: {
  race: string;
  d1Code: string;
  d2Code: string;
  d1: { color: string; name: string };
  d2: { color: string; name: string };
  laps1: { ms: number; time: string }[];
  laps2: { ms: number; time: string }[];
}) {
  return (
    <div
      style={{
        background: "linear-gradient(180deg, #070809 0%, var(--color-f1-ink) 100%)",
        borderTop: "1px solid var(--color-f1-steel-12)",
        borderBottom: "1px solid var(--color-f1-steel-12)",
        padding: "40px 52px 40px 100px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div className="absolute inset-0 dot-grid opacity-10 pointer-events-none" />

      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: "30%",
          right: "30%",
          height: "60%",
          background: `radial-gradient(ellipse, ${d1.color}0a 0%, transparent 70%)`,
          pointerEvents: "none",
        }}
      />

      <div className="relative">
        <div className="flex items-center justify-between mb-6">
          <AnimatedH2>Lap Time Comparison — {race}</AnimatedH2>
          <div className="flex items-center gap-5">
            {[
              { code: d1Code, color: d1.color, name: d1.name },
              { code: d2Code, color: d2.color, name: d2.name },
            ].map((x) => (
              <span key={x.code} className="flex items-center gap-2">
                <span className="w-6 h-0.5 rounded" style={{ background: x.color }} />
                <span className="font-zen-dots text-[11px]" style={{ color: x.color }}>
                  {x.code}
                </span>
                <span className="font-alumni-sans text-[12px] text-f1-slate">
                  {x.name.split(" ").pop()}
                </span>
              </span>
            ))}
          </div>
        </div>

        <div
          className="rounded-xl p-4"
          style={{ background: "rgba(4,5,6,0.8)", border: "1px solid var(--color-f1-steel-08)" }}
        >
          <LapChartSvg
            laps1={laps1}
            laps2={laps2}
            c1={d1.color}
            c2={d2.color}
            d1Code={d1Code}
            d2Code={d2Code}
          />
        </div>

        <div className="flex justify-between px-4 mt-2">
          {Array.from({ length: TOTAL_LAPS }, (_, i) => i + 1)
            .filter((_, i) => i === 0 || i === 4 || i === 9 || i === 14 || i === TOTAL_LAPS - 1)
            .map((n) => (
              <span key={n} className="font-alumni-sans text-[10px] text-f1-slate">
                L{n}
              </span>
            ))}
        </div>
      </div>
    </div>
  );
}
