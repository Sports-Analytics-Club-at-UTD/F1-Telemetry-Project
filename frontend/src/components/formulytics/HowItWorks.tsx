"use client";

import { PANEL, BORDER, H1, H2 } from "@/components/layout";
import { HOW_IT_WORKS_STEPS } from "@/data/formulytics/page";

/* ==================== How It Works ==================== */
export function HowItWorks() {
  return (
    <>
      <div className="text-right">
        <h1 className={H1}>Formulytics</h1>
        <p className="font-alumni-sans text-[17px] text-f1-lav">
          ML model internals, accuracy metrics, and feature analysis
        </p>
      </div>

      <div className={PANEL}>
        <div className="flex items-center gap-3 mb-4">
          <i className="fa-solid fa-diagram-project text-f1-red text-[18px]" />
          <h2 className={H2}>How Formulytics Works</h2>
        </div>
        <div className="grid grid-cols-4 gap-0">
          {HOW_IT_WORKS_STEPS.map((s, i) => (
            <div
              key={s.step}
              className={`relative p-5 ${i < 3 ? "border-r border-f1-steel-12" : ""}`}
            >
              <div className="flex items-center gap-2 mb-3">
                <span className="font-zen-dots text-[10px] text-f1-red opacity-60">{s.step}</span>
                <div className="h-px flex-1 bg-f1-red-15" />
                <i className={s.icon + " text-f1-red text-[14px]"} />
              </div>
              <p className="font-zen-dots text-[12px] text-white font-normal mb-2">{s.label}</p>
              <p className="font-alumni-sans text-[12px] text-f1-lav leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
        <div className={BORDER} />
      </div>
    </>
  );
}
