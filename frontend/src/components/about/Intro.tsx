"use client";

import { PageHero } from "@/components/shared/PageHero";
import { StatStrip } from "@/components/shared/StatStrip";
import { IMPACT_STATS } from "@/data/about/impactStats";

/* ==================== Intro ==================== */
export function Intro() {
  return (
    <PageHero title="About" watermark="TrackSense">
      <StatStrip
        cells={IMPACT_STATS.map((s) => ({
          label: s.label,
          value: `${s.value.toFixed(s.decimals)}${s.suffix}`,
        }))}
      />
    </PageHero>
  );
}
