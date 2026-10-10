"use client";

import { PANEL, BORDER, H2, SUB_CARD } from "@/components/layout";
import { CIRCUIT_BREAKDOWN, DIFFICULTY_COLORS } from "@/data/formulytics/page";

/* ==================== Circuit Accuracy ==================== */
export function CircuitAccuracy() {
  return (
    <div className={PANEL}>
      <div className="flex items-center gap-3 mb-5">
        <i className="fa-solid fa-map text-f1-lav text-[14px]" />
        <h2 className={H2}>Circuit-Level Accuracy</h2>
      </div>
      <div className="flex flex-col gap-2">
        {CIRCUIT_BREAKDOWN.map((c) => (
          <div key={c.circuit} className={`${SUB_CARD} !p-3 flex items-center gap-3`}>
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-f1-red-10"
              style={{ border: "1px solid var(--color-f1-red-15)" }}
            >
              <i className="fa-solid fa-flag-checkered text-f1-red" style={{ fontSize: 12 }} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between mb-1">
                <span className="font-alumni-sans text-[13px] text-white font-semibold">
                  {c.circuit}
                </span>
                <span className="font-zen-dots text-[12px] text-f1-red">{c.accuracy}%</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="bg-f1-steel-08 rounded-full h-1 flex-1">
                  <div className="h-1 rounded-full bg-f1-red" style={{ width: `${c.accuracy}%` }} />
                </div>
                <span className="font-alumni-sans text-[10px] text-f1-lav shrink-0">
                  avg err {c.error}
                </span>
              </div>
            </div>
            <span
              className="font-alumni-sans text-[10px] rounded px-2 py-0.5 shrink-0"
              style={{
                background: `${DIFFICULTY_COLORS[c.difficulty]}15`,
                color: DIFFICULTY_COLORS[c.difficulty],
                border: `1px solid ${DIFFICULTY_COLORS[c.difficulty]}30`,
              }}
            >
              {c.difficulty}
            </span>
          </div>
        ))}
      </div>
      <div className={BORDER} />
    </div>
  );
}
