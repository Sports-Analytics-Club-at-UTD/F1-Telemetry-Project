"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PAGE, INNER } from "@/components/layout";
import { PageHero } from "@/components/shared/PageHero";
import { DRIVER_COLS, DriverGrid } from "@/components/drivers/DriverGrid";
import { ACADEMY_DRIVERS } from "@/data/drivers/academy";
import { useLiveDrivers } from "@/lib/useLiveDrivers";
import type { Driver, Series } from "@/data/drivers/types";

const TABS: { id: Series; label: string; watermark: string }[] = [
  { id: "f1", label: "Formula 1", watermark: "Drivers" },
  { id: "f1academy", label: "F1 Academy", watermark: "Academy" },
];
const byStanding = (a: Driver, b: Driver) => a.standing - b.standing;

function initialSeries(param: string | null, openId: string | null): Series {
  if (param === "f1" || param === "f1academy") return param;
  return ACADEMY_DRIVERS.some((d) => d.id === openId) ? "f1academy" : "f1";
}

/* ==================== Drivers Page ==================== */
export default function DriversPage() {
  return (
    <Suspense fallback={null}>
      <DriversPageContent />
    </Suspense>
  );
}

/* ==================== Drivers Page Content ==================== */
function DriversPageContent() {
  const searchParams = useSearchParams();
  const [series, setSeries] = useState<Series>(() =>
    initialSeries(searchParams.get("series"), searchParams.get("open")),
  );
  const openId = searchParams.get("open");
  const [selectedId, setSelectedId] = useState<string | null>(openId);
  const { drivers: f1Drivers } = useLiveDrivers();
  const roster = series === "f1" ? f1Drivers : ACADEMY_DRIVERS;

  useEffect(() => {
    if (!openId) return;
    const timer = setTimeout(() => {
      document.querySelector("[data-row-drawer]")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 150);
    return () => clearTimeout(timer);
  }, [openId]);

  const sorted = useMemo(() => [...roster].sort(byStanding), [roster]);
  const rows: Driver[][] = [];
  for (let i = 0; i < sorted.length; i += DRIVER_COLS) rows.push(sorted.slice(i, i + DRIVER_COLS));
  const selectedDriver = roster.find((d) => d.id === selectedId) ?? null;
  const selectedRowIdx = selectedDriver ? Math.floor(sorted.findIndex((d) => d.id === selectedId) / DRIVER_COLS) : -1;

  return (
    <main className={PAGE}>
      <PageHero
        title="Drivers"
        tabs={TABS}
        active={series}
        onChange={(value) => {
          setSeries(value);
          setSelectedId(null);
        }}
      />
      <div className={INNER}>
        <DriverGrid
          series={series}
          rows={rows}
          selectedId={selectedId}
          selectedDriver={selectedDriver}
          selectedRowIdx={selectedRowIdx}
          onSelectDriver={(id) => setSelectedId((prev) => (prev === id ? null : id))}
          onCloseDetail={() => setSelectedId(null)}
        />
      </div>
    </main>
  );
}
