"use client";

import { useMemo, useState } from "react";
import { PAGE, INNER } from "@/components/layout";
import { PageHero } from "@/components/shared/PageHero";
import { HeadToHead } from "@/components/performance/HeadToHead";
import { DriverCards } from "@/components/performance/DriverCards";
import { LapChart } from "@/components/performance/LapChart";
import { LapTable } from "@/components/performance/LapTable";
import { buildLaps } from "@/components/performance/shared/buildLaps";
import { DRIVERS } from "@/data/performance/data";

/* ==================== Performance Page ==================== */
export default function PerformancePage() {
  const [d1Code, setD1Code] = useState("VER");
  const [d2Code, setD2Code] = useState("NOR");
  const [race, setRace] = useState("Monaco 2024");

  const d1 = DRIVERS.find((d) => d.code === d1Code)!;
  const d2 = DRIVERS.find((d) => d.code === d2Code)!;
  const laps1 = useMemo(() => buildLaps(d1Code, race), [d1Code, race]);
  const laps2 = useMemo(() => buildLaps(d2Code, race), [d2Code, race]);
  const deltas = laps1.map((l, i) => l.ms - laps2[i].ms);

  return (
    <main className={PAGE}>
      <PageHero title="Performance" watermark="Head to Head">
        <HeadToHead
          d1Code={d1Code}
          d2Code={d2Code}
          race={race}
          onD1Change={setD1Code}
          onD2Change={setD2Code}
          onRaceChange={setRace}
        />
      </PageHero>
      <div className={INNER}>
        <DriverCards d1={d1} d2={d2} d1Code={d1Code} d2Code={d2Code} />
        <LapChart race={race} d1Code={d1Code} d2Code={d2Code} d1={d1} d2={d2} laps1={laps1} laps2={laps2} />
        <LapTable laps1={laps1} laps2={laps2} d1Code={d1Code} d2Code={d2Code} d1={d1} d2={d2} deltas={deltas} />
      </div>
    </main>
  );
}
