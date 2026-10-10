"use client";

import { PANEL, BORDER, H2 } from "@/components/layout";
import SectionDivider from "@/components/shared/SectionDivider";
import { TRAINING_SUMMARY_STATS } from "@/data/formulytics/page";

/* ==================== Training Summary ==================== */
export function TrainingSummary() {
  return (
    <>
      <div className={PANEL}>
        <div className="flex items-center gap-3 mb-4">
          <i className="fa-solid fa-trophy text-f1-amber text-[14px]" />
          <h2 className={H2}>Training Data &amp; Validation Summary</h2>
        </div>
        <div className="grid grid-cols-6 gap-4">
          {TRAINING_SUMMARY_STATS.map((s) => (
            <div
              key={s.label}
              className="text-center p-3 rounded-lg"
              style={{ background: `${s.color}08`, border: `1px solid ${s.color}20` }}
            >
              <p
                className="font-alumni-sans-inline text-[24px] leading-none mb-1"
                style={{ color: s.color }}
              >
                {s.value}
              </p>
              <p className="font-zen-dots text-[10px] text-white font-normal mb-0.5">{s.label}</p>
              <p className="font-alumni-sans text-[10px] text-f1-slate">{s.sub}</p>
            </div>
          ))}
        </div>
        <div className={BORDER} />
      </div>

      <SectionDivider variant="sector" label="End of Model Report" />
    </>
  );
}
