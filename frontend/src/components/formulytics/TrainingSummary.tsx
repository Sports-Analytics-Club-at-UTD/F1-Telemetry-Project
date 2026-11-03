"use client";

import { MONO_LABEL } from "@/components/layout";
import { TRAINING_SUMMARY_STATS } from "@/data/formulytics/page";

/* ==================== Training Summary ==================== */
export function TrainingSummary() {
  return (
    <section className="flex flex-col gap-3">
      <h2 className={MONO_LABEL}>Training data &amp; validation</h2>
      <div className="grid grid-cols-6 gap-px overflow-hidden rounded-[10px] border border-line bg-line">
        {TRAINING_SUMMARY_STATS.map((s, i) => (
          <div
            key={s.label}
            className="flex flex-col gap-1 bg-carbon-2 px-5 py-5 animate-fade-up motion-reduce:animate-none"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <p className="font-chakra-petch text-[32px] font-bold italic leading-none tabular-nums text-paper">
              {s.value}
            </p>
            <p className="mt-2 font-plex-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-paper">
              {s.label}
            </p>
            <p className="font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">{s.sub}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
