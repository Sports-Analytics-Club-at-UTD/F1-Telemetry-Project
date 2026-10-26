"use client";

import { PageHero } from "@/components/shared/PageHero";
import type { Weekend } from "@/lib/api";
import { SESSION_SHORT } from "@/lib/weekendStatus";

/* ==================== Intro ==================== */
export function Intro({
  weekend,
  sessionKey,
  onSessionChange,
}: {
  weekend: Weekend | null;
  sessionKey: string;
  onSessionChange: (key: string) => void;
}) {
  const watermark = weekend?.location ?? "Live";
  const tabs = weekend
    ? weekend.sessions.map((s) => ({ id: s.key, label: SESSION_SHORT[s.key] ?? s.name, watermark }))
    : [{ id: "", label: "Loading weekend", watermark }];

  return <PageHero title="Live" tabs={tabs} active={sessionKey} onChange={onSessionChange} />;
}
