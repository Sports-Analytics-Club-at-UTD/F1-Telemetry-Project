"use client";

import { INNER } from "@/components/layout";
import { DriverCard } from "@/components/drivers/shared/DriverCard";
import { DriverDetail } from "@/components/drivers/shared/DriverDetail";
import { RowDrawer } from "@/components/shared/RowDrawer";
import type { Driver, Series } from "@/data/drivers/types";

export const DRIVER_COLS = 4;

/* ==================== Driver Grid ==================== */
export function DriverGrid({ series,rows,selectedId,selectedDriver,selectedRowIdx,onSelectDriver,onCloseDetail }: { series: Series; rows: Driver[][]; selectedId: string | null; selectedDriver: Driver | null; selectedRowIdx: number; onSelectDriver: (id: string) => void; onCloseDetail: () => void }) {  
  return (
    <div className={INNER}>
      <div className="flex flex-col gap-3">
        {rows.map((row, rowIdx) => (
          <div key={rowIdx} className="flex flex-col">
            <div className="grid grid-cols-4 gap-3">
              {row.map((d, i) => (
                <div
                  key={d.id}
                  style={
                    rowIdx === rows.length - 1 && row.length < DRIVER_COLS && i === 0
                      ? { gridColumnStart: Math.floor((DRIVER_COLS - row.length) / 2) + 1 }
                      : undefined
                  }
                >
                  <DriverCard
                    driver={d}
                    series={series}
                    index={rowIdx * DRIVER_COLS + i}
                    selected={selectedId === d.id}
                    onClick={() => onSelectDriver(d.id)}
                  />
                </div>
              ))}
            </div>
            <RowDrawer item={rowIdx === selectedRowIdx ? selectedDriver : null}>
              {(driver) => <DriverDetail driver={driver} series={series} onClose={onCloseDetail} />}
            </RowDrawer>
          </div>
        ))}
      </div>
    </div>
  );
}
