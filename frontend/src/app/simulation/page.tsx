"use client";

import { useState } from "react";
import { PAGE, INNER } from "@/components/layout";
import { PageHero } from "@/components/shared/PageHero";
import F1ReplayRoot from "@/components/simulation/F1ReplayRoot";
import { SimulationChrome } from "@/components/simulation/SimulationChrome";
import { WhatIf } from "@/components/simulation/WhatIf";

type SimulationView = "simulation" | "whatif";
const TABS: { id: SimulationView; label: string; watermark: string }[] = [
  { id: "simulation", label: "Race Simulation", watermark: "Replay" },
  { id: "whatif", label: "What If", watermark: "What If" },
];

/* ==================== Simulation Page ==================== */
export default function SimulationPage() {
  const [view, setView] = useState<SimulationView>("simulation");

  return (
    <main className={PAGE}>
      <PageHero title="Simulation" tabs={TABS} active={view} onChange={setView} />
      <div className={INNER}>
        <F1ReplayRoot
          showReplay={view === "simulation"}
          renderSessionForm={(rp) => (view === "whatif" ? <WhatIf p={rp} /> : <SimulationChrome p={rp} />)}
        />
      </div>
    </main>
  );
}
