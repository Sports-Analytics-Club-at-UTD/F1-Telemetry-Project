"use client";

import { PAGE_HEADER, H1, META } from "@/components/layout";

/* ==================== Intro ==================== */
export function Intro() {
  return (
    <div
      className={PAGE_HEADER}
      style={{
        background:
          "linear-gradient(105deg,var(--color-f1-base) 0%,var(--color-f1-lav-08) 50%,var(--color-f1-base) 100%)",
      }}
    >
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-f1-red" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <p className={`${META} text-[11px] tracking-[3px] uppercase mb-1 text-f1-steel`}>
            Platform overview
          </p>
          <h1 className={H1}>About TrackSense</h1>
          <p className={`${META} mt-2 text-[15px]`}>
            TrackSense is a Formula 1 analytics platform combining machine learning, real-time
            telemetry and advanced statistical modelling to provide deep insight into race
            performance and predictive outcomes. At its core is a custom ELO rating system adapted
            specifically for F1&apos;s unique competitive structure; factoring in teammate
            comparisons, grid penalties, DNFs and qualifying pace — not just race wins. Alongside it
            sits a stochastic simulation engine running thousands of race scenarios per weekend.
            Every number on this platform is designed to connect to live backend data. The
            architecture deliberately separates mock data from API calls; each page has a clearly
            marked integration point requiring a single line change.
          </p>
        </div>
        <div className="hidden sm:flex items-baseline gap-1 shrink-0 font-zen-dots text-[26px]">
          <span className="text-white">TRACK</span>
          <span className="text-f1-red">SENSE</span>
        </div>
      </div>
    </div>
  );
}
