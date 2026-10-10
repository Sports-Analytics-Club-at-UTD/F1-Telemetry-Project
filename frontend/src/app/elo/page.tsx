"use client";

import DRSSweep from "@/components/shared/DRSSweep";
import { Intro } from "@/components/elo/Intro";
import { Rankings } from "@/components/elo/Rankings";
import { HowCalculated } from "@/components/elo/HowCalculated";
import { PAGE, INNER } from "@/components/layout";

/* ==================== ELO Page ==================== */
export default function EloPage() {
  return (
    <main className={PAGE}>
      <DRSSweep delay={80} />
      <Intro />
      <div className={INNER}>
        <Rankings />
        <HowCalculated />
      </div>
    </main>
  );
}
