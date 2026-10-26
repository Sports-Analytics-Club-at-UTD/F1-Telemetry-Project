"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PAGE, INNER, MONO_LABEL, PANEL_COPY } from "@/components/layout";
import { Intro } from "@/components/live/Intro";
import { WeekendPanel } from "@/components/live/WeekendPanel";
import { SessionStage } from "@/components/live/SessionStage";
import { Standings } from "@/components/live/Standings";
import { fetchWeekend, type Weekend } from "@/lib/api";
import { sessionStatus } from "@/lib/weekendStatus";

/* ==================== Use Now ==================== */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/* ==================== Default Session ==================== */
function defaultSession(weekend: Weekend, now: number): string {
  const statuses = weekend.sessions.map((s) => sessionStatus(s, now));
  const live = statuses.indexOf("live");
  if (live >= 0) return weekend.sessions[live].key;
  const finished = statuses.lastIndexOf("finished");
  return weekend.sessions[finished >= 0 ? finished : 0]?.key ?? "R";
}

/* ==================== Live Page Content ==================== */
function LivePageContent() {
  const searchParams = useSearchParams();
  const now = useNow();
  const [weekend, setWeekend] = useState<Weekend | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionKey, setSessionKey] = useState(searchParams.get("session") ?? "");

  useEffect(() => {
    const year = Number(searchParams.get("year")) || new Date().getUTCFullYear();
    const round = Number(searchParams.get("round")) || undefined;
    fetchWeekend(year, round)
      .then((data) => {
        setWeekend(data);
        setSessionKey((key) => (data.sessions.some((s) => s.key === key) ? key : defaultSession(data, Date.now())));
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load the weekend schedule"));
  }, []);

  const session = weekend?.sessions.find((s) => s.key === sessionKey) ?? null;

  return (
    <main className={PAGE}>
      <Intro weekend={weekend} sessionKey={sessionKey} onSessionChange={setSessionKey} />
      <div className={INNER}>
        {error && (
          <div className="rounded-[10px] border border-line bg-carbon-2 p-6">
            <h3 className={`${MONO_LABEL} mb-2`}>Weekend unavailable</h3>
            <p className={PANEL_COPY}>
              {error}. The Live page reads the schedule from the simulation backend, so make sure it is running on port
              8000.
            </p>
          </div>
        )}
        {weekend && <WeekendPanel weekend={weekend} now={now} selectedKey={sessionKey} onSelect={setSessionKey} />}
        {weekend && session && <SessionStage weekend={weekend} session={session} now={now} />}
        {weekend && weekend.year === 2026 && <Standings />}
      </div>
    </main>
  );
}

/* ==================== Live Page ==================== */
export default function LivePage() {
  return (
    <Suspense fallback={null}>
      <LivePageContent />
    </Suspense>
  );
}
