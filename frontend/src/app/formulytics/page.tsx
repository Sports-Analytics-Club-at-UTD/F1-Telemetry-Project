"use client";

import { PAGE, INNER } from "@/components/layout";
import { PageHero } from "@/components/shared/PageHero";
import { StatStrip } from "@/components/shared/StatStrip";
import { HowItWorks } from "@/components/formulytics/HowItWorks";
import { Accuracy } from "@/components/formulytics/Accuracy";
import { FeatureImportance } from "@/components/formulytics/FeatureImportance";
import { CircuitAccuracy } from "@/components/formulytics/CircuitAccuracy";
import { EloWeights } from "@/components/formulytics/EloWeights";
import { TrainingSummary } from "@/components/formulytics/TrainingSummary";
import { ACCURACY_OVERALL, TRAINING_SUMMARY_STATS } from "@/data/formulytics/page";

const accuracy = (match: (label: string) => boolean) => ACCURACY_OVERALL.find((a) => match(a.label))?.pct ?? "—";
const training = (label: string) => TRAINING_SUMMARY_STATS.find((s) => s.label === label)?.value ?? "—";
const STATS = [
  { label: "Race winner accuracy", value: `${accuracy((l) => l === "Race Winner")}%` },
  { label: "Podium accuracy", value: `${accuracy((l) => l.startsWith("Podium"))}%` },
  { label: "Training races", value: training("Races") },
  { label: "Features", value: training("Features") },
];

/* ==================== Formulytics Page ==================== */
export default function FormulyticsPage() {
  return (
    <main className={PAGE}>
      <PageHero title="Formulytics" watermark="Model">
        <StatStrip cells={STATS} />
      </PageHero>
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
