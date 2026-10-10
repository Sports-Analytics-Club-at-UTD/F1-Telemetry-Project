"use client";

import { PANEL, BORDER, H2 } from "@/components/layout";
import { DEVELOPMENTS, TEAM_DETAILS } from "@/data/constructors/standings";
import { TeamLogo } from "@/components/constructors/shared/TeamLogo";

/* ==================== Developments ==================== */
export function Developments() {
  return (
    <div className={PANEL}>
      <div className="flex items-center gap-3 mb-4">
        <div className="h-[2px] w-5 bg-f1-lav" />
        <h2 className={H2}>Recent Developments</h2>
      </div>
      <div className="flex flex-col gap-3">
        {DEVELOPMENTS.map((d) => {
          const teamName = Object.keys(TEAM_DETAILS).find((k) => k.includes(d.team)) ?? "";
          const teamClr = TEAM_DETAILS[teamName]?.color ?? "var(--color-f1-slate)";
          return (
            <div
              key={d.title}
              className="rounded-lg p-4 border-l-[3px]"
              style={{ background: "var(--color-f1-surface-80)", borderLeftColor: teamClr }}
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  <TeamLogo name={teamName} color={teamClr} size={16} invert={false} />
                  <h3 className="font-zen-dots text-[13px] text-white font-normal">{d.title}</h3>
                </div>
                <span
                  className="font-alumni-sans text-[11px] px-2 py-0.5 rounded ml-3 whitespace-nowrap"
                  style={{
                    background: `${teamClr}18`,
                    color: teamClr,
                    border: `1px solid ${teamClr}44`,
                  }}
                >
                  {d.team}
                </span>
              </div>
              <p className="font-alumni-sans text-[13px] text-f1-lav mb-2">{d.body}</p>
              <p className="font-alumni-sans text-[11px] text-f1-slate">Introduced: {d.race}</p>
            </div>
          );
        })}
      </div>
      <div className={BORDER} />
    </div>
  );
}
