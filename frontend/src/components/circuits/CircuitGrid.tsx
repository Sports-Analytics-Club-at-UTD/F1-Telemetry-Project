"use client";

import { INNER } from "@/components/layout";
import { RowDrawer } from "@/components/shared/RowDrawer";
import { TrackCard } from "@/components/circuits/shared/TrackCard";
import { CircuitDetail } from "@/components/circuits/shared/CircuitDetail";
import type { CircuitCatalog } from "@/data/circuits/catalog";

export const CIRCUIT_COLS = 3;

/* ==================== Circuit Grid ==================== */
export function CircuitGrid({ rows,selectedId,selectedCircuit,selectedRowIdx,onSelectCircuit,onCloseDetail }: { rows: CircuitCatalog[][]; selectedId: string | null; selectedCircuit: CircuitCatalog | null; selectedRowIdx: number; onSelectCircuit: (id: string) => void; onCloseDetail: () => void }) {
  return (
    <div className={INNER}>
      <div className="flex flex-col gap-3">
        {rows.map((row, rowIdx) => (
          <div key={rowIdx} className="flex flex-col">
            <div className="grid grid-cols-3 gap-3">
              {row.map((c, i) => (
                <div
                  key={c.id}
                  style={
                    rowIdx === rows.length - 1 && row.length < CIRCUIT_COLS && i === 0
                      ? { gridColumnStart: Math.floor((CIRCUIT_COLS - row.length) / 2) + 1 }
                      : undefined
                  }
                >
                  <TrackCard
                    circuit={c}
                    index={rowIdx * CIRCUIT_COLS + i}
                    selected={selectedId === c.id}
                    onClick={() => onSelectCircuit(c.id)}
                  />
                </div>
              ))}
            </div>
            <RowDrawer item={rowIdx === selectedRowIdx ? selectedCircuit : null}>
              {(circuit) => <CircuitDetail circuit={circuit} onClose={onCloseDetail} />}
            </RowDrawer>
          </div>
        ))}
      </div>
    </div>
  );
}
