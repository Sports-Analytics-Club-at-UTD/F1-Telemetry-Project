"use client";

import { PAGE, INNER } from "@/components/layout";
import { PageHero } from "@/components/shared/PageHero";
import { ComingSoon } from "@/components/telemetry/ComingSoon";

/* ==================== Telemetry Page ==================== */
export default function TelemetryPage() {
  return (
    <main className={PAGE}>
      <PageHero title="Stats" watermark="Telemetry" />
      <div className={INNER}>
        <ComingSoon />
      </div>
    </main>
  );
}
