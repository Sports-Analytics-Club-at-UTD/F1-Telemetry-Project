"use client";

import { useState } from "react";
import { personaBackdrop } from "@/components/drivers/shared/assets";
import { DRIVERS, MOCK_PROFILE } from "@/data/performance/data";

const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== Driver Hero Card ==================== */
export function DriverHeroCard({ d,code,p,index }: { d: (typeof DRIVERS)[number]; code: string; p: (typeof MOCK_PROFILE)[string]; index: number }) {
  const [missing, setMissing] = useState(false);
  const [first, ...rest] = d.name.split(" ");

  return (
    <div
      className="group relative overflow-hidden rounded-[10px] border border-line animate-fade-up motion-reduce:animate-none"
      style={{
        background: personaBackdrop(d.color),
        clipPath: "inset(0 round 10px)",
        animationDelay: `${index * 70}ms`,
      }}
    >
      <div className="absolute inset-x-0 top-0 h-[2px]" style={{ background: d.color }} />
      <div className="absolute inset-0 film-grain opacity-[0.06] mix-blend-overlay pointer-events-none" />

      <div className="relative flex items-stretch">
        {/* ==================== Portrait ==================== */}
        <div className="relative h-[180px] w-[150px] shrink-0 overflow-hidden">
          {!missing ? (
            <img
              src={`/images/driver_personas/f1/${d.photoId}.webp`}
              alt={d.name}
              className="absolute inset-0 h-full w-full object-cover group-hover:scale-[1.04]"
              style={{ objectPosition: "center 18%", transition: `scale 0.9s ${EASE}` }}
              onError={() => setMissing(true)}
            />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center font-chakra-petch text-[34px] font-bold italic text-paper/30">
              {code}
            </span>
          )}
        </div>

        {/* ==================== Copy ==================== */}
        <div className="flex min-w-0 flex-1 flex-col justify-between py-5 pr-6">
          <div>
            <p className="font-plex-mono text-[13px]" style={{ color: d.color }}>
              {code}
            </p>
            <p className="font-plex-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-mute">{first}</p>
            <p className="truncate font-chakra-petch text-[28px] font-bold uppercase italic leading-none text-paper">
              {rest.join(" ")}
            </p>
            <p className="mt-1 font-plex-mono text-[11px] uppercase tracking-[0.14em] text-mute">{d.team}</p>
          </div>
          <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-3">
            {[
              { label: "Best lap", value: p.bestLap },
              { label: "Avg lap", value: p.avgLap },
              { label: "Top speed", value: p.topSpeed },
            ].map((s) => (
              <div key={s.label}>
                <p className="font-plex-mono text-[10px] uppercase tracking-[0.18em] text-mute">{s.label}</p>
                <p className="mt-1 font-plex-mono text-[15px] text-paper tabular-nums">{s.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
