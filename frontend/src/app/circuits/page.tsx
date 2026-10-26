"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PAGE } from "@/components/layout";
import { Intro } from "@/components/circuits/Intro";
import { CIRCUIT_COLS, CircuitGrid } from "@/components/circuits/CircuitGrid";
import { ACADEMY_CIRCUIT_IDS, ALL_CIRCUITS } from "@/data/circuits/catalog";
import type { CircuitCatalog } from "@/data/circuits/catalog";
import type { Series } from "@/data/drivers/types";

/* ==================== Series Calendars ==================== */
const CALENDARS: Record<Series, CircuitCatalog[]> = {
  f1: ALL_CIRCUITS,
  f1academy: ACADEMY_CIRCUIT_IDS.map((id) => ALL_CIRCUITS.find((c) => c.id === id)!),
};

/* ==================== Circuits Page Content ==================== */
function CircuitsPageContent() {
  const searchParams = useSearchParams();
  const openId = searchParams.get("open");
  const [series, setSeries] = useState<Series>(searchParams.get("series") === "f1academy" ? "f1academy" : "f1");
  const [selectedId, setSelectedId] = useState<string | null>(openId);

  useEffect(() => {
    if (!openId) return;
    const timer = setTimeout(() => {
      document.querySelector("[data-row-drawer]")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 150);
    return () => clearTimeout(timer);
  }, []);
  const circuits = CALENDARS[series];

  const rows = useMemo(() => {
    const out: CircuitCatalog[][] = [];
    for (let i = 0; i < circuits.length; i += CIRCUIT_COLS) out.push(circuits.slice(i, i + CIRCUIT_COLS));
    return out;
  }, [circuits]);

  const selectedCircuit = circuits.find((c) => c.id === selectedId) ?? null;
  const selectedRowIdx = selectedCircuit ? Math.floor(circuits.indexOf(selectedCircuit) / CIRCUIT_COLS) : -1;

  return (
    <main className={PAGE}>
      <Intro
        series={series}
        onSeriesChange={(value) => {
          setSeries(value);
          setSelectedId(null);
        }}
      />
      <CircuitGrid
        key={series}
        rows={rows}
        selectedId={selectedId}
        selectedCircuit={selectedCircuit}
        selectedRowIdx={selectedRowIdx}
        onSelectCircuit={(id) => setSelectedId((prev) => (prev === id ? null : id))}
        onCloseDetail={() => setSelectedId(null)}
      />
    </main>
  );
}

/* ==================== Circuits Page ==================== */
export default function CircuitsPage() {
  return (
    <Suspense fallback={null}>
      <CircuitsPageContent />
    </Suspense>
  );
}
