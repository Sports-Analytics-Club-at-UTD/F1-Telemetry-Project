"use client";

import DRSSweep from "@/components/shared/DRSSweep";
import { Hero } from "@/components/home/Hero";
import { VelocityStrip } from "@/components/home/VelocityStrip";
import { QuickLinks } from "@/components/home/QuickLinks";
import { Features } from "@/components/home/Features";
import { AboutStrip } from "@/components/home/AboutStrip";
import { KeyFeatures } from "@/components/home/KeyFeatures";
import { INNER } from "@/components/layout";

/* ==================== Home Page ==================== */
export default function HomePage() {
  return (
    <main className="ml-[90px] bg-f1-deep">
      <DRSSweep delay={80} />
      <Hero />
      <VelocityStrip />
      <QuickLinks />
      <div className={INNER}>
        <Features />
        <AboutStrip />
        <KeyFeatures />
      </div>
    </main>
  );
}
