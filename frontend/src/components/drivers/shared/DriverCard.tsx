"use client";

import { personaBackdrop, personaHoverLight } from "@/components/drivers/shared/assets";
import { DriverPortrait } from "@/components/drivers/shared/DriverPortrait";
import type { Driver, Series } from "@/data/drivers/types";

const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== Driver Card ==================== */
export function DriverCard({ driver, series, index, selected, onClick }: { driver: Driver; series: Series; index: number; selected: boolean; onClick: () => void }) {
  const [first, ...rest] = driver.name.split(" ");

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative block w-full text-left rounded-[10px] cursor-pointer animate-fade-up motion-reduce:animate-none hover:-translate-y-[3px] hover:shadow-[0_14px_32px_rgba(0,0,0,0.5)]"
      style={{
        aspectRatio: "3/4.3",
        animationDelay: `${index * 35}ms`,
        transition: `translate 0.5s ${EASE}, box-shadow 0.5s ${EASE}`,
      }}
    >
      {/* ==================== Clipped Surface ==================== */}
      {/* clip-path keeps the rounded corners while children scale; overflow alone drops them mid-transition */}
      <div
        className="absolute inset-0 rounded-[10px] overflow-hidden isolate"
        style={{ background: personaBackdrop(driver.color), clipPath: "inset(0 round 10px)" }}
      >
        {/* ==================== Hover Light ==================== */}
        <div
          className="absolute inset-0 -z-10 opacity-0 group-hover:opacity-60 pointer-events-none"
          style={{
            background: personaHoverLight(driver.color),
            opacity: selected ? 0.6 : undefined,
            transition: `opacity 0.7s ${EASE}`,
          }}
        />

        {/* ==================== Persona Portrait ==================== */}
        <DriverPortrait
          driver={driver}
          series={series}
          className="absolute inset-0 w-full h-full -z-10 group-hover:scale-[1.035]"
          style={{ transition: `scale 0.9s ${EASE}` }}
        />

        {/* ==================== Shade + Grain ==================== */}
        <div
          className="absolute inset-0 -z-10 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg,transparent 32%,rgba(8,8,10,0.74) 64%,rgba(8,8,10,0.97) 100%)",
          }}
        />
        <div className="absolute inset-0 film-grain opacity-[0.07] mix-blend-overlay pointer-events-none" />

        {/* ==================== Team Line ==================== */}
        <div
          className="absolute top-0 inset-x-0 h-[2px] origin-left scale-x-[0.18] group-hover:scale-x-100"
          style={{
            background: driver.color,
            scale: selected ? "1 1" : undefined,
            transition: `scale 0.6s ${EASE}`,
          }}
        />

        {/* ==================== Copy ==================== */}
        <div className="absolute inset-x-0 bottom-0 px-[18px] pb-4">
          <p className="font-plex-mono text-[15px] mb-1.5" style={{ color: driver.color }}>
            #{driver.number}
          </p>
          <p className="font-plex-mono text-[13px] font-semibold uppercase tracking-[0.18em] text-mute">
            {first}
          </p>
          <p className="font-chakra-petch font-bold italic uppercase text-[25px] leading-[1.05] tracking-[-0.01em] text-paper truncate">
            {rest.join(" ")}
          </p>
          <p className="mt-1 font-plex-mono text-[12px] uppercase tracking-[0.14em] text-mute truncate">
            {driver.team}
          </p>

          <div className="mt-3 pt-2.5 flex justify-between items-baseline gap-2 border-t border-white/10">
            {driver.eloRating !== undefined ? (
              <span className="font-plex-mono text-[14px] text-paper shrink-0">
                <span className="text-mute text-[12px] tracking-[0.14em] mr-1.5">ELO</span>
                {driver.eloRating.toFixed(1)}
              </span>
            ) : (
              <span className="font-plex-mono text-[12px] uppercase tracking-[0.14em] text-mute truncate">
                {driver.backer}
              </span>
            )}
            <span className="font-plex-mono text-[14px] text-paper shrink-0">
              <span className="text-mute text-[12px] tracking-[0.14em] mr-1.5">PTS</span>
              {driver.points}
            </span>
          </div>
        </div>
      </div>

      {/* ==================== Border ==================== */}
      <div
        className="absolute inset-0 rounded-[10px] border pointer-events-none"
        style={{
          borderColor: selected ? driver.color : "var(--color-line)",
          transition: "border-color 0.4s ease",
        }}
      />
    </button>
  );
}
