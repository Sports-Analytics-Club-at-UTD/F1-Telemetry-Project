"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FIT_PAGE, FIT_INNER } from "@/components/layout";
import { PageHero } from "@/components/shared/PageHero";
import { GarageCar } from "@/components/garage/GarageCar";
import { WindTunnel } from "@/components/garage/WindTunnel";
import { preloadCarModel } from "@/components/garage/three/loadModel";
import { TEAM_CARS } from "@/data/constructors/carAnatomy";
import { CAR_MODELS } from "@/data/constructors/carModels";
import { MOCK_CONSTRUCTORS } from "@/data/constructors/standings";

type GarageView = "car" | "wind-tunnel";
const TITLES: Record<GarageView, string> = { car: "The Car", "wind-tunnel": "Wind Tunnel" };
const TABS: { id: string; label: string; watermark: string }[] = MOCK_CONSTRUCTORS.map((c) => ({
  id: c.name,
  label: TEAM_CARS[c.name]?.chassis ?? c.name,
  watermark: "Garage",
}));

/* ==================== Garage Page ==================== */
export default function GaragePage() {
  return (
    <Suspense fallback={null}>
      <GaragePageContent />
    </Suspense>
  );
}

/* ==================== Garage Page Content ==================== */
function GaragePageContent() {
  const param = useSearchParams().get("view");
  const view: GarageView = param && param in TITLES ? (param as GarageView) : "car";
  const [team, setTeam] = useState(MOCK_CONSTRUCTORS[0].name);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      for (const file of Object.values(CAR_MODELS)) {
        if (cancelled) return;
        await preloadCarModel(file).catch(() => {});
      }
    }, 2500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return (
    <main className={FIT_PAGE}>
      <PageHero title={TITLES[view]} tabs={TABS} active={team} onChange={setTeam} />
      <div className={FIT_INNER}>
        {view === "car" && <GarageCar team={team} />}
        {view === "wind-tunnel" && <WindTunnel team={team} />}
      </div>
    </main>
  );
}
