"use client";

import { useEffect, useRef, useState } from "react";
import F1ReplayRoot from "@/components/simulation/F1ReplayRoot";
import { PageHero } from "@/components/shared/PageHero";
import { SimulationChrome } from "@/components/simulation/SimulationChrome";
import { WhatIf } from "@/components/simulation/WhatIf";
import { WHAT_IF_TAB_SESSION_ROUND, WHAT_IF_TAB_SESSION_YEAR } from "@/data/simulation/constants";
import { PAGE, INNER } from "@/components/layout";

type SimulationTabId = "simulation" | "whatif";

const TABS: { id: SimulationTabId; label: string; watermark: string }[] = [
  { id: "simulation", label: "Race Simulation", watermark: "Replay" },
  { id: "whatif", label: "What If", watermark: "What If" },
];

/* ==================== Simulation Page ==================== */
export default function SimulationPage() {
  const [activeTab, setActiveTab] = useState<SimulationTabId>("simulation");
  const whatIfSessionPresetRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (activeTab !== "whatif") return;
    whatIfSessionPresetRef.current?.();
  }, [activeTab]);

  return (
    <main className={PAGE}>
      <PageHero title="Simulation" tabs={TABS} active={activeTab} onChange={setActiveTab} />
      <div className={INNER}>
        <F1ReplayRoot
          showReplay={activeTab === "simulation"}
          renderSessionForm={(rp) => {
            whatIfSessionPresetRef.current = () => {
              rp.setYear(WHAT_IF_TAB_SESSION_YEAR);
              rp.setRoundNum(WHAT_IF_TAB_SESSION_ROUND);
            };
            return (
              <div className="flex flex-col gap-5">
                <SimulationChrome p={rp} />
                {activeTab === "whatif" && <WhatIf p={rp} />}
              </div>
            );
          }}
        />
      </div>
    </main>
  );
}
