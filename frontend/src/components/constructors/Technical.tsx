"use client";

import { PANEL, BORDER, H2, META } from "@/components/layout";
import { TEAM_DETAILS, TECHNICAL } from "@/data/constructors/standings";
import { TeamLogo } from "@/components/constructors/shared/TeamLogo";

/* ==================== Technical ==================== */
export function Technical() {
  return (
    <div className={PANEL}>
      <div className="flex items-center gap-3 mb-4">
        <div className="h-[2px] w-5 bg-f1-steel" />
        <h2 className={H2}>Technical Performance</h2>
      </div>
      <div className="flex flex-col gap-3">
        {TECHNICAL.map((t) => (
          <div
            key={t.team}
            className="rounded-lg p-4 border"
            style={{
              background: `${TEAM_DETAILS[t.team]?.color ?? "var(--color-f1-slate)"}0d`,
              borderColor: `${TEAM_DETAILS[t.team]?.color ?? "var(--color-f1-slate)"}33`,
            }}
          >
            <div className="flex justify-between mb-3">
              <div className="flex items-center gap-2">
                <TeamLogo
                  name={t.team}
                  color={TEAM_DETAILS[t.team]?.color ?? "var(--color-f1-slate)"}
                  size={20}
                  invert={false}
                />
                <span className="font-alumni-sans text-[15px] text-white font-semibold">
                  {t.team}
                </span>
              </div>
              <span className="font-alumni-sans text-[15px] text-f1-green font-semibold">
                {t.overall}
              </span>
            </div>
            {t.metrics.map((m) => (
              <div key={m.label} className="mb-2">
                <div className="flex justify-between mb-1">
                  <span className={META}>{m.label}</span>
                  <span className="font-alumni-sans text-[13px] text-white">{m.pct}%</span>
                </div>
                <div className="bg-white/[0.06] rounded-full h-[5px]">
                  <div
                    className="h-[5px] rounded-full"
                    style={{
                      width: `${m.pct}%`,
                      background: TEAM_DETAILS[t.team]?.color ?? "var(--color-f1-red)",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className={BORDER} />
    </div>
  );
}
