"use client";

import { MONO_LABEL, PANEL_COPY } from "@/components/layout";

const PLANNED = ["Season statistics", "Driver telemetry", "Reliability data", "Model performance"];

/* ==================== Coming Soon ==================== */
export function ComingSoon() {
  return (
    <section className="relative overflow-hidden rounded-[10px] border border-line bg-carbon-2 animate-fade-up motion-reduce:animate-none">
      <div className="absolute inset-0 film-grain pointer-events-none opacity-[0.05] mix-blend-overlay" />
      <div className="relative px-8 py-12">
        <p className="flex items-center gap-3 font-plex-mono text-[12px] font-semibold uppercase tracking-[0.28em] text-red">
          <span className="relative flex h-2 w-2">
            <span className="absolute inset-0 rounded-full bg-red opacity-75 animate-ping motion-reduce:animate-none" />
            <span className="relative h-2 w-2 rounded-full bg-red" />
          </span>
          Work in progress
        </p>
        <h2 className="mt-3 font-chakra-petch text-[48px] font-bold uppercase italic leading-[0.95] tracking-[-0.015em] text-paper">
          Stats coming soon
        </h2>
        <p className={`${PANEL_COPY} mt-4 max-w-[640px]`}>
          Season statistics, driver telemetry breakdowns, reliability data, and ML model performance metrics are
          currently being integrated.
        </p>
      </div>
      <div className="relative grid grid-cols-4 gap-px border-t border-line bg-line">
        {PLANNED.map((item, i) => (
          <div key={item} className="flex flex-col gap-1.5 bg-carbon-2 px-6 py-4">
            <span className={MONO_LABEL}>{String(i + 1).padStart(2, "0")}</span>
            <span className="font-chakra-petch text-[16px] font-semibold text-paper">{item}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
