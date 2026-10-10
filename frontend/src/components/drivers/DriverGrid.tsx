"use client";

import SectionDivider from "@/components/shared/SectionDivider";
import { INNER } from "@/components/layout";
import { DriverCard } from "@/components/drivers/shared/DriverCard";
import { DriverDetail } from "@/components/drivers/shared/DriverDetail";
import type { Driver } from "@/data/drivers/types";

/* ==================== Driver Grid ==================== */
export function DriverGrid({
  rows,
  selectedId,
  selectedDriver,
  selectedRowIdx,
  onSelectDriver,
  onCloseDetail,
}: {
  rows: Driver[][];
  selectedId: string | null;
  selectedDriver: Driver | null;
  selectedRowIdx: number;
  onSelectDriver: (id: string) => void;
  onCloseDetail: () => void;
}) {
  return (
    <div className={INNER}>
      <SectionDivider variant="sector" label="Driver Profiles" />
      <div className="flex flex-col gap-3">
        {rows.map((row, rowIdx) => (
          <div key={rowIdx} className="flex flex-col gap-3">
            {rowIdx === rows.length - 1 && row.length < 5 ? (
              <div className="flex gap-3 justify-center">
                {row.map((d) => (
                  <div
                    key={d.id}
                    style={{
                      flex: "0 0 calc(20% - 10px)",
                      maxWidth: "calc(20% - 10px)",
                    }}
                  >
                    <DriverCard
                      driver={d}
                      selected={selectedId === d.id}
                      onClick={() => onSelectDriver(d.id)}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-3">
                {row.map((d) => (
                  <DriverCard
                    key={d.id}
                    driver={d}
                    selected={selectedId === d.id}
                    onClick={() => onSelectDriver(d.id)}
                  />
                ))}
              </div>
            )}
            {selectedDriver && rowIdx === selectedRowIdx && (
              <div data-driver-drawer style={{ animation: "detail-slide-in 0.25s ease" }}>
                <style>{`@keyframes detail-slide-in{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:translateY(0)}}`}</style>
                <DriverDetail driver={selectedDriver} onClose={() => onCloseDetail()} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
