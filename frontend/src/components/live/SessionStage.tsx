"use client";

import { useSearchParams } from "next/navigation";
import { LiveTiming } from "@/components/live/LiveTiming";
import type { Weekend, WeekendSession } from "@/lib/api";
import { sessionStatus } from "@/lib/weekendStatus";

/* ==================== Session Stage ==================== */
// Timing for the picked session once it is running, finished or replayed
export function SessionStage({ weekend, session, now }: { weekend: Weekend; session: WeekendSession; now: number }) {
  const status = sessionStatus(session, now);
  const replaying = useSearchParams().has("replay");
  if (status === "upcoming" && !replaying) return null;
  return <LiveTiming key={`${session.key}-${status}`} weekend={weekend} session={session} status={status} />;
}
