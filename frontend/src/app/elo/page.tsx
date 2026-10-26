"use client";

import { useState } from "react";
import { Intro, type EloView } from "@/components/elo/Intro";
import { Rankings } from "@/components/elo/Rankings";
import { HowCalculated } from "@/components/elo/HowCalculated";
import { PAGE, INNER } from "@/components/layout";

/* ==================== ELO Page ==================== */
export default function EloPage() {
  const [view, setView] = useState<EloView>("rankings");

  return (
    <main className={PAGE}>
      <Intro view={view} onViewChange={setView} />
      <div className={INNER}>{view === "rankings" ? <Rankings /> : <HowCalculated />}</div>
    </main>
  );
}
