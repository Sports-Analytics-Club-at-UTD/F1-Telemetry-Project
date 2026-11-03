"use client";

import { AccuracyBar } from "@/components/formulytics/shared/AccuracyBar";
import { Panel } from "@/components/formulytics/shared/Panel";
import { ACCURACY_OVERALL } from "@/data/formulytics/page";

/* ==================== Accuracy ==================== */
export function Accuracy() {
  return (
    <Panel title="Prediction accuracy by category" delay={80}>
      <div className="flex flex-col gap-5">
        {ACCURACY_OVERALL.map((a, i) => (
          <AccuracyBar key={a.label} label={a.label} pct={a.pct} delta={a.delta} index={i} />
        ))}
      </div>
      <p className="mt-6 border-t border-line pt-4 font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">
        Evaluated on the 2023–24 holdout set (seasons not seen in training) · N = 480 races
      </p>
    </Panel>
  );
}
