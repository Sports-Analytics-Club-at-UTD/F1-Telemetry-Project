"use client";

import { H2, META } from "@/components/layout";
import type { CircuitCatalog } from "@/data/circuits/catalog";
import { diffColor } from "@/data/circuits/constants";
import { DriverLink } from "@/components/circuits/shared/DriverLink";

/* ==================== Circuit Drawer ==================== */
export function CircuitDrawer({
  circuit: c,
  onClose,
}: {
  circuit: CircuitCatalog;
  onClose: () => void;
}) {
  const STAT_ITEMS: { label: string; value: string | number; driverId?: string }[] = [
    { label: "Circuit Length", value: c.length },
    { label: "Laps", value: c.laps },
    { label: "Times Held", value: c.timesHeld },
    { label: "First Held", value: c.firstHeld },
    { label: "Most Wins (Driver)", value: c.mostWinsDriver, driverId: c.mostWinsDriverId },
    { label: "Overtaking", value: c.overtakingDifficulty },
  ];

  return (
    <div
      className="col-span-3 rounded-xl overflow-hidden animate-[fadeIn_0.2s_ease] bg-f1-card"
      style={{
        border: "1px solid var(--color-f1-red-35)",
        boxShadow: "0 8px 32px var(--color-f1-red-15)",
      }}
    >
      <div className="h-[5px] w-full bg-f1-red" />

      <div className="p-6">
        <div className="flex justify-between items-start mb-5">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{c.flag}</span>
            <div>
              <h2 className={H2}>{c.name} Grand Prix</h2>
              <p className={META}>{c.fullName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full flex items-center justify-center text-f1-slate hover:text-white transition-colors cursor-pointer bg-f1-steel-12"
            style={{ border: "1px solid var(--color-f1-steel-20)" }}
          >
            ✕
          </button>
        </div>

        <div
          className="rounded-lg p-4 mb-5"
          style={{ background: "#1a1e22", border: "1px solid var(--color-f1-steel-12)" }}
        >
          <p className="font-alumni-sans text-[15px] text-[#c8cdd4] leading-relaxed">
            {c.description}
          </p>
        </div>

        <div className="grid grid-cols-6 gap-4 mb-5">
          {STAT_ITEMS.map(({ label, value, driverId }) => {
            const isOvertaking = label === "Overtaking";
            const valueStr = String(value);

            return (
              <div key={label} className="border-l-2 border-f1-red-45 pl-[14px]">
                <p className={META}>{label}</p>
                <div className="mt-1">
                  {isOvertaking ? (
                    <span
                      className="inline-block font-alumni-sans text-[13px] font-bold rounded px-2 py-0.5"
                      style={{
                        color: diffColor[valueStr],
                        background: `${diffColor[valueStr]}18`,
                        border: `1px solid ${diffColor[valueStr]}40`,
                      }}
                    >
                      {valueStr}
                    </span>
                  ) : (
                    <DriverLink name={valueStr} driverId={driverId} />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div
          className="rounded-lg px-5 py-4 flex items-center gap-6 bg-f1-red-06"
          style={{ border: "1px solid var(--color-f1-red-25)" }}
        >
          <div>
            <p className="font-zen-dots text-[10px] text-f1-slate uppercase tracking-widest mb-1">
              Track Record
            </p>
            <p className="font-alumni-sans-inline text-[42px] text-white leading-none">
              {c.lapRecord}
            </p>
          </div>
          <div className="w-px self-stretch bg-f1-red-25" />
          <div>
            <DriverLink name={c.lapRecordHolder} driverId={c.lapRecordHolderId} />
            <p className={META}>{c.lapRecordYear}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
