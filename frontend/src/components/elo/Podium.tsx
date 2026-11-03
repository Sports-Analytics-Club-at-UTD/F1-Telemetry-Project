"use client";

import Link from "next/link";
import { personaBackdrop } from "@/components/drivers/shared/assets";
import { DriverPortrait } from "@/components/drivers/shared/DriverPortrait";
import { DRIVERS as GRID } from "@/data/drivers/drivers";
import type { DriverRow } from "@/data/elo/drivers";

const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== Podium ==================== */
export function Podium({ rows }: { rows: DriverRow[] }) {
  const order = [rows[1], rows[0], rows[2]].filter(Boolean);

  return (
    <div className="grid grid-cols-3 items-end gap-3">
      {order.map((row, i) => {
        const driver = GRID.find((d) => d.short === row.short);
        const color = driver?.color ?? "var(--color-mute)";
        const lead = row.rank === 1;
        return (
          <Link
            key={row.short}
            href={driver ? `/drivers?open=${driver.id}` : "/drivers"}
            className="group relative block overflow-hidden rounded-[10px] border border-line animate-fade-up motion-reduce:animate-none hover:-translate-y-[3px]"
            style={{
              aspectRatio: lead ? "3/3.4" : "3/3",
              background: personaBackdrop(color),
              clipPath: "inset(0 round 10px)",
              animationDelay: `${i * 70}ms`,
              transition: `translate 0.5s ${EASE}`,
            }}
          >
            {driver && (
              <DriverPortrait
                driver={driver}
                series="f1"
                className="absolute inset-0 h-full w-full group-hover:scale-[1.035]"
                style={{ transition: `scale 0.9s ${EASE}` }}
              />
            )}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: "linear-gradient(180deg,transparent 35%,rgba(8,8,10,0.8) 68%,rgba(8,8,10,0.97) 100%)",
              }}
            />
            <div className="absolute inset-x-0 top-0 h-[2px]" style={{ background: color }} />
            <span className="absolute left-5 top-4 font-chakra-petch text-[44px] font-bold italic leading-none text-paper/90">
              P{row.rank}
            </span>
            <div className="absolute inset-x-0 bottom-0 px-5 pb-5">
              <p className="font-plex-mono text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color }}>
                {row.team}
              </p>
              <p className="mt-1 truncate font-chakra-petch text-[26px] font-bold uppercase italic leading-none text-paper">
                {row.name}
              </p>
              <div className="mt-4 flex items-end justify-between border-t border-white/10 pt-3">
                <span className="font-chakra-petch text-[40px] font-bold italic leading-none tracking-[-0.02em] text-paper tabular-nums">
                  {row.rating.toFixed(1)}
                </span>
                <span className="font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
                  {row.races} races
                </span>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
