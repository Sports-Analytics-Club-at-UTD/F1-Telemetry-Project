"use client";

import type { CircuitCatalog } from "@/data/circuits/catalog";
import { TrackMap } from "@/components/circuits/shared/TrackMap";

const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== Circuit Backdrop ==================== */
export const CIRCUIT_BACKDROP = "radial-gradient(120% 90% at 50% 38%,#17181d 0%,#0e0e12 55%,var(--color-carbon) 100%)";

/* ==================== Track Card ==================== */
export function TrackCard({
  circuit: c,
  index,
  selected,
  onClick,
}: {
  circuit: CircuitCatalog;
  index: number;
  selected: boolean;
  onClick: () => void;
}) {
  const stats = [
    { label: "Length", value: c.length.toUpperCase() },
    { label: "Laps", value: `${c.laps}` },
    { label: "Lap Record", value: c.lapRecord },
  ];

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative block w-full text-left rounded-[10px] cursor-pointer animate-fade-up motion-reduce:animate-none hover:-translate-y-[3px] hover:shadow-[0_14px_32px_rgba(0,0,0,0.5)]"
      style={{ animationDelay: `${index * 45}ms`, transition: `translate 0.5s ${EASE}, box-shadow 0.5s ${EASE}` }}
    >
      {/* ==================== Clipped Surface ==================== */}
      <div className="relative rounded-[10px] overflow-hidden bg-carbon-2" style={{ clipPath: "inset(0 round 10px)" }}>
        {/* ==================== Track Panel ==================== */}
        <div className="relative aspect-[16/10] overflow-hidden" style={{ background: CIRCUIT_BACKDROP }}>
          <div className="absolute inset-0 dot-grid opacity-40" />
          <TrackMap
            id={c.id}
            trace={selected}
            delay={200 + index * 45}
            className="absolute inset-[6%] w-[88%] h-[88%] group-hover:scale-[1.03]"
            style={{ transition: `scale 0.9s ${EASE}` }}
          />
          <div className="absolute inset-0 film-grain opacity-[0.06] mix-blend-overlay pointer-events-none" />

          {/* ==================== Corner Labels ==================== */}
          <span className="absolute top-4 left-[18px] font-plex-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-red">
            {c.country}
          </span>
          <span className="absolute top-4 right-[18px] font-plex-mono text-[11px] uppercase tracking-[0.18em] text-mute">
            Since {c.firstHeld}
          </span>

          {/* ==================== Accent Line ==================== */}
          <div
            className="absolute top-0 inset-x-0 h-[2px] origin-left scale-x-[0.12] group-hover:scale-x-100 bg-red"
            style={{ scale: selected ? "1 1" : undefined, transition: `scale 0.6s ${EASE}` }}
          />
        </div>

        {/* ==================== Copy ==================== */}
        <div className="px-[18px] pt-4 pb-4 border-t border-line">
          <p className="font-chakra-petch font-bold italic uppercase text-[28px] leading-[1.05] tracking-[-0.01em] text-paper truncate">
            {c.name}
          </p>
          <p className="mt-1 font-plex-mono text-[12px] uppercase tracking-[0.14em] text-mute truncate">{c.fullName}</p>
        </div>

        {/* ==================== Stat Strip ==================== */}
        <div className="grid grid-cols-3 gap-px bg-line border-t border-line">
          {stats.map((s) => (
            <div key={s.label} className="bg-carbon-2 px-[18px] py-3">
              <p className="font-plex-mono text-[10px] uppercase tracking-[0.18em] text-mute">{s.label}</p>
              <p className="mt-1 font-plex-mono text-[15px] text-paper">{s.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ==================== Border ==================== */}
      <div
        className="absolute inset-0 rounded-[10px] border pointer-events-none"
        style={{
          borderColor: selected ? "var(--color-red)" : "var(--color-line)",
          transition: "border-color 0.4s ease",
        }}
      />
    </button>
  );
}
