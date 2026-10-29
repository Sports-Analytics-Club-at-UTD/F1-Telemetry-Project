"use client";

import { PAGE, INNER } from "@/components/layout";
import { Hero } from "@/components/home/Hero";
import { VelocityStrip } from "@/components/home/VelocityStrip";
import { QuickLinks } from "@/components/home/QuickLinks";
import { Features } from "@/components/home/Features";
import { AboutStrip } from "@/components/home/AboutStrip";
import { KeyFeatures } from "@/components/home/KeyFeatures";

/* ==================== Home Page ==================== */
export default function HomePage() {
  return (
    <main className={PAGE}>
      <Hero />
      <VelocityStrip />
      <QuickLinks />
      <div className={`${INNER} gap-10`}>
        <Features />
        <AboutStrip />
        <KeyFeatures />
      </div>
    </main>
  );
}
