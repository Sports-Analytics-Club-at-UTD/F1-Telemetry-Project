"use client";

import { getCarUrl } from "@/components/constructors/shared/assets";
import { DEFAULT_TEAM_DETAILS, TEAM_DETAILS } from "@/data/constructors/standings";
import { TeamLogo } from "@/components/constructors/shared/TeamLogo";

const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== Team Card ==================== */
export function TeamCard({ name,rank,points,wins,eloRating,index }: { name: string; rank: number; points: number; wins: number; eloRating: number; index: number }) {
  const d = TEAM_DETAILS[name] ?? DEFAULT_TEAM_DETAILS;
  const carUrl = getCarUrl(d.teamId);
  const mix = (pct: number) => `color-mix(in srgb,${d.color} ${pct}%,var(--color-carbon))`;

  return (
    <div
      className="group relative rounded-[10px] animate-fade-up motion-reduce:animate-none hover:-translate-y-[3px] hover:shadow-[0_14px_32px_rgba(0,0,0,0.5)]"
      style={{ animationDelay: `${index * 45}ms`, transition: `translate 0.5s ${EASE}, box-shadow 0.5s ${EASE}` }}
    >
      {/* ==================== Clipped Surface ==================== */}
      <div
        className="relative overflow-hidden rounded-[10px]"
        style={{
          background: `radial-gradient(110% 90% at 78% 40%,${mix(42)} 0%,${mix(14)} 48%,var(--color-carbon) 86%)`,
          clipPath: "inset(0 round 10px)",
        }}
      >
        <div className="absolute inset-0 film-grain opacity-[0.06] mix-blend-overlay pointer-events-none" />
        {carUrl && (
          <img
            src={carUrl}
            alt=""
            className="pointer-events-none absolute -right-[6%] top-[62px] w-[62%] select-none object-contain group-hover:scale-[1.04]"
            style={{
              maskImage: "linear-gradient(to left, rgba(0,0,0,0.95) 45%, transparent 100%)",
              transition: `scale 0.9s ${EASE}`,
              transformOrigin: "right center",
            }}
          />
        )}

        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "linear-gradient(90deg,var(--color-carbon) 0%,rgba(8,8,10,0.7) 32%,transparent 62%)" }}
        />

        {/* ==================== Accent Line ==================== */}
        <div
          className="absolute top-0 inset-x-0 h-[2px] origin-left scale-x-[0.12] group-hover:scale-x-100"
          style={{ background: d.color, transition: `scale 0.6s ${EASE}` }}
        />

        <div className="relative flex items-start justify-between px-6 pt-5">
          <span className="font-chakra-petch text-[44px] font-bold italic leading-none text-paper/90">P{rank}</span>
          <span className="flex h-11 w-11 items-center justify-center rounded-[8px] border border-white/10 bg-black/30">
            <TeamLogo name={name} color="var(--color-paper)" size={26} />
          </span>
        </div>

        <div className="relative px-6 pt-10 pb-5">
          <p
            className="font-plex-mono text-[11px] font-semibold uppercase tracking-[0.18em]"
            style={{ color: d.color }}
          >
            {d.engine}
          </p>
          <h3 className="mt-1 font-chakra-petch text-[30px] font-bold uppercase italic leading-none tracking-[-0.01em] text-paper">
            {name}
          </h3>
          <p className="mt-2 font-plex-mono text-[11px] uppercase tracking-[0.14em] text-mute">
            {d.drivers.join(" · ")}
          </p>
        </div>

        {/* ==================== Stat Strip ==================== */}
        <div className="relative grid grid-cols-4 gap-px border-t border-white/10 bg-white/10">
          {[
            { label: "Points", value: points },
            { label: "Wins", value: wins },
            { label: "ELO", value: eloRating },
            { label: "Titles", value: d.championships },
          ].map((s) => (
            <div key={s.label} className="bg-carbon/80 px-6 py-3">
              <p className="font-plex-mono text-[10px] uppercase tracking-[0.18em] text-mute">{s.label}</p>
              <p className="mt-1 font-chakra-petch text-[24px] font-bold italic leading-none text-paper tabular-nums">
                {s.value}
              </p>
            </div>
          ))}
        </div>
        <p className="relative border-t border-white/10 bg-carbon/80 px-6 py-2.5 font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">
          {d.base} · Team principal {d.principal}
        </p>
      </div>

      {/* ==================== Border ==================== */}
      <div className="pointer-events-none absolute inset-0 rounded-[10px] border border-line transition-colors duration-500 group-hover:border-line-2" />
    </div>
  );
}
