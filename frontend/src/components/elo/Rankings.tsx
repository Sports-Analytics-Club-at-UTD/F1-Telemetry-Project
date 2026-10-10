"use client";

import { useState } from "react";
import { PANEL, BORDER, H2 } from "@/components/layout";
import SectionDivider from "@/components/shared/SectionDivider";
import { DRIVERS, teamColor } from "@/data/elo/drivers";

/* ==================== Rankings ==================== */
export function Rankings() {
  const [hovRow, setHovRow] = useState<number | null>(null);

  return (
    <>
      <SectionDivider variant="sector" label="Driver ELO Rankings" />

      <div className={PANEL}>
        <div className="flex items-center gap-3 mb-4">
          <div className="h-[2px] w-5 bg-f1-red" />
          <h2 className={H2}>Driver ELO Rankings</h2>
        </div>

        <div className="grid grid-cols-[40px_44px_1fr_160px_100px_70px] gap-2 px-4 pb-3 border-b border-f1-steel-12">
          {["Rank", "#", "Driver", "Team", "ELO", "Races"].map((h) => (
            <span
              key={h}
              className="font-alumni-sans text-[18px] text-f1-slate uppercase tracking-[1px]"
            >
              {h}
            </span>
          ))}
        </div>

        {DRIVERS.map((d) => (
          <div
            key={d.rank}
            onMouseEnter={() => setHovRow(d.rank)}
            onMouseLeave={() => setHovRow(null)}
            className="grid grid-cols-[40px_44px_1fr_160px_100px_70px] gap-2 px-4 py-[10px] items-center border-b border-f1-steel-08 transition-colors duration-100"
            style={{
              background: hovRow === d.rank ? "var(--color-f1-steel-05)" : "transparent",
            }}
          >
            <span
              className="font-zen-dots text-[15px]"
              style={{ color: d.rank <= 3 ? "var(--color-f1-red)" : "var(--color-f1-slate)" }}
            >
              {d.rank}
            </span>

            <span
              className="font-zen-dots text-[12px] px-1 py-0.5 rounded text-center"
              style={{
                background: `${teamColor[d.team] ?? "var(--color-f1-slate)"}18`,
                color: teamColor[d.team] ?? "var(--color-f1-slate)",
                border: `1px solid ${teamColor[d.team] ?? "var(--color-f1-slate)"}33`,
              }}
            >
              {d.short}
            </span>

            <div className="flex items-center gap-2 min-w-0">
              <div
                className="w-[3px] h-[16px] rounded-full shrink-0"
                style={{ background: teamColor[d.team] ?? "var(--color-f1-slate)" }}
              />
              <span className="font-alumni-sans text-[22px] text-white font-semibold truncate">
                {d.name}
              </span>
            </div>

            <span className="font-alumni-sans text-[22px] text-f1-lav truncate">{d.team}</span>

            <span className="font-alumni-sans-inline text-[25px] text-f1-egg">
              {d.rating.toFixed(1)}
            </span>

            <span className="font-alumni-sans text-[25px] text-f1-slate">{d.races}</span>
          </div>
        ))}

        <div className={BORDER} />
      </div>
    </>
  );
}
