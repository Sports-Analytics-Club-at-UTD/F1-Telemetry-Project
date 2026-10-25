"use client";

import { useState } from "react";
import { INNER } from "@/components/layout";
import { DriverCard } from "@/components/drivers/shared/DriverCard";
import { DriverDetail } from "@/components/drivers/shared/DriverDetail";
import type { Driver, Series } from "@/data/drivers/types";

const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== Driver Grid ==================== */
export function DriverGrid({ series, rows, selectedId, selectedDriver, selectedRowIdx, onSelectDriver, onCloseDetail }: {
  series: Series;
  rows: Driver[][];
  selectedId: string | null;
  selectedDriver: Driver | null;
  selectedRowIdx: number;
  onSelectDriver: (id: string) => void;
  onCloseDetail: () => void;
}) {
  return (
    <div className={INNER}>
      <div className="flex flex-col gap-3">
        {rows.map((row, rowIdx) => (
          <div key={rowIdx} className="flex flex-col">
            <div className="grid grid-cols-5 gap-3">
              {row.map((d, i) => (
                <div
                  key={d.id}
                  style={
                    rowIdx === rows.length - 1 && row.length < 5 && i === 0
                      ? { gridColumnStart: Math.floor((5 - row.length) / 2) + 1 }
                      : undefined
                  }
                >
                  <DriverCard
                    driver={d}
                    series={series}
                    index={rowIdx * 5 + i}
                    selected={selectedId === d.id}
                    onClick={() => onSelectDriver(d.id)}
                  />
                </div>
              ))}
            </div>
            <Drawer
              driver={rowIdx === selectedRowIdx ? selectedDriver : null}
              series={series}
              onClose={onCloseDetail}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== Detail Drawer ==================== */
function Drawer({ driver, series, onClose }: { driver: Driver | null; series: Series; onClose: () => void }) {
  const [shown, setShown] = useState(driver);
  if (driver && driver !== shown) setShown(driver);
  const open = driver !== null;

  return (
    <div
      data-driver-drawer={open || undefined}
      className="grid"
      style={{
        gridTemplateRows: open ? "1fr" : "0fr",
        opacity: open ? 1 : 0,
        transition: `grid-template-rows 0.6s ${EASE}, opacity 0.45s ease`,
      }}
      onTransitionEnd={(e) => {
        if (!open && e.propertyName === "grid-template-rows") setShown(null);
      }}
    >
      <div className="min-h-0 overflow-hidden">
        {shown && (
          <div className="pt-3">
            <DriverDetail driver={shown} series={series} onClose={onClose} />
          </div>
        )}
      </div>
    </div>
  );
}
