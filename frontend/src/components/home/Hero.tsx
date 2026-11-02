"use client";

import Link from "next/link";
import { ArrowUpRight, Play } from "lucide-react";
import { StatStrip } from "@/components/shared/StatStrip";

const heroVideo = "/images/f1-hero.mp4";
const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== Hero ==================== */
export function Hero() {
  return (
    <section className="relative flex min-h-[min(calc(100vh-64px),920px)] flex-col justify-end overflow-hidden border-b border-line bg-carbon">
      <video
        autoPlay
        muted
        loop
        playsInline
        disablePictureInPicture
        x-webkit-airplay="deny"
        controlsList="nodownload nofullscreen noremoteplayback"
        className="absolute inset-0 h-full w-full object-cover object-center opacity-35 motion-reduce:hidden"
        aria-hidden="true"
      >
        <source src={heroVideo} type="video/mp4" />
      </video>

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg,color-mix(in srgb,var(--color-red) 10%,transparent) 0%,transparent 35%,rgba(8,8,10,0.75) 72%,var(--color-carbon) 100%)",
        }}
      />
      <div className="absolute inset-0 film-grain opacity-[0.05] mix-blend-overlay pointer-events-none" />

      {/* ==================== Outline Watermark ==================== */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[52px] top-[18%] select-none whitespace-nowrap"
        style={{ opacity: 0.12 }}
      >
        <span
          className="block pl-[0.12em] font-chakra-petch font-bold uppercase italic leading-none animate-fade-in motion-reduce:animate-none"
          style={{
            fontSize: "clamp(80px, 13vw, 220px)",
            color: "transparent",
            WebkitTextStroke: "2px var(--color-red)",
          }}
        >
          Formula 1
        </span>
      </div>

      <div className="relative pb-12 px-[52px]">
        <p className="flex items-center gap-3 font-plex-mono text-[12px] font-semibold uppercase tracking-[0.28em] text-red animate-fade-up motion-reduce:animate-none">
          <span className="h-[2px] w-[30px] -skew-x-[25deg] bg-red" />
          Advanced analytics platform
        </p>
        <h1
          className="mt-3 font-chakra-petch text-[112px] font-bold uppercase italic leading-[0.9] tracking-[-0.02em] text-paper animate-fade-up motion-reduce:animate-none"
          style={{ animationDelay: "80ms" }}
        >
          Track<span className="text-red">Sense</span>
        </h1>
        <p
          className="mt-4 font-plex-mono text-[13px] uppercase tracking-[0.22em] text-mute animate-fade-up motion-reduce:animate-none"
          style={{ animationDelay: "160ms" }}
        >
          ML predictive modelling · Formula 1 simulation
        </p>

        <div
          className="mt-8 flex items-center gap-3 animate-fade-up motion-reduce:animate-none"
          style={{ animationDelay: "240ms" }}
        >
          <Link
            href="/simulation"
            className="group inline-flex items-center gap-2.5 bg-red px-6 py-3 font-plex-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-paper hover:brightness-110"
            style={{ transition: `filter 0.3s ease` }}
          >
            <Play size={14} strokeWidth={2} />
            Start simulation
          </Link>
          <Link
            href="/elo"
            className="group inline-flex items-center gap-2.5 border border-line bg-carbon-2/60 px-6 py-3 font-plex-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-paper transition-colors duration-300 hover:border-line-2"
          >
            ELO rankings
            <ArrowUpRight
              size={14}
              strokeWidth={2}
              className="group-hover:-translate-y-[2px] group-hover:translate-x-[2px]"
              style={{ transition: `translate 0.4s ${EASE}` }}
            />
          </Link>
        </div>

        <StatStrip
          className="mt-10 animate-fade-up motion-reduce:animate-none"
          cells={[
            { label: "Season", value: "2026" },
            { label: "Circuits", value: "24 tracks mapped" },
            { label: "Simulation", value: "10,000 runs / weekend" },
            { label: "ELO history", value: "Every race since 1994" },
          ]}
        />
      </div>
    </section>
  );
}
