"use client";

import { H1 } from "@/components/layout";

/* ==================== Intro ==================== */
export function Intro() {
  return (
    <div
      className="relative text-right rounded-xl py-6 px-6 overflow-hidden border border-f1-steel-12"
      style={{ background: "linear-gradient(105deg,var(--color-f1-red-06) 0%,transparent 60%)" }}
    >
      <div className="absolute inset-0 diag-stripes opacity-50 rounded-xl" />
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-f1-red rounded-l-xl" />
      <div className="relative">
        <h1 className={H1}>Race Simulation</h1>
        <p className="font-alumni-sans text-[17px] text-f1-lav">
          Real-time replay · Session-linked what-if · Predictive demo race
        </p>
      </div>
    </div>
  );
}
