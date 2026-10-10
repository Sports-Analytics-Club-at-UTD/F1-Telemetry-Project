"use client";

import { useMemo, useState } from "react";
import { PAGE, INNER } from "@/components/layout";
import DRSSweep from "@/components/shared/DRSSweep";
import ScrollVelocity from "@/components/shared/ScrollVelocity";
import { Intro } from "@/components/performance/Intro";
import { Controls } from "@/components/performance/Controls";
import { DriverCards } from "@/components/performance/DriverCards";
import { LapChart } from "@/components/performance/LapChart";
import { LapTable } from "@/components/performance/LapTable";
import { DRIVERS } from "@/data/performance/data";
import { buildLaps } from "@/components/performance/shared/buildLaps";

/* ==================== Performance Page ==================== */
export default function PerformancePage() {
  const [d1Code, setD1Code] = useState("VER");
  const [d2Code, setD2Code] = useState("NOR");
  const [race, setRace] = useState("Monaco 2024");

  const d1 = DRIVERS.find((d) => d.code === d1Code)!;
  const d2 = DRIVERS.find((d) => d.code === d2Code)!;

  const laps1 = useMemo(() => buildLaps(d1Code), [d1Code, race]);
  const laps2 = useMemo(() => buildLaps(d2Code), [d2Code, race]);
  const deltas = laps1.map((l, i) => l.ms - laps2[i].ms);

  return (
    <main className={PAGE}>
      <DRSSweep delay={80} />
      <ScrollVelocity
        baseSpeed={0.18}
        scrollStrength={3}
        style={{
          borderTop: "2px solid var(--color-f1-red)",
          borderBottom: "1px solid var(--color-f1-steel-20)",
          background: "var(--color-f1-base)",
        }}
        textStyle={{ color: "var(--color-f1-egg-25)" }}
      />

      <div className={INNER}>
        <Intro />
        <Controls
          d1Code={d1Code}
          d2Code={d2Code}
          race={race}
          onD1Change={setD1Code}
          onD2Change={setD2Code}
          onRaceChange={setRace}
        />
        <DriverCards d1={d1} d2={d2} d1Code={d1Code} d2Code={d2Code} />
      </div>

      <LapChart
        race={race}
        d1Code={d1Code}
        d2Code={d2Code}
        d1={d1}
        d2={d2}
        laps1={laps1}
        laps2={laps2}
      />

      <div className={INNER}>
        <LapTable
          laps1={laps1}
          laps2={laps2}
          d1Code={d1Code}
          d2Code={d2Code}
          d1={d1}
          d2={d2}
          deltas={deltas}
        />
      </div>
    </main>
  );
}
