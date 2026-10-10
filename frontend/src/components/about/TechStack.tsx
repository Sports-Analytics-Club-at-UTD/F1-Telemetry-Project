"use client";

import { STEEL } from "@/components/layout";
import { Reveal } from "@/components/about/shared/Reveal";
import { SectionTitle } from "@/components/about/shared/SectionTitle";
import { TECH_COLS } from "@/data/about/techStack";

/* ==================== Tech Stack ==================== */
export function TechStack() {
  return (
    <Reveal delay={0.04}>
      <section>
        <SectionTitle label="Built With" title="Technology Stack" color={STEEL} />
        <div className="mt-8 grid grid-cols-1 gap-10 md:grid-cols-3">
          {TECH_COLS.map((col) => (
            <div
              key={col.label}
              className="rounded-2xl border p-6"
              style={{ borderColor: `${col.color}33`, background: "var(--color-f1-wash-45)" }}
            >
              <p
                className="font-zen-dots text-[15px] font-normal mb-5"
                style={{ color: col.color }}
              >
                {col.label}
              </p>
              <div className="flex flex-col gap-4">
                {col.items.map((item) => (
                  <div key={item.name}>
                    <p className="font-alumni-sans text-[16px] text-white font-semibold leading-tight">
                      {item.name}
                    </p>
                    <p className="font-alumni-sans text-[15px] text-f1-lav">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </Reveal>
  );
}
