"use client";

import { MONO_LABEL } from "@/components/layout";
import { CircuitFlyover } from "@/components/live/CircuitFlyover";
import { ALL_CIRCUITS } from "@/data/circuits/catalog";
import { VENUE_TRACK } from "@/data/live/venues";
import type { Weekend, WeekendSession } from "@/lib/api";
import { SESSION_SHORT, countdown, sessionStatus, sessionTimeLabel } from "@/lib/weekendStatus";

/* ==================== Weekend Panel ==================== */
// The event and the picked session on the left, the circuit flyover on the right
export function WeekendPanel({
  weekend,
  session,
  now,
  testing = false,
}: {
  weekend: Weekend;
  session: WeekendSession | null;
  now: number;
  // Test replay shows a finished session as if it were live
  testing?: boolean;
}) {
  const trackId = VENUE_TRACK[weekend.location];
  const circuit = ALL_CIRCUITS.find((c) => c.id === trackId);
  const status = session ? (testing ? "live" : sessionStatus(session, now)) : null;
  const when = session ? sessionTimeLabel(session.start_utc) : null;

  return (
    <section className="relative grid min-h-[480px] grid-cols-12 items-center gap-8 animate-fade-up motion-reduce:animate-none">
      {/* ==================== Event + Session ==================== */}
      <div className="relative z-10 col-span-5 flex flex-col gap-8">
        <div>
          <p className={`${MONO_LABEL} mb-3`}>
            Round {weekend.round_number} of {weekend.total_rounds}
          </p>
          <h2 className="font-chakra-petch text-[52px] font-bold uppercase italic leading-[0.95] tracking-[-0.015em] text-paper">
            {weekend.event_name}
          </h2>
          <p className="mt-3 font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
            {circuit?.fullName ?? weekend.location}, {weekend.country}
          </p>
        </div>

        {session && when && (
          <div key={session.key} className="border-t border-line pt-6 animate-fade-in motion-reduce:animate-none">
            <div className="flex items-baseline justify-between gap-4">
              <p className="font-chakra-petch text-[26px] font-bold uppercase italic leading-none text-paper">
                {SESSION_SHORT[session.key] ?? session.name}
              </p>
              <p className="font-plex-mono text-[11px] uppercase tracking-[0.14em] text-mute">
                {when.day}, {when.time}
              </p>
            </div>

            {status === "upcoming" && (
              <>
                <p className={`${MONO_LABEL} mt-6 mb-2`}>Lights out in</p>
                <p className="font-chakra-petch text-[56px] font-bold italic leading-none tracking-[-0.02em] tabular-nums text-paper">
                  {countdown(session.start_utc, now)}
                </p>
              </>
            )}
            {status === "live" && (
              <p className="mt-6 inline-flex items-center gap-3 font-chakra-petch text-[40px] font-bold uppercase italic leading-none text-red">
                <span className="relative flex h-3 w-3">
                  <span className="absolute inset-0 rounded-full bg-red opacity-75 animate-ping motion-reduce:animate-none" />
                  <span className="relative h-3 w-3 rounded-full bg-red" />
                </span>
                Live now
                {testing && (
                  <span className="font-plex-mono text-[11px] not-italic tracking-[0.14em] text-[#f59e0b]">
                    Test replay
                  </span>
                )}
              </p>
            )}
            {status === "finished" && (
              <p className="mt-6 font-chakra-petch text-[40px] font-bold uppercase italic leading-none text-mute">
                Finished
              </p>
            )}
            <p className="mt-5 font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">
              {status === "upcoming"
                ? "Cars appear on track the moment the session goes green. Local time"
                : "Times in your local time zone"}
            </p>
          </div>
        )}
      </div>

      {/* ==================== Flyover ==================== */}
      <div className="relative col-span-7 h-[480px]">
        {trackId ? (
          <CircuitFlyover trackId={trackId} />
        ) : (
          <p className="absolute inset-0 flex items-center justify-center font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
            {weekend.location}
          </p>
        )}
      </div>
    </section>
  );
}
