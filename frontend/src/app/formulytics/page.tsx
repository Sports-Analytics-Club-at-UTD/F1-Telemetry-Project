"use client";

import { Intro } from "@/components/formulytics/Intro";
import { HowItWorks } from "@/components/formulytics/HowItWorks";
import { Accuracy } from "@/components/formulytics/Accuracy";
import { FeatureImportance } from "@/components/formulytics/FeatureImportance";
import { CircuitAccuracy } from "@/components/formulytics/CircuitAccuracy";
import { EloWeights } from "@/components/formulytics/EloWeights";
import { TrainingSummary } from "@/components/formulytics/TrainingSummary";
import { PAGE, INNER } from "@/components/layout";

/* ==================== Formulytics Page ==================== */
export default function FormulyticsPage() {
  return (
    <main className={PAGE}>
      <Intro />
      <div className={INNER}>
        <HowItWorks />
        <div className="grid grid-cols-2 items-start gap-3">
          <Accuracy />
          <FeatureImportance />
        </div>
        <div className="grid grid-cols-2 items-start gap-3">
          <CircuitAccuracy />
          <EloWeights />
        </div>
        <TrainingSummary />
      </div>
    </main>
  );
}
