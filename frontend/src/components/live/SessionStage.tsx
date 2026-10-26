"use client";

import { useSearchParams } from "next/navigation";
import { MONO_LABEL, PANEL_COPY } from "@/components/layout";
import { LiveTiming } from "@/components/live/LiveTiming";
import { StatusChip } from "@/components/live/StatusChip";
import type { Weekend, WeekendSession } from "@/lib/api";
import { SESSION_SHORT, countdown, sessionStatus, sessionTimeLabel } from "@/lib/weekendStatus";

/* ==================== Session Stage ==================== */
export function SessionStage({ weekend, session, now }: { weekend: Weekend; session: WeekendSession; now: number }) {
  const status = sessionStatus(session, now);
  const { day, time } = sessionTimeLabel(session.start_utc);
  const replaying = useSearchParams().has("replay");

  return (
    <section className="flex flex-col gap-4">
      {/* ==================== Stage Header ==================== */}
      <div className="flex items-end justify-between gap-6 border-b border-line pb-4">
        <div>
          <p className={`${MONO_LABEL} mb-1`}>
            {day} · {time}
          </p>
          <h2 className="font-chakra-petch font-bold italic uppercase text-[40px] leading-[0.95] tracking-[-0.015em] text-paper">
            {SESSION_SHORT[session.key] ?? session.name}
          </h2>
        </div>
        <StatusChip status={status} startUtc={session.start_utc} now={now} />
      </div>

      {status === "upcoming" && !replaying ? (
        <div className="relative overflow-hidden rounded-[10px] border border-line bg-carbon-2 p-6">
          <div className="absolute inset-0 film-grain opacity-[0.05] mix-blend-overlay pointer-events-none" />
          <h3 className={`${MONO_LABEL} mb-3`}>Lights out in</h3>
          <p className="font-chakra-petch font-bold italic text-[64px] leading-none tracking-[-0.02em] text-paper tabular-nums">
            {countdown(session.start_utc, now)}
          </p>
          <p className={`${PANEL_COPY} mt-3`}>
            The cars appear here on track the moment the session goes green, with the running order and live telemetry
            for every driver.
          </p>
        </div>
      ) : (
        <LiveTiming key={`${session.key}-${status}`} weekend={weekend} session={session} status={status} />
      )}
    </section>
  );
}
