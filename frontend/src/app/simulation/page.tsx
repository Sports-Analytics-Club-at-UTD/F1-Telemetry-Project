"use client";

import { useState } from "react";
import F1ReplayRoot from "@/components/simulation/F1ReplayRoot";
import { PageHero } from "@/components/shared/PageHero";
import { SimulationChrome } from "@/components/simulation/SimulationChrome";
import { WhatIf } from "@/components/simulation/WhatIf";
import { PAGE, INNER } from "@/components/layout";

type SimulationTabId = "simulation" | "whatif";

const TABS: { id: SimulationTabId; label: string; watermark: string }[] = [
  { id: "simulation", label: "Race Simulation", watermark: "Replay" },
  { id: "whatif", label: "What If", watermark: "What If" },
];

/* ==================== Simulation Page ==================== */
export default function SimulationPage() {
  const [activeTab, setActiveTab] = useState<SimulationTabId>("simulation");

  return (
    <main className={PAGE}>
      <PageHero title="Simulation" tabs={TABS} active={activeTab} onChange={setActiveTab} />
      <div className={INNER}>
        <F1ReplayRoot
          showReplay={activeTab === "simulation"}
          renderSessionForm={(rp) => (activeTab === "whatif" ? <WhatIf p={rp} /> : <SimulationChrome p={rp} />)}
        />
      </div>
    </main>
  );
}
