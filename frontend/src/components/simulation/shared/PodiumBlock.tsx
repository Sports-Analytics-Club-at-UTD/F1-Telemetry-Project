"use client";

import type { DriverPosition } from "./types";

/* ==================== Podium Block ==================== */
export function PodiumBlock({
  pos,
  driver,
}: {
  pos: 1 | 2 | 3;
  driver: DriverPosition | undefined;
}) {
  const heights = { 1: "h-24", 2: "h-16", 3: "h-12" };
  const orders = { 1: "order-2", 2: "order-1", 3: "order-3" };
  const medals = { 1: "🥇", 2: "🥈", 3: "🥉" };
  return (
    <div className={`flex flex-col items-center ${orders[pos]}`}>
      <div
        className="w-14 h-14 rounded-full flex items-center justify-center mb-2 font-zen-dots text-base text-white"
        style={{
          background: driver ? `${driver.color}22` : "var(--color-f1-white-04)",
          border: `2px solid ${driver ? driver.color : "rgba(255,255,255,0.1)"}`,
          boxShadow: driver ? `0 0 16px ${driver.color}55` : "none",
        }}
      >
        {driver ? driver.code : "---"}
      </div>
      <p className="font-alumni-sans text-xs text-f1-lav mb-1 whitespace-nowrap">
        {driver ? driver.team.split(" ")[0] : "—"}
      </p>
      <div className="text-lg mb-1">{medals[pos]}</div>
      <div
        className={`w-20 ${heights[pos]} rounded-t-md flex items-center justify-center font-zen-dots text-xl`}
        style={{
          background:
            pos === 1
              ? "linear-gradient(180deg,var(--color-f1-red-35) 0%,var(--color-f1-red-15) 100%)"
              : "linear-gradient(180deg,var(--color-f1-white-08) 0%,var(--color-f1-white-04) 100%)",
          border: `1px solid ${pos === 1 ? "var(--color-f1-red-45)" : "var(--color-f1-white-08)"}`,
          color: pos === 1 ? "var(--color-f1-red)" : "#fff",
        }}
      >
        {pos}
      </div>
    </div>
  );
}
