"use client";

import { useEffect, useRef, useState } from "react";
import DRSSweep from "@/components/shared/DRSSweep";
import SectionDivider from "@/components/shared/SectionDivider";
import F1ReplayRoot from "@/components/simulation/F1ReplayRoot";
import { Intro } from "@/components/simulation/Intro";
import { TabBar, type SimulationTabId } from "@/components/simulation/TabBar";
import { SimulationChrome } from "@/components/simulation/SimulationChrome";
import { WhatIf } from "@/components/simulation/WhatIf";
import {
  WHAT_IF_TAB_SESSION_ROUND,
  WHAT_IF_TAB_SESSION_YEAR,
} from "@/data/simulation/constants";
import { PAGE, INNER } from "@/components/layout";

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
      <DRSSweep delay={80} />
      <div className={INNER}>
        <Intro />
        <SectionDivider variant="sector" label="Race Engine" />
        <TabBar activeTab={activeTab} setActiveTab={setActiveTab} />
        <SectionDivider variant="sector" label="Telemetry" />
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
