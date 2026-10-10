"use client";

import { PAGE_HEADER } from "@/components/layout";

/* ==================== Intro ==================== */
export function Intro() {
  return (
    <div
      className={PAGE_HEADER}
      style={{
        background:
          "linear-gradient(105deg,var(--color-f1-base) 0%,var(--color-f1-steel-08) 50%,var(--color-f1-base) 100%)",
      }}
    >
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-f1-red" />
      <div className="relative flex items-end justify-between">
        <div>
          <p className="font-alumni-sans text-[11px] text-f1-steel tracking-[3px] uppercase mb-1">
            2026 Season
          </p>
          <h1 className="font-zen-dots text-[32px] text-white font-normal">
            Constructor Standings
          </h1>
        </div>
        <span className="font-alumni-sans text-sm text-f1-lav border border-f1-steel-25 rounded-lg py-1.5 px-4">
          🏆 After Monaco GP · Round 7
        </span>
      </div>
    </div>
  );
}
