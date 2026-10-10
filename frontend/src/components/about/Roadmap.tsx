"use client";

import { STEEL } from "@/components/layout";
import { Reveal } from "@/components/about/shared/Reveal";
import { SectionTitle } from "@/components/about/shared/SectionTitle";
import { FUTURE_PLANS } from "@/data/about/futurePlans";

/* ==================== Roadmap ==================== */
export function Roadmap() {
  return (
    <Reveal delay={0.04}>
      <section>
        <SectionTitle label="Roadmap" title="What's Next" color={STEEL} />
        <ol className="mt-8 list-decimal list-inside grid grid-cols-1 gap-6 sm:grid-cols-2 marker:text-f1-slate marker:font-bold">
          {FUTURE_PLANS.map((f) => (
            <li
              key={f.title}
              className="font-alumni-sans text-[17px] leading-relaxed rounded-xl border p-5 text-f1-lav border-f1-steel-20 bg-f1-wash-40"
            >
              <span className="font-alumni-sans text-white font-semibold">{f.title}. </span>
              {f.desc}
            </li>
          ))}
        </ol>
      </section>
    </Reveal>
  );
}
