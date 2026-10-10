"use client";

import { Fragment, useState } from "react";
import SectionDivider from "@/components/shared/SectionDivider";
import { ALL_CIRCUITS } from "@/data/circuits/catalog";
import type { CircuitCatalog } from "@/data/circuits/catalog";
import { CircuitDrawer } from "@/components/circuits/shared/CircuitDrawer";
import { TrackCard } from "@/components/circuits/shared/TrackCard";

/* ==================== Circuit Grid ==================== */
export function CircuitGrid() {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  function handleSelect(id: string) {
    setSelectedId((prev) => (prev === id ? null : id));
  }

  const rows: CircuitCatalog[][] = [];
  for (let i = 0; i < ALL_CIRCUITS.length; i += 3) {
    rows.push(ALL_CIRCUITS.slice(i, i + 3));
  }

  const selectedCircuit = selectedId
    ? (ALL_CIRCUITS.find((c) => c.id === selectedId) ?? null)
    : null;

  return (
    <>
      <SectionDivider variant="sector" label="Circuit Selection" />

      <div className="grid grid-cols-3 gap-3">
        {rows.map((row, rowIdx) => {
          const rowContainsSelected = row.some((c) => c.id === selectedId);

          return (
            <Fragment key={rowIdx}>
              {row.map((c) => (
                <TrackCard
                  key={c.id}
                  circuit={c}
                  selected={selectedId === c.id}
                  onClick={() => handleSelect(c.id)}
                />
              ))}

              {rowContainsSelected && selectedCircuit && (
                <CircuitDrawer
                  key={`drawer-${selectedCircuit.id}`}
                  circuit={selectedCircuit}
                  onClose={() => setSelectedId(null)}
                />
              )}
            </Fragment>
          );
        })}
      </div>
    </>
  );
}
