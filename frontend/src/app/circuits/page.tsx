"use client";

import DRSSweep from "@/components/shared/DRSSweep";
import { PAGE, INNER } from "@/components/layout";
import { Intro } from "@/components/circuits/Intro";
import { CircuitGrid } from "@/components/circuits/CircuitGrid";

/* ==================== Circuits Page ==================== */
export default function CircuitsPage() {
  return (
    <div className={PAGE}>
      <DRSSweep delay={80} />
      <div className={INNER}>
        <Intro />
        <CircuitGrid />
      </div>
    </div>
  );
}
