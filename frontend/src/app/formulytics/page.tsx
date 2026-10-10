"use client";

import DRSSweep from "@/components/shared/DRSSweep";
import { Intro } from "@/components/formulytics/Intro";
import { HowItWorks } from "@/components/formulytics/HowItWorks";
import { Accuracy } from "@/components/formulytics/Accuracy";
import { FeatureImportance } from "@/components/formulytics/FeatureImportance";
import { CircuitAccuracy } from "@/components/formulytics/CircuitAccuracy";
import { EloWeights } from "@/components/formulytics/EloWeights";
import { TrainingSummary } from "@/components/formulytics/TrainingSummary";
import SectionDivider from "@/components/shared/SectionDivider";
import { PAGE, INNER } from "@/components/layout";

/* ==================== Formulytics Page ==================== */
export default function FormulyticsPage() {
  return (
    <main className={PAGE}>
      <DRSSweep delay={80} />
      <Intro />
      <div className={INNER}>
        <HowItWorks />
        <SectionDivider variant="slash" />
        <div className="grid grid-cols-2 gap-4">
          <Accuracy />
          <FeatureImportance />
        </div>
        <SectionDivider variant="data" />
        <div className="grid grid-cols-2 gap-4">
          <CircuitAccuracy />
          <EloWeights />
        </div>
        <TrainingSummary />
      </div>
    </main>
  );
}
