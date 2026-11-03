"use client";

import Link from "next/link";
import { MONO_LABEL } from "@/components/layout";
import { Podium } from "@/components/elo/Podium";
import { DRIVERS as GRID } from "@/data/drivers/drivers";
import { DRIVERS, teamColor } from "@/data/elo/drivers";

const BASELINE = 1000;

/* ==================== Rankings ==================== */
export function Rankings() {
  const rows = [...DRIVERS].sort((a, b) => a.rank - b.rank);
  const max = Math.max(...rows.map((r) => r.rating));
  const min = Math.min(...rows.map((r) => r.rating), BASELINE) - 40;
  const pct = (v: number) => ((v - min) / (max - min)) * 100;

  return (
    <div className="flex flex-col gap-6">
      <Podium rows={rows} />

      <div className="overflow-hidden rounded-[10px] border border-line bg-carbon-2">
        <div className="grid grid-cols-[56px_1fr_minmax(0,1.4fr)_90px_110px_80px] items-center gap-5 border-b border-line px-6 py-3">
          {["Rank", "Driver", "Rating", "vs 1000", "ELO", "Races"].map((h, i) => (
            <span key={h} className={`${MONO_LABEL} ${i >= 3 ? "text-right" : ""}`}>
              {h}
            </span>
          ))}
        </div>

        <div className="flex flex-col gap-px bg-line">
          {rows.map((r, i) => {
            const color = teamColor[r.team] ?? "var(--color-mute)";
            const driver = GRID.find((d) => d.short === r.short);
            return (
              <Link
                key={r.short}
                href={driver ? `/drivers?open=${driver.id}` : "/drivers"}
                className="group grid grid-cols-[56px_1fr_minmax(0,1.4fr)_90px_110px_80px] items-center gap-5 bg-carbon-2 px-6 py-3 transition-colors duration-300 hover:bg-carbon animate-fade-up motion-reduce:animate-none"
                style={{ animationDelay: `${120 + i * 20}ms` }}
              >
                <span
                  className={`font-chakra-petch text-[20px] font-bold italic tabular-nums ${r.rank <= 3 ? "text-red" : "text-paper"}`}
                >
                  P{r.rank}
                </span>
                <span className="flex min-w-0 items-center gap-3">
                  <span className="h-8 w-[3px] shrink-0" style={{ background: color }} />
                  <span className="min-w-0">
                    <span className="block truncate font-chakra-petch text-[17px] font-bold uppercase italic leading-tight text-paper transition-colors duration-300 group-hover:text-red">
                      {r.name}
                    </span>
                    <span className="block truncate font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">
                      {r.team}
                    </span>
                  </span>
                </span>
                <span className="relative h-[6px] w-full bg-line">
                  <span
                    className="absolute inset-y-0 left-0 origin-left animate-[bar-grow_0.9s_cubic-bezier(0.16,1,0.3,1)_both] motion-reduce:animate-none"
                    style={{ width: `${pct(r.rating)}%`, background: color, animationDelay: `${200 + i * 20}ms` }}
                  />
                  <span className="absolute -inset-y-1 w-px bg-paper/40" style={{ left: `${pct(BASELINE)}%` }} />
                </span>
                <span
                  className={`text-right font-plex-mono text-[13px] tabular-nums ${r.rating >= BASELINE ? "text-[#22c55e]" : "text-red"}`}
                >
                  {r.rating >= BASELINE ? "+" : "−"}
                  {Math.abs(r.rating - BASELINE).toFixed(1)}
                </span>
                <span className="text-right font-chakra-petch text-[22px] font-bold italic tabular-nums text-paper">
                  {r.rating.toFixed(1)}
                </span>
                <span className="text-right font-plex-mono text-[13px] tabular-nums text-mute">{r.races}</span>
              </Link>
            );
          })}
        </div>
        <p className="border-t border-line px-6 py-3 font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">
          Tick marks the 1000 rating every driver starts from · ratings cover every career race since 1994
        </p>
      </div>
    </div>
  );
}
