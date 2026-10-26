"use client";

import { useState } from "react";
import { PAGE, INNER } from "@/components/layout";
import { Intro, type ConstructorsView } from "@/components/constructors/Intro";
import { Teams } from "@/components/constructors/Teams";
import { Technical } from "@/components/constructors/Technical";
import { Developments } from "@/components/constructors/Developments";

/* ==================== Constructors Page ==================== */
export default function ConstructorsPage() {
  const [view, setView] = useState<ConstructorsView>("standings");

  return (
    <main className={PAGE}>
      <Intro view={view} onViewChange={setView} />
      <div className={INNER}>
        {view === "standings" && <Teams />}
        {view === "technical" && <Technical />}
        {view === "developments" && <Developments />}
      </div>
    </main>
  );
}
