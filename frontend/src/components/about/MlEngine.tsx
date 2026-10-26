"use client";

import CountUp from "@/components/shared/CountUp";
import { MONO_LABEL, PANEL_COPY } from "@/components/layout";
import { Reveal } from "@/components/about/shared/Reveal";
import { SectionTitle } from "@/components/about/shared/SectionTitle";
import { MODEL_METRICS } from "@/data/about/modelMetrics";
import { FORMULYTICS_FEATURES } from "@/data/about/formulyticsFeatures";

/* ==================== ML Engine ==================== */
export function MlEngine() {
  return (
    <Reveal delay={0.04}>
      <section className="flex flex-col gap-6">
        <SectionTitle label="ML engine" title="Formulytics" />

        <div className="flex flex-col gap-3">
          <p className={MONO_LABEL}>Model accuracy metrics</p>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-line bg-line lg:grid-cols-4">
            {MODEL_METRICS.map((m, i) => (
              <Reveal key={m.label} delay={i * 0.07} className="h-full bg-carbon-2">
                <div className="flex h-full flex-col gap-1 p-6">
                  <p className="font-chakra-petch text-[40px] font-bold italic leading-none tabular-nums text-paper">
                    <CountUp to={m.num} suffix={m.suffix} decimals={m.decimals ?? 1} duration={1400} />
                  </p>
                  <p className="mt-3 font-plex-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-paper">
                    {m.label}
                  </p>
                  <p className={`${PANEL_COPY} text-[13px]`}>{m.sub}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <p className={MONO_LABEL}>Core components</p>
          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-2">
            {FORMULYTICS_FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={i * 0.06} className="h-full bg-carbon-2">
                <div className="flex h-full flex-col gap-2 p-6">
                  <p className="font-chakra-petch text-[20px] font-bold uppercase italic leading-tight text-paper">
                    {f.title}
                  </p>
                  <p className={`${PANEL_COPY} flex-1 text-[14px]`}>{f.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </Reveal>
  );
}
