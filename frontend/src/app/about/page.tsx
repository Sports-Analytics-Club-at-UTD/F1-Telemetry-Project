"use client";

import { PAGE, INNER } from "@/components/layout";
import { PageHero } from "@/components/shared/PageHero";
import { StatStrip } from "@/components/shared/StatStrip";
import { Story } from "@/components/about/Story";
import { Differentiators } from "@/components/about/Differentiators";
import { MlEngine } from "@/components/about/MlEngine";
import { Footer } from "@/components/about/Footer";
import { Divider } from "@/components/about/shared/Divider";
import { IMPACT_STATS } from "@/data/about/impactStats";

const STATS = IMPACT_STATS.map((s) => ({ label: s.label, value: `${s.value.toFixed(s.decimals)}${s.suffix}` }));

/* ==================== About Page ==================== */
export default function AboutPage() {
  return (
    <main className={PAGE}>
      <PageHero title="About" watermark="TrackSense">
        <StatStrip cells={STATS} />
      </PageHero>
      <div className={INNER}>
        <Story />
        <Divider />
        <Differentiators />
        <Divider />
        <MlEngine />
        <Footer />
      </div>
    </main>
  );
}
