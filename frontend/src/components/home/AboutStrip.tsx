"use client";

import Link from "next/link";

/* ==================== About Strip ==================== */
export function AboutStrip() {
  return (
    <div
      className="relative rounded-xl overflow-hidden p-8 flex items-center gap-8 animate-slide-right"
      style={{
        background:
          "linear-gradient(105deg,var(--color-f1-surface) 0%,var(--color-f1-steel-15) 60%,var(--color-f1-surface) 100%)",
        border: "1px solid var(--color-f1-steel-25)",
      }}
    >
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-f1-red rounded-l-xl" />

      <div className="relative flex-1">
        <p className="font-alumni-sans text-[11px] text-f1-steel tracking-[3px] uppercase mb-1">
          About TrackSense
        </p>
        <h2 className="font-zen-dots text-2xl text-white font-normal mb-2">
          Where Data Meets the Track
        </h2>
        <p className="font-alumni-sans text-[14px] text-f1-lav leading-relaxed max-w-2xl">
          TrackSense combines machine learning, real-time telemetry and advanced statistical
          modelling to provide deep insight into race performance and predictive outcomes. A custom
          F1-adapted ELO system and simulation engine running 10,000 scenarios per race weekend.
        </p>
      </div>

      <div className="relative shrink-0 text-right">
        <p className="font-zen-dots text-[48px] leading-none text-f1-red opacity-20">F1</p>
        <Link
          href="/about"
          className="font-alumni-sans text-sm font-bold tracking-[1px] uppercase px-4 py-2 rounded-lg inline-block mt-2 transition-all duration-150 hover:scale-105 bg-f1-steel-15 text-f1-steel"
          style={{
            border: "1px solid var(--color-f1-steel-35)",
            textDecoration: "none",
          }}
        >
          Learn More →
        </Link>
      </div>
    </div>
  );
}
