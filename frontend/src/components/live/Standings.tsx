"use client";

import Link from "next/link";
import { MONO_LABEL } from "@/components/layout";
import { useLiveDrivers } from "@/lib/useLiveDrivers";

/* ==================== Championship Standings ==================== */
export function Standings() {
  const { drivers, round } = useLiveDrivers();
  const table = [...drivers].sort((a, b) => a.standing - b.standing);
  const leader = table[0]?.points ?? 0;
  const rounds = round ?? Math.max(...table.map((d) => d.results.filter((r) => r.points !== null).length));
  const half = Math.ceil(table.length / 2);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-6 border-b border-line pb-4">
        <div>
          <p className={`${MONO_LABEL} mb-1`}>After {rounds} rounds</p>
          <h2 className="font-chakra-petch font-bold italic uppercase text-[40px] leading-[0.95] tracking-[-0.015em] text-paper">
            Standings
          </h2>
        </div>
        <span className="font-plex-mono text-[11px] uppercase tracking-[0.18em] text-mute">
          Drivers&apos; championship
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {[table.slice(0, half), table.slice(half)].map((column, c) => (
          <div key={c} className="flex flex-col gap-px bg-line border border-line rounded-[10px] overflow-hidden">
            {column.map((d) => (
              <Link
                key={d.id}
                href={`/drivers?open=${d.id}`}
                className="group grid grid-cols-[44px_4px_1fr_auto_72px] items-center gap-4 bg-carbon-2 px-4 py-3 transition-colors duration-300 hover:bg-carbon"
              >
                <span className="font-chakra-petch font-bold italic text-[20px] text-paper tabular-nums">
                  P{d.standing}
                </span>
                <span className="h-7 w-[3px]" style={{ background: d.color }} />
                <span className="min-w-0">
                  <span className="block font-chakra-petch font-bold italic uppercase text-[17px] leading-tight text-paper truncate transition-colors duration-300 group-hover:text-red">
                    {d.name}
                  </span>
                  <span className="block font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute truncate">
                    {d.team}
                  </span>
                </span>
                <span className="font-plex-mono text-[11px] tabular-nums text-mute">
                  {d.points === leader ? "Leader" : `−${leader - d.points}`}
                </span>
                <span className="text-right font-plex-mono text-[15px] tabular-nums text-paper">
                  {d.points}
                  <span className="ml-1 text-[10px] text-mute">PTS</span>
                </span>
              </Link>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
