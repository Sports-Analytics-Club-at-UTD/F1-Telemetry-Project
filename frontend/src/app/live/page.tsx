"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PAGE, INNER, MONO_LABEL, PANEL_COPY } from "@/components/layout";
import { PageHero } from "@/components/shared/PageHero";
import { WeekendPanel } from "@/components/live/WeekendPanel";
import { SessionStage } from "@/components/live/SessionStage";
import { Standings } from "@/components/live/Standings";
import { fetchWeekend, type Weekend } from "@/lib/api";
import { SESSION_SHORT, sessionStatus } from "@/lib/weekendStatus";

function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

function defaultSession(weekend: Weekend, now: number): string {
  const statuses = weekend.sessions.map((s) => sessionStatus(s, now));
  const live = statuses.indexOf("live");
  if (live >= 0) return weekend.sessions[live].key;
  const finished = statuses.lastIndexOf("finished");
  return weekend.sessions[finished >= 0 ? finished : 0]?.key ?? "R";
}

/* ==================== Live Page ==================== */
export default function LivePage() {
  return (
    <Suspense fallback={null}>
      <LivePageContent />
    </Suspense>
  );
}

/* ==================== Live Page Content ==================== */
function LivePageContent() {
  const searchParams = useSearchParams();
  const now = useNow();
  const [weekend, setWeekend] = useState<Weekend | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionKey, setSessionKey] = useState(searchParams.get("session") ?? "");
  const yearParam = searchParams.get("year");
  const roundParam = searchParams.get("round");
  const testing = searchParams.has("replay");

  const sessionParam = searchParams.get("session") ?? "";
  const [seenSessionParam, setSeenSessionParam] = useState(sessionParam);
  if (sessionParam !== seenSessionParam) {
    setSeenSessionParam(sessionParam);
    if (sessionParam) setSessionKey(sessionParam);
  }

  useEffect(() => {
    const year = Number(yearParam) || new Date().getUTCFullYear();
    const round = Number(roundParam) || undefined;
    fetchWeekend(year, round)
      .then((data) => {
        setWeekend(data);
        setSessionKey((key) => (data.sessions.some((s) => s.key === key) ? key : defaultSession(data, Date.now())));
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load the weekend schedule"));
  }, [yearParam, roundParam]);

  const session = weekend?.sessions.find((s) => s.key === sessionKey) ?? null;
  const status = session ? (testing ? "live" : sessionStatus(session, now)) : null;
  const countingDown = status === null || status === "upcoming";
  const watermark = weekend?.location ?? "Live";
  const tabs = weekend
    ? weekend.sessions.map((s) => ({ id: s.key, label: SESSION_SHORT[s.key] ?? s.name, watermark }))
    : [{ id: "", label: "Loading weekend", watermark }];

  return (
    <main className={PAGE}>
      <PageHero title="Live" tabs={tabs} active={sessionKey} onChange={setSessionKey} />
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
        {weekend && countingDown && <WeekendPanel weekend={weekend} session={session} now={now} testing={testing} />}
        {weekend && session && !countingDown && <SessionStage weekend={weekend} session={session} now={now} />}
        {weekend && countingDown && weekend.year === 2026 && <Standings />}
      </div>
    </main>
  );
}
