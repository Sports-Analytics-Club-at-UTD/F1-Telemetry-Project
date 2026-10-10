"use client";

import CountUp from "@/components/shared/CountUp";
import { RED } from "@/components/layout";
import { Reveal } from "@/components/about/shared/Reveal";
import { SectionTitle } from "@/components/about/shared/SectionTitle";
import { MODEL_METRICS } from "@/data/about/modelMetrics";
import { FORMULYTICS_FEATURES } from "@/data/about/formulyticsFeatures";

/* ==================== ML Engine ==================== */
export function MlEngine() {
  return (
    <Reveal delay={0.04}>
      <section>
        <div className="flex items-start justify-between mb-6">
          <SectionTitle label="ML Engine" title="Formulytics" color={RED} />
        </div>
        <p className="font-alumni-sans text-[13px] font-bold uppercase tracking-[2.5px] mt-8 mb-4 text-f1-lav">
          Model Accuracy Metrics
        </p>
        <div className="grid grid-cols-2 gap-8 mb-10 lg:grid-cols-4">
          {MODEL_METRICS.map((m, i) => (
            <Reveal key={m.label} delay={i * 0.07}>
              <div
                className="text-left rounded-xl border p-5"
                style={{ borderColor: `${m.color}33`, background: "var(--color-f1-wash-50)" }}
              >
                <p
                  className="font-alumni-sans-inline text-[36px] leading-none mb-1.5"
                  style={{ color: m.color }}
                >
                  <CountUp
                    to={m.num}
                    suffix={m.suffix}
                    decimals={m.decimals ?? 1}
                    duration={1400}
                  />
                </p>
                <p className="font-zen-dots text-[12px] text-white font-normal mb-1">{m.label}</p>
                <p className="font-alumni-sans text-[15px] text-f1-lav">{m.sub}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <p className="font-alumni-sans text-[13px] font-bold uppercase tracking-[2.5px] mb-4 text-f1-lav">
          Core Components
        </p>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
          {FORMULYTICS_FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.06} className="h-full">
              <div className="h-full flex flex-col rounded-2xl border p-6 border-f1-steel-25 bg-f1-wash-45">
                <p className="font-zen-dots text-[14px] text-white font-normal mb-2">{f.title}</p>
                <p className="font-alumni-sans text-[17px] leading-relaxed flex-1 text-f1-lav">
                  {f.desc}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </Reveal>
  );
}
