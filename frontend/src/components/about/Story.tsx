"use client";

import { RED, STEEL } from "@/components/layout";
import { Reveal } from "@/components/about/shared/Reveal";
import { SectionTitle } from "@/components/about/shared/SectionTitle";

/* ==================== Story ==================== */
export function Story() {
  return (
    <Reveal>
      <section>
        <SectionTitle label="Our Story" title="Why We Built TrackSense" color={RED} />
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">
          <div
            className="rounded-2xl border p-7"
            style={{ borderColor: `${RED}33`, background: "var(--color-f1-red-06)" }}
          >
            <p className="font-alumni-sans text-[13px] font-bold uppercase tracking-[3px] mb-3 text-f1-red">
              The Problem
            </p>
            <p className="font-alumni-sans text-[18px] leading-relaxed text-f1-lav">
              Formula 1 generates enormous volumes of data every race weekend: telemetry, sector
              times and tyre compounds; yet most public platforms only surface simple race results
              and standings. The deeper analytical story stays buried.
            </p>
          </div>
          <div
            className="rounded-2xl border p-7"
            style={{ borderColor: `${STEEL}33`, background: "var(--color-f1-steel-05)" }}
          >
            <p className="font-alumni-sans text-[13px] font-bold uppercase tracking-[3px] mb-3 text-f1-steel">
              Our Solution
            </p>
            <p className="font-alumni-sans text-[18px] leading-relaxed text-f1-lav">
              TrackSense brings the full analytical stack: raw telemetry ingestion, a custom
              F1-adapted ELO rating system, race simulation and gradient-boosted ML predictions;
              into a single platform for enthusiasts and analysts alike.
            </p>
          </div>
        </div>
      </section>
    </Reveal>
  );
}
