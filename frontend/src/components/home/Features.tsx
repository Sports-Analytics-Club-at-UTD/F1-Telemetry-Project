"use client";

import { PANEL_COPY } from "@/components/layout";
import { SectionHeader } from "@/components/home/shared/SectionHeader";
import { FEATURES } from "@/data/home";

const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== Features ==================== */
export function Features() {
  return (
    <section className="flex flex-col gap-4">
      <SectionHeader kicker="What it does" title="Platform" aside="TrackSense · 2026" />
      <div className="grid grid-cols-3 gap-3">
        {FEATURES.map(({ icon: Icon, title, desc }, i) => (
          <div
            key={title}
            className="group relative rounded-[10px] animate-fade-up motion-reduce:animate-none hover:-translate-y-[3px] hover:shadow-[0_14px_32px_rgba(0,0,0,0.5)]"
            style={{ animationDelay: `${i * 70}ms`, transition: `translate 0.5s ${EASE}, box-shadow 0.5s ${EASE}` }}
          >
            <div
              className="relative overflow-hidden rounded-[10px] bg-carbon-2 p-6"
              style={{ clipPath: "inset(0 round 10px)" }}
            >
              <span
                className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-[0.12] bg-red group-hover:scale-x-100"
                style={{ transition: `scale 0.6s ${EASE}` }}
              />
              <Icon size={22} strokeWidth={1.75} className="text-red" />
              <h3 className="mt-5 font-chakra-petch text-[24px] font-bold uppercase italic leading-none text-paper">
                {title}
              </h3>
              <p className={`${PANEL_COPY} mt-3`}>{desc}</p>
            </div>
            <div className="pointer-events-none absolute inset-0 rounded-[10px] border border-line transition-colors duration-300 group-hover:border-line-2" />
          </div>
        ))}
      </div>
    </section>
  );
}
