"use client";

import { MONO_LABEL } from "@/components/layout";
import { CIRCUIT_BACKDROP } from "@/components/circuits/shared/TrackCard";
import { CircuitFlyover } from "@/components/live/CircuitFlyover";
import { StatusChip } from "@/components/live/StatusChip";
import { ALL_CIRCUITS } from "@/data/circuits/catalog";
import { VENUE_TRACK } from "@/data/live/venues";
import type { Weekend } from "@/lib/api";
import { SESSION_SHORT, sessionStatus, sessionTimeLabel } from "@/lib/weekendStatus";

/* ==================== Weekend Panel ==================== */
export function WeekendPanel({
  weekend,
  now,
  selectedKey,
  onSelect,
}: {
  weekend: Weekend;
  now: number;
  selectedKey: string;
  onSelect: (key: string) => void;
}) {
  const trackId = VENUE_TRACK[weekend.location];
  const circuit = ALL_CIRCUITS.find((c) => c.id === trackId);

  return (
    <div className="rounded-[10px] overflow-hidden border border-line bg-carbon-2 animate-fade-up motion-reduce:animate-none">
      <div className="grid grid-cols-3 gap-px bg-line">
        {/* ==================== Event + Schedule ==================== */}
        <div className="bg-carbon-2 p-6 flex flex-col gap-6">
          <div>
            <h3 className={`${MONO_LABEL} mb-2`}>
              Round {weekend.round_number} of {weekend.total_rounds}
            </h3>
            <p className="font-chakra-petch font-bold italic uppercase text-[34px] leading-[1] tracking-[-0.015em] text-paper">
              {weekend.event_name}
            </p>
            <p className="mt-2 font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
              {circuit?.fullName ?? weekend.location} · {weekend.country}
            </p>
          </div>

          <div className="flex flex-col gap-px bg-line border border-line">
            {weekend.sessions.map((s) => {
              const { day, time } = sessionTimeLabel(s.start_utc);
              const active = s.key === selectedKey;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => onSelect(s.key)}
                  className={`relative flex items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer transition-colors duration-300 ${
                    active ? "bg-carbon" : "bg-carbon-2 hover:bg-carbon"
                  }`}
                >
                  <span
                    className="absolute left-0 top-0 bottom-0 w-[2px] bg-red origin-top"
                    style={{ scale: active ? "1 1" : "1 0", transition: "scale 0.4s cubic-bezier(0.16,1,0.3,1)" }}
                  />
                  <span className="min-w-0">
                    <span className="block font-chakra-petch font-bold italic uppercase text-[17px] leading-tight text-paper">
                      {SESSION_SHORT[s.key] ?? s.name}
                    </span>
                    <span className="block mt-0.5 font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">
                      {day} · {time}
                    </span>
                  </span>
                  <StatusChip status={sessionStatus(s, now)} startUtc={s.start_utc} now={now} />
                </button>
              );
            })}
          </div>
          <p className="mt-auto font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">
            Times in your local time zone
          </p>
        </div>

        {/* ==================== Flyover ==================== */}
        <div className="col-span-2 relative min-h-[460px] overflow-hidden" style={{ background: CIRCUIT_BACKDROP }}>
          <div className="absolute inset-0 dot-grid opacity-40" />
          {trackId ? (
            <div className="absolute inset-6">
              <CircuitFlyover trackId={trackId} />
            </div>
          ) : (
            <p className="absolute inset-0 flex items-center justify-center font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
              {weekend.location}
            </p>
          )}
          <div className="absolute inset-0 film-grain opacity-[0.05] mix-blend-overlay pointer-events-none" />
        </div>
      </div>
    </div>
  );
}
