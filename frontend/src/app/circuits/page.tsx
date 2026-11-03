"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PAGE, INNER } from "@/components/layout";
import { PageHero } from "@/components/shared/PageHero";
import { CIRCUIT_COLS, CircuitGrid } from "@/components/circuits/CircuitGrid";
import { ACADEMY_CIRCUIT_IDS, ALL_CIRCUITS } from "@/data/circuits/catalog";
import type { CircuitCatalog } from "@/data/circuits/catalog";
import type { Series } from "@/data/drivers/types";

const TABS: { id: Series; label: string; watermark: string }[] = [
  { id: "f1", label: "Formula 1", watermark: "Circuits" },
  { id: "f1academy", label: "F1 Academy", watermark: "Academy" },
];
const CALENDARS: Record<Series, CircuitCatalog[]> = {
  f1: ALL_CIRCUITS,
  f1academy: ACADEMY_CIRCUIT_IDS.map((id) => ALL_CIRCUITS.find((c) => c.id === id)!),
};

/* ==================== Circuits Page ==================== */
export default function CircuitsPage() {
  return (
    <Suspense fallback={null}>
      <CircuitsPageContent />
    </Suspense>
  );
}

/* ==================== Circuits Page Content ==================== */
function CircuitsPageContent() {
  const searchParams = useSearchParams();
  const openId = searchParams.get("open");
  const [series, setSeries] = useState<Series>(searchParams.get("series") === "f1academy" ? "f1academy" : "f1");
  const [selectedId, setSelectedId] = useState<string | null>(openId);
  const circuits = CALENDARS[series];

  useEffect(() => {
    if (!openId) return;
    const timer = setTimeout(() => {
      document.querySelector("[data-row-drawer]")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 150);
    return () => clearTimeout(timer);
  }, [openId]);

  const rows = useMemo(() => {
    const out: CircuitCatalog[][] = [];
    for (let i = 0; i < circuits.length; i += CIRCUIT_COLS) out.push(circuits.slice(i, i + CIRCUIT_COLS));
    return out;
  }, [circuits]);
  const selectedCircuit = circuits.find((c) => c.id === selectedId) ?? null;
  const selectedRowIdx = selectedCircuit ? Math.floor(circuits.indexOf(selectedCircuit) / CIRCUIT_COLS) : -1;

  return (
    <main className={PAGE}>
      <PageHero
        title="Circuits"
        tabs={TABS}
        active={series}
        onChange={(value) => {
          setSeries(value);
          setSelectedId(null);
        }}
      />
      <div className={INNER}>
        <CircuitGrid
          key={series}
          rows={rows}
          selectedId={selectedId}
          selectedCircuit={selectedCircuit}
          selectedRowIdx={selectedRowIdx}
          onSelectCircuit={(id) => setSelectedId((prev) => (prev === id ? null : id))}
          onCloseDetail={() => setSelectedId(null)}
        />
      </div>
    </main>
  );
}
