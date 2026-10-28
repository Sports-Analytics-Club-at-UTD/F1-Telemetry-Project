"use client";

import { useState } from "react";
import { PAGE, INNER } from "@/components/layout";
import { PageHero } from "@/components/shared/PageHero";
import { Rankings } from "@/components/elo/Rankings";
import { HowCalculated } from "@/components/elo/HowCalculated";

type EloView = "rankings" | "method";
const TABS: { id: EloView; label: string; watermark: string }[] = [
  { id: "rankings", label: "Rankings", watermark: "Ratings" },
  { id: "method", label: "How it works", watermark: "Formula" },
];

/* ==================== ELO Page ==================== */
export default function EloPage() {
  const [view, setView] = useState<EloView>("rankings");

  return (
    <main className={PAGE}>
      <PageHero title="ELO" tabs={TABS} active={view} onChange={setView} />
      <div className={INNER}>
        {view === "rankings" && <Rankings />}
        {view === "method" && <HowCalculated />}
      </div>
    </main>
  );
}
