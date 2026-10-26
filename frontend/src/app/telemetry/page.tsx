"use client";

import { Intro } from "@/components/telemetry/Intro";
import { ComingSoon } from "@/components/telemetry/ComingSoon";
import { PAGE, INNER } from "@/components/layout";

/* ==================== Telemetry Page ==================== */
export default function TelemetryPage() {
  return (
    <main className={PAGE}>
      <Intro />
      <div className={INNER}>
        <ComingSoon />
      </div>
    </main>
  );
}
