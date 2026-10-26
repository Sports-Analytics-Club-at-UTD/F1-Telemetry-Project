"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PAGE } from "@/components/layout";
import { Intro } from "@/components/drivers/Intro";
import { DRIVER_COLS, DriverGrid } from "@/components/drivers/DriverGrid";
import { ACADEMY_DRIVERS } from "@/data/drivers/academy";
import { useLiveDrivers } from "@/lib/useLiveDrivers";
import type { Driver, Series } from "@/data/drivers/types";

/* ==================== Series Rosters ==================== */
// F1 season numbers load live on every visit (useLiveDrivers); F1 Academy has no public results API, so it stays bundled
const byStanding = (a: Driver, b: Driver) => a.standing - b.standing;

function initialSeries(param: string | null, openId: string | null): Series {
  if (param === "f1" || param === "f1academy") return param;
  return ACADEMY_DRIVERS.some((d) => d.id === openId) ? "f1academy" : "f1";
}

/* ==================== Drivers Page Content ==================== */
function DriversPageContent() {
  const searchParams = useSearchParams();
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get("open"));
  const [series, setSeries] = useState<Series>(() =>
    initialSeries(searchParams.get("series"), searchParams.get("open")),
  );
  const { drivers: f1Drivers } = useLiveDrivers();
  const roster = series === "f1" ? f1Drivers : ACADEMY_DRIVERS;

  useEffect(() => {
    if (!searchParams.get("open")) return;
    const timer = setTimeout(() => {
      document.querySelector("[data-row-drawer]")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 150);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const sorted = useMemo(() => [...roster].sort(byStanding), [roster]);

  const selectedDriver = roster.find((d) => d.id === selectedId) ?? null;
  const rows: Driver[][] = [];
  for (let i = 0; i < sorted.length; i += DRIVER_COLS) rows.push(sorted.slice(i, i + DRIVER_COLS));
  const selectedRowIdx = selectedDriver ? Math.floor(sorted.findIndex((d) => d.id === selectedId) / DRIVER_COLS) : -1;

  return (
    <main className={PAGE}>
      <Intro
        series={series}
        onSeriesChange={(value) => {
          setSeries(value);
          setSelectedId(null);
        }}
      />
      <DriverGrid
        series={series}
        rows={rows}
        selectedId={selectedId}
        selectedDriver={selectedDriver}
        selectedRowIdx={selectedRowIdx}
        onSelectDriver={(id) => setSelectedId((prev) => (prev === id ? null : id))}
        onCloseDetail={() => setSelectedId(null)}
      />
    </main>
  );
}

/* ==================== Drivers Page ==================== */
export default function DriversPage() {
  return (
    <Suspense fallback={null}>
      <DriversPageContent />
    </Suspense>
  );
}
