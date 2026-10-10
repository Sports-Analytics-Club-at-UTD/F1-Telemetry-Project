"use client";

import { PANEL, BORDER, H2, SUB_CARD } from "@/components/layout";
import { ELO_WEIGHTS } from "@/data/formulytics/page";

/* ==================== ELO Weights ==================== */
export function EloWeights() {
  return (
    <div className={PANEL}>
      <div className="flex items-center gap-3 mb-5">
        <i className="fa-solid fa-chart-simple text-f1-steel text-[14px]" />
        <h2 className={H2}>ELO Algorithm Weights</h2>
      </div>
      <p className="font-alumni-sans text-[13px] text-f1-lav mb-4 leading-relaxed">
        The ELO system is adapted for F1's multi-car, multi-factor environment. Each race updates a
        driver's rating using a weighted composite score:
      </p>
      <div className="flex flex-col gap-3 mb-5">
        {ELO_WEIGHTS.map((w) => (
          <div key={w.factor} className={SUB_CARD}>
            <div className="flex items-start justify-between mb-2">
              <span className="font-alumni-sans text-[13px] text-white font-semibold">
                {w.factor}
              </span>
              <span className="font-zen-dots text-[14px] text-f1-red shrink-0 ml-2">
                {(w.weight * 100).toFixed(0)}%
              </span>
            </div>
            <div className="bg-f1-steel-08 rounded-full h-1.5 mb-1.5">
              <div
                className="h-1.5 rounded-full bg-f1-red"
                style={{ width: `${((w.weight * 100) / 0.35) * 100}%`, maxWidth: "100%" }}
              />
            </div>
            <p className="font-alumni-sans text-[11px] text-f1-slate">{w.desc}</p>
          </div>
        ))}
      </div>

      <div className="rounded-lg p-4 bg-f1-steel-05 border border-f1-steel-12">
        <p className="font-zen-dots text-[11px] text-f1-steel mb-1">K-Factor Design</p>
        <p className="font-alumni-sans text-[12px] text-f1-lav leading-relaxed">
          K = 32 for drivers with &lt; 50 races · K = 24 for established drivers · K = 16 for
          multi-champion drivers. Adaptive K prevents rating stagnation while rewarding consistency
          over time.
        </p>
      </div>

      <div className={BORDER} />
    </div>
  );
}
