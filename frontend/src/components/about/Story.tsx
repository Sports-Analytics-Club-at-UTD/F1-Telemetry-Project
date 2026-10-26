"use client";

import { MONO_LABEL, PANEL_COPY } from "@/components/layout";
import { Reveal } from "@/components/about/shared/Reveal";
import { SectionTitle } from "@/components/about/shared/SectionTitle";

/* ==================== Story ==================== */
export function Story() {
  return (
    <Reveal>
      <section>
        <SectionTitle label="Our story" title="Why we built TrackSense" />
        <p className={`${PANEL_COPY} mb-4 max-w-[900px]`}>
          TrackSense is a Formula 1 analytics platform combining machine learning, real-time telemetry and advanced
          statistical modelling to provide deep insight into race performance and predictive outcomes. At its core is a
          custom ELO rating system adapted specifically for F1&apos;s unique competitive structure; factoring in
          teammate comparisons, grid penalties, DNFs and qualifying pace — not just race wins. Alongside it sits a
          stochastic simulation engine running thousands of race scenarios per weekend. Every number on this platform is
          designed to connect to live backend data. The architecture deliberately separates mock data from API calls;
          each page has a clearly marked integration point requiring a single line change.
        </p>
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-[10px] border border-line bg-line lg:grid-cols-2">
          <div className="flex flex-col gap-3 bg-carbon-2 p-7">
            <p className="flex items-center gap-3 font-plex-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-red">
              <span className="h-[2px] w-[22px] -skew-x-[25deg] bg-red" />
              The problem
            </p>
            <p className={PANEL_COPY}>
              Formula 1 generates enormous volumes of data every race weekend: telemetry, sector times and tyre
              compounds; yet most public platforms only surface simple race results and standings. The deeper analytical
              story stays buried.
            </p>
          </div>
          <div className="flex flex-col gap-3 bg-carbon-2 p-7">
            <p className={MONO_LABEL}>Our solution</p>
            <p className={PANEL_COPY}>
              TrackSense brings the full analytical stack: raw telemetry ingestion, a custom F1-adapted ELO rating
              system, race simulation and gradient-boosted ML predictions; into a single platform for enthusiasts and
              analysts alike.
            </p>
          </div>
        </div>
      </section>
    </Reveal>
  );
}
