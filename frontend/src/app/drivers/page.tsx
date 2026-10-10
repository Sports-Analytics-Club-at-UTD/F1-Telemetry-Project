"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import DRSSweep from "@/components/shared/DRSSweep";
import { PAGE } from "@/components/layout";
import { Intro } from "@/components/drivers/Intro";
import { DriverGrid } from "@/components/drivers/DriverGrid";
import { DRIVERS } from "@/data/drivers/drivers";
import type { Driver } from "@/data/drivers/types";

/* ==================== Drivers Page Content ==================== */
function DriversPageContent() {
  const searchParams = useSearchParams();
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get("open"));
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!searchParams.get("open")) return;
    const timer = setTimeout(() => {
      document
        .querySelector("[data-driver-drawer]")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 150);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(
    () =>
      DRIVERS.filter(
        (d) =>
          d.name.toLowerCase().includes(search.toLowerCase()) ||
          d.team.toLowerCase().includes(search.toLowerCase()) ||
          d.nationality.toLowerCase().includes(search.toLowerCase()),
      ).sort((a, b) => b.eloRating - a.eloRating),
    [search],
  );

  const selectedDriver = DRIVERS.find((d) => d.id === selectedId) ?? null;
  const rows: Driver[][] = [];
  for (let i = 0; i < filtered.length; i += 5) rows.push(filtered.slice(i, i + 5));
  const selectedRowIdx = selectedDriver
    ? Math.floor(filtered.findIndex((d) => d.id === selectedId) / 5)
    : -1;

  return (
    <main className={PAGE}>
      <DRSSweep delay={80} />
      <Intro
        search={search}
        onSearchChange={(value) => {
          setSearch(value);
          setSelectedId(null);
        }}
      />
      <DriverGrid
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
