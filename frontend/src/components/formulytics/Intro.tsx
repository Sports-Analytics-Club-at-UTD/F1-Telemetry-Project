"use client";

import { PAGE_HEADER } from "@/components/layout";

/* ==================== Intro ==================== */
export function Intro() {
  return (
    <div
      className={PAGE_HEADER}
      style={{
        background:
          "linear-gradient(105deg,var(--color-f1-base) 0%,var(--color-f1-red-06) 50%,var(--color-f1-base) 100%)",
      }}
    >
      <div className="absolute inset-0 diag-stripes opacity-50" />
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-f1-red" />
      <div className="relative flex items-end justify-between">
        <div>
          <p className="font-alumni-sans text-[11px] text-f1-steel tracking-[3px] uppercase mb-1">
            ML Model · 2026 Season
          </p>
          <div className="flex items-baseline gap-2">
            <h1 className="font-zen-dots text-[32px] text-white font-normal">Formulytics</h1>
            <span className="font-alumni-sans text-[13px] text-f1-red font-semibold">
              Model Performance Dashboard
            </span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="font-alumni-sans text-[11px] text-f1-steel uppercase tracking-[2px]">
              Overall Accuracy
            </p>
            <p className="font-alumni-sans-inline text-[28px] text-f1-red leading-none">91.8%</p>
          </div>
          <div className="h-12 w-px bg-f1-steel-20" />
          <div className="text-right">
            <p className="font-alumni-sans text-[11px] text-f1-steel uppercase tracking-[2px]">
              Training Races
            </p>
            <p className="font-alumni-sans-inline text-[28px] text-white leading-none">480</p>
          </div>
        </div>
      </div>
    </div>
  );
}
