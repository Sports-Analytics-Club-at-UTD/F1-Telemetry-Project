"use client";

import { X } from "lucide-react";
import { MONO_LABEL, PANEL_COPY } from "@/components/layout";
import { StatGrid } from "@/components/shared/StatGrid";
import { CIRCUIT_BACKDROP } from "@/components/circuits/shared/TrackCard";
import { TrackMap } from "@/components/circuits/shared/TrackMap";
import { DriverLink } from "@/components/circuits/shared/DriverLink";
import type { CircuitCatalog } from "@/data/circuits/catalog";

const CELL = "bg-carbon-2 p-6 flex flex-col gap-4";

/* ==================== Circuit Detail ==================== */
export function CircuitDetail({ circuit: c, onClose }: { circuit: CircuitCatalog; onClose: () => void }) {
  const km = parseFloat(c.length);
  const distance = Number.isFinite(km) ? `${(km * c.laps).toFixed(1)} KM` : "–";

  return (
    <div
      key={c.id}
      className="rounded-[10px] overflow-hidden border bg-carbon-2 animate-fade-in motion-reduce:animate-none"
      style={{ borderColor: "color-mix(in srgb,var(--color-red) 35%,var(--color-line))" }}
    >
      {/* ==================== Header ==================== */}
      <div
        className="relative flex items-center justify-between gap-6 px-6 py-5 border-b border-line"
        style={{
          background:
            "linear-gradient(90deg,color-mix(in srgb,var(--color-red) 16%,var(--color-carbon-2)) 0%,var(--color-carbon-2) 62%)",
        }}
      >
        <div className="absolute inset-0 film-grain opacity-[0.05] mix-blend-overlay pointer-events-none" />
        <div className="relative flex items-center gap-5 min-w-0">
          <div
            className="w-[128px] h-[96px] rounded-[6px] overflow-hidden shrink-0 border border-line flex items-center"
            style={{ background: CIRCUIT_BACKDROP }}
          >
            <TrackMap id={c.id} line={8} className="w-full h-auto" />
          </div>
          <div className="min-w-0">
            <h2 className="font-chakra-petch font-bold italic uppercase text-[40px] leading-[0.95] tracking-[-0.015em] text-paper truncate">
              {c.name}
            </h2>
            <p className="mt-2 font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
              {c.fullName} · {c.country}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="relative w-9 h-9 shrink-0 flex items-center justify-center border border-line text-mute cursor-pointer transition-colors duration-300 hover:text-paper hover:border-line-2"
        >
          <X size={16} strokeWidth={1.75} />
        </button>
      </div>

      {/* ==================== Body ==================== */}
      <div className="grid grid-cols-3 gap-px bg-line">
        {/* ==================== About + Circuit ==================== */}
        <div className={`${CELL} gap-6`}>
          <div>
            <h3 className={`${MONO_LABEL} mb-3`}>About</h3>
            <p className={PANEL_COPY}>{c.description}</p>
          </div>
          <StatGrid
            title="Circuit"
            stats={[
              { label: "Length", value: c.length.toUpperCase() },
              { label: "Laps", value: `${c.laps}` },
              { label: "Distance", value: distance },
              { label: "Overtaking", value: c.overtakingDifficulty },
            ]}
          />
        </div>

        {/* ==================== Track Map ==================== */}
        <div className={CELL}>
          <h3 className={MONO_LABEL}>Track Map</h3>
          <div
            className="relative flex-1 min-h-[260px] rounded-[6px] border border-line overflow-hidden"
            style={{ background: CIRCUIT_BACKDROP }}
          >
            {/* Pinned to the box so the layout scales to fit both width and height */}
            <div className="absolute inset-0 dot-grid opacity-40" />
            <TrackMap id={c.id} line={6} className="absolute inset-4 w-[calc(100%-32px)] h-[calc(100%-32px)]" />
          </div>
          <p className="flex items-center gap-2 font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">
            <span className="w-3 h-2 bg-[repeating-linear-gradient(90deg,var(--color-paper)_0_3px,#0d0d10_3px_6px)]" />
            Start / finish
          </p>
        </div>

        {/* ==================== Lap Record + History ==================== */}
        <div className={`${CELL} gap-6`}>
          <div>
            <h3 className={`${MONO_LABEL} mb-2`}>Lap Record</h3>
            <p className="font-chakra-petch font-bold italic text-[64px] leading-none tracking-[-0.02em] text-paper">
              {c.lapRecord}
            </p>
            <p className="mt-3 flex items-center gap-2 font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
              <DriverLink name={c.lapRecordHolder} driverId={c.lapRecordHolderId} />· {c.lapRecordYear}
            </p>
          </div>
          <StatGrid
            title="History"
            stats={[
              { label: "First Held", value: `${c.firstHeld}` },
              { label: "Times Held", value: `${c.timesHeld}` },
            ]}
          />
          <div className="mt-auto border-t border-line pt-4">
            <p className={`${MONO_LABEL} mb-2`}>Most Wins</p>
            <DriverLink name={c.mostWinsDriver} driverId={c.mostWinsDriverId} />
          </div>
        </div>
      </div>
    </div>
  );
}
