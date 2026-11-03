"use client";

import { useState } from "react";
import { PAGE, INNER } from "@/components/layout";
import { PageHero } from "@/components/shared/PageHero";
import { Teams } from "@/components/constructors/Teams";
import { Technical } from "@/components/constructors/Technical";
import { Developments } from "@/components/constructors/Developments";

type ConstructorsView = "teams" | "technical" | "developments";
const TABS: { id: ConstructorsView; label: string; watermark: string }[] = [
  { id: "teams", label: "Teams", watermark: "Standings" },
  { id: "technical", label: "Technical", watermark: "Technical" },
  { id: "developments", label: "Developments", watermark: "Upgrades" },
];

/* ==================== Constructors Page ==================== */
export default function ConstructorsPage() {
  const [view, setView] = useState<ConstructorsView>("teams");

  return (
    <main className={PAGE}>
      <PageHero title="Constructors" tabs={TABS} active={view} onChange={setView} />
      <div className={INNER}>
        {view === "teams" && <Teams />}
        {view === "technical" && <Technical />}
        {view === "developments" && <Developments />}
      </div>
    </main>
  );
}
