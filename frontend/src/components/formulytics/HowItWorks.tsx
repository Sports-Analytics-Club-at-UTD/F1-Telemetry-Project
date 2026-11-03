"use client";

import { MONO_LABEL, PANEL_COPY } from "@/components/layout";
import { HOW_IT_WORKS_STEPS } from "@/data/formulytics/page";

/* ==================== How It Works ==================== */
export function HowItWorks() {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-6 border-b border-line pb-4">
        <div>
          <p className={`${MONO_LABEL} mb-1`}>ML model internals</p>
          <h2 className="font-chakra-petch text-[40px] font-bold uppercase italic leading-[0.95] tracking-[-0.015em] text-paper">
            How It Works
          </h2>
        </div>
        <span className="font-plex-mono text-[11px] uppercase tracking-[0.18em] text-mute">2026 season</span>
      </div>
      <div className="grid grid-cols-4 gap-px overflow-hidden rounded-[10px] border border-line bg-line">
        {HOW_IT_WORKS_STEPS.map((s, i) => (
          <div
            key={s.step}
            className="flex flex-col gap-3 bg-carbon-2 p-6 animate-fade-up motion-reduce:animate-none"
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <div className="flex items-center gap-3">
              <span className="font-plex-mono text-[12px] font-semibold tracking-[0.18em] text-red">{s.step}</span>
              <span className="h-px flex-1 bg-line" />
              <i className={`${s.icon} text-[13px] text-mute`} />
            </div>
            <p className="font-chakra-petch text-[20px] font-bold uppercase italic leading-tight text-paper">
              {s.label}
            </p>
            <p className={`${PANEL_COPY} text-[14px]`}>{s.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
