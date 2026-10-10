"use client";

import DRSSweep from "@/components/shared/DRSSweep";
import { Intro } from "@/components/telemetry/Intro";
import { ComingSoon } from "@/components/telemetry/ComingSoon";
import { PAGE, INNER } from "@/components/layout";

/* ==================== Telemetry Page ==================== */
export default function TelemetryPage() {
  return (
    <main className={PAGE}>
      <DRSSweep delay={80} />
      <div className={INNER}>
        <Intro />
        <ComingSoon />
      </div>
    </main>
  );
}
