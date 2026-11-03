"use client";

import { PANEL_COPY } from "@/components/layout";
import { Reveal } from "@/components/about/shared/Reveal";
import { SectionTitle } from "@/components/about/shared/SectionTitle";
import { DIFFERENTIATORS } from "@/data/about/differentiators";

/* ==================== Differentiators ==================== */
export function Differentiators() {
  return (
    <Reveal delay={0.04}>
      <section>
        <SectionTitle label="Differentiators" title="Why choose TrackSense" />
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {DIFFERENTIATORS.map((d, i) => (
            <Reveal key={d.title} delay={i * 0.06} className="h-full bg-carbon-2">
              <div className="group flex h-full flex-col gap-3 p-6 transition-colors duration-300 hover:bg-carbon">
                <span className="font-plex-mono text-[12px] font-semibold tracking-[0.18em] text-red">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="font-chakra-petch text-[20px] font-bold uppercase italic leading-tight text-paper">
                  {d.title}
                </p>
                <p className={`${PANEL_COPY} flex-1 text-[14px]`}>{d.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </Reveal>
  );
}
