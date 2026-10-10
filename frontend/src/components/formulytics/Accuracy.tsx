"use client";

import { PANEL, BORDER, H2 } from "@/components/layout";
import { AccuracyBar } from "@/components/formulytics/shared/AccuracyBar";
import { ACCURACY_OVERALL } from "@/data/formulytics/page";

/* ==================== Accuracy ==================== */
export function Accuracy() {
  return (
    <div className={PANEL}>
      <div className="flex items-center gap-3 mb-5">
        <div className="h-[2px] w-5 bg-f1-red" />
        <h2 className={H2}>Prediction Accuracy by Category</h2>
      </div>
      {ACCURACY_OVERALL.map((a) => (
        <AccuracyBar key={a.label} {...a} />
      ))}
      <div className="mt-3 pt-3 border-t border-f1-steel-12">
        <p className="font-alumni-sans text-[11px] text-f1-slate">
          Evaluated on 2023–24 holdout set (seasons not seen during training). N = 480 races.
        </p>
      </div>
      <div className={BORDER} />
    </div>
  );
}
