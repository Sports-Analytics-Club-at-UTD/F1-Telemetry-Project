"use client";

import { MONO_LABEL, SLATE } from "@/components/layout";
import { TEAM_DETAILS, TECHNICAL } from "@/data/constructors/standings";
import { TeamLogo } from "@/components/constructors/shared/TeamLogo";

/* ==================== Technical ==================== */
export function Technical() {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-line bg-line">
      {TECHNICAL.map((t, i) => {
        const color = TEAM_DETAILS[t.team]?.color ?? SLATE;
        return (
          <div
            key={t.team}
            className="flex flex-col gap-5 bg-carbon-2 p-6 animate-fade-up motion-reduce:animate-none"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="h-8 w-[3px] shrink-0" style={{ background: color }} />
                <TeamLogo name={t.team} color={color} size={22} />
                <span className="truncate font-chakra-petch text-[20px] font-bold uppercase italic text-paper">
                  {t.team}
                </span>
              </div>
              <span className="text-right">
                <span className={`${MONO_LABEL} block`}>Overall</span>
                <span className="font-chakra-petch text-[30px] font-bold italic leading-none text-paper">
                  {t.overall}
                </span>
              </span>
            </div>
            <div className="flex flex-col gap-3">
              {t.metrics.map((m) => (
                <div key={m.label}>
                  <div className="mb-1.5 flex justify-between font-plex-mono text-[11px] uppercase tracking-[0.14em]">
                    <span className="text-mute">{m.label}</span>
                    <span className="text-paper tabular-nums">{m.pct}%</span>
                  </div>
                  <div className="h-[4px] w-full bg-line">
                    <div
                      className="h-full origin-left animate-[bar-grow_0.9s_cubic-bezier(0.16,1,0.3,1)_both] motion-reduce:animate-none"
                      style={{ width: `${m.pct}%`, background: color, animationDelay: `${150 + i * 60}ms` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
