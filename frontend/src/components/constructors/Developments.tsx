"use client";

import { MONO_LABEL, PANEL_COPY } from "@/components/layout";
import { DEVELOPMENTS, TEAM_DETAILS } from "@/data/constructors/standings";
import { TeamLogo } from "@/components/constructors/shared/TeamLogo";

/* ==================== Developments ==================== */
export function Developments() {
  return (
    <div className="grid grid-cols-3 gap-px overflow-hidden rounded-[10px] border border-line bg-line">
      {DEVELOPMENTS.map((d, i) => {
        const teamName = Object.keys(TEAM_DETAILS).find((k) => k.includes(d.team)) ?? "";
        const color = TEAM_DETAILS[teamName]?.color ?? "var(--color-mute)";
        return (
          <div
            key={d.title}
            className="relative flex flex-col gap-4 bg-carbon-2 p-6 animate-fade-up motion-reduce:animate-none"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <span className="absolute inset-x-0 top-0 h-[2px]" style={{ background: color }} />
            <div className="flex items-center justify-between gap-3">
              <span
                className="flex items-center gap-2 font-plex-mono text-[11px] font-semibold uppercase tracking-[0.18em]"
                style={{ color }}
              >
                <TeamLogo name={teamName} color={color} size={16} />
                {d.team}
              </span>
              <span className={MONO_LABEL}>{d.race}</span>
            </div>
            <h3 className="font-chakra-petch text-[24px] font-bold uppercase italic leading-tight text-paper">
              {d.title}
            </h3>
            <p className={PANEL_COPY}>{d.body}</p>
          </div>
        );
      })}
    </div>
  );
}
