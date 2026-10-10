"use client";

import { RED } from "@/components/layout";
import { Reveal } from "@/components/about/shared/Reveal";
import { SectionTitle } from "@/components/about/shared/SectionTitle";
import { DIFFERENTIATORS } from "@/data/about/differentiators";

/* ==================== Differentiators ==================== */
export function Differentiators() {
  return (
    <Reveal delay={0.04}>
      <section>
        <SectionTitle label="Differentiators" title="Why Choose TrackSense" color={RED} />
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {DIFFERENTIATORS.map((d, i) => (
            <Reveal key={d.title} delay={i * 0.06} className="h-full">
              <div
                className="h-full flex flex-col gap-2 rounded-2xl border p-6"
                style={{ borderColor: `${d.color}33`, background: "var(--color-f1-wash-65)" }}
              >
                <p
                  className="font-alumni-sans-inline text-[22px] leading-none"
                  style={{ color: d.color }}
                >
                  0{i + 1}
                </p>
                <p className="font-zen-dots text-[13px] text-white font-normal">{d.title}</p>
                <p className="font-alumni-sans text-[17px] leading-relaxed flex-1 text-f1-lav">
                  {d.desc}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </Reveal>
  );
}
