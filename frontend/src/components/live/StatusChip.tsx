"use client";

import { countdown, type SessionStatus } from "@/lib/weekendStatus";

/* ==================== Status Chip ==================== */
export function StatusChip({ status, startUtc, now }: { status: SessionStatus; startUtc: string; now: number }) {
  if (status === "live") {
    return (
      <span className="inline-flex items-center gap-2 font-plex-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-red">
        <span className="relative flex w-2 h-2">
          <span className="absolute inset-0 rounded-full bg-red animate-ping motion-reduce:animate-none opacity-75" />
          <span className="relative w-2 h-2 rounded-full bg-red" />
        </span>
        Live
      </span>
    );
  }
  if (status === "finished") {
    return <span className="font-plex-mono text-[11px] uppercase tracking-[0.18em] text-mute">Finished</span>;
  }
  return (
    <span className="font-plex-mono text-[11px] uppercase tracking-[0.14em] text-paper tabular-nums">
      {countdown(startUtc, now)}
    </span>
  );
}
