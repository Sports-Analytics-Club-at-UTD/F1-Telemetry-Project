"use client";

import Link from "next/link";
import SpeedLines from "@/components/shared/SpeedLines";

const heroVideo = "/images/f1-hero.mp4";

/* ==================== Hero ==================== */
export function Hero() {
  return (
    <section className="relative h-screen overflow-hidden bg-f1-ink">
      <video
        autoPlay
        muted
        loop
        playsInline
        disablePictureInPicture
        x-webkit-airplay="deny"
        controlsList="nodownload nofullscreen noremoteplayback"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-40"
      >
        <source src={heroVideo} type="video/mp4" />
      </video>

      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 0%, var(--color-f1-ink-25) 55%, var(--color-f1-ink-75) 100%)",
        }}
      />

      <SpeedLines color="var(--color-f1-red)" count={22} opacity={0.07} speed={0.8} />

      <div className="absolute top-10 left-[120px] flex items-center gap-3 animate-slide-down delay-100">
        <div className="h-[2px] w-8 bg-f1-red" />
        <p className="font-alumni-sans font-bold text-[13px] text-f1-lav tracking-[4px] uppercase">
          Advanced Analytics Platform
        </p>
      </div>

      <div className="absolute bottom-[80px] right-[60px] text-right animate-slide-left delay-200">
        <div className="flex items-baseline gap-0 mb-3 justify-end">
          <span className="font-zen-dots text-[76px] leading-none text-white tracking-[-3px] animate-flash-red delay-300">
            TRACK
          </span>
          <span className="font-zen-dots text-[76px] leading-none text-f1-red tracking-[-3px] animate-flash-red delay-400">
            SENSE
          </span>
        </div>

        <p className="font-alumni-sans text-[18px] text-f1-lav uppercase tracking-[3px] mb-5 animate-slide-left delay-400">
          ML Predictive Modelling · Formula 1 Simulation
        </p>

        <div className="flex gap-3 justify-end animate-slide-up delay-500">
          <Link
            href="/simulation"
            className="font-zen-dots text-[12px] text-white px-5 py-2.5 rounded-lg transition-all duration-150 hover:brightness-110 hover:scale-105 bg-f1-red"
            style={{
              border: "1px solid var(--color-f1-red-60)",
              textDecoration: "none",
            }}
          >
            ▶ Start Simulation
          </Link>
          <Link
            href="/elo"
            className="font-zen-dots text-[12px] px-5 py-2.5 rounded-lg transition-all duration-150 hover:scale-105 bg-f1-steel-12 text-f1-steel"
            style={{
              border: "1px solid var(--color-f1-steel-35)",
              textDecoration: "none",
            }}
          >
            ELO Rankings →
          </Link>
        </div>
      </div>
    </section>
  );
}
