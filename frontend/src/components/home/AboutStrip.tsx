"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { MONO_LABEL, PANEL_COPY } from "@/components/layout";

const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== About Strip ==================== */
export function AboutStrip() {
  return (
    <div className="relative flex items-center gap-8 overflow-hidden rounded-[10px] border border-line bg-carbon-2 p-8 animate-fade-up motion-reduce:animate-none">
      <div className="absolute inset-0 film-grain opacity-[0.05] mix-blend-overlay pointer-events-none" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 top-1/2 -translate-y-1/2 select-none font-chakra-petch font-bold italic leading-none"
        style={{ fontSize: 180, color: "transparent", WebkitTextStroke: "2px var(--color-red)", opacity: 0.12 }}
      >
        F1
      </div>

      <div className="relative flex-1">
        <p className={`${MONO_LABEL} mb-2`}>About TrackSense</p>
        <h2 className="font-chakra-petch text-[34px] font-bold uppercase italic leading-[0.95] tracking-[-0.015em] text-paper">
          Where data meets the track
        </h2>
        <p className={`${PANEL_COPY} mt-3 max-w-2xl`}>
          TrackSense combines machine learning, real-time telemetry and advanced statistical modelling to provide deep
          insight into race performance and predictive outcomes. A custom F1-adapted ELO system and simulation engine
          running 10,000 scenarios per race weekend.
        </p>
      </div>

      <Link
        href="/about"
        className="group relative inline-flex shrink-0 items-center gap-2.5 border border-line px-5 py-3 font-plex-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-paper transition-colors duration-300 hover:border-red hover:text-red"
      >
        Learn more
        <ArrowUpRight
          size={14}
          strokeWidth={2}
          className="group-hover:-translate-y-[2px] group-hover:translate-x-[2px]"
          style={{ transition: `translate 0.4s ${EASE}` }}
        />
      </Link>
    </div>
  );
}
