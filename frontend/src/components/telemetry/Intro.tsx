"use client";

import { H1 } from "@/components/layout";

/* ==================== Intro ==================== */
export function Intro() {
  return (
    <div className="text-right">
      <h1 className={H1}>Stats</h1>
      <p className="font-alumni-sans text-[17px] text-f1-lav">
        Season statistics and telemetry data
      </p>
    </div>
  );
}
