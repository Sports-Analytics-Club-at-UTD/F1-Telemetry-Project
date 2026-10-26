"use client";

import { PageHero } from "@/components/shared/PageHero";
import { StatStrip } from "@/components/shared/StatStrip";
import { ACCURACY_OVERALL, TRAINING_SUMMARY_STATS } from "@/data/formulytics/page";

/* ==================== Intro ==================== */
export function Intro() {
  const winner = ACCURACY_OVERALL.find((a) => a.label === "Race Winner");
  const podium = ACCURACY_OVERALL.find((a) => a.label.startsWith("Podium"));
  const stat = (label: string) => TRAINING_SUMMARY_STATS.find((s) => s.label === label)?.value ?? "—";

  return (
    <PageHero title="Formulytics" watermark="Model">
      <StatStrip
        cells={[
          { label: "Race winner accuracy", value: `${winner?.pct ?? "—"}%` },
          { label: "Podium accuracy", value: `${podium?.pct ?? "—"}%` },
          { label: "Training races", value: stat("Races") },
          { label: "Features", value: stat("Features") },
        ]}
      />
    </PageHero>
  );
}
