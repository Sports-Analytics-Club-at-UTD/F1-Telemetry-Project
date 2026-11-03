"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MONO_LABEL, PANEL_COPY } from "@/components/layout";
import { GapRing } from "@/components/live/GapRing";
import { LiveStage } from "@/components/live/LiveStage";
import { PitStops } from "@/components/live/PitStops";
import { RaceControl } from "@/components/live/RaceControl";
import { TeamRadio } from "@/components/live/TeamRadio";
import { TimingBoard } from "@/components/live/TimingBoard";
import { LivePanel, PanelEmpty, PanelTabs } from "@/components/live/shared/LivePanel";
import { DELAYS_S } from "@/components/live/shared/format";
import { ALL_CIRCUITS } from "@/data/circuits/catalog";
import { VENUE_TRACK } from "@/data/live/venues";
import { fetchLiveSession, fetchLiveTrack, type LiveTrack, type Weekend, type WeekendSession } from "@/lib/api";
import { LiveStream, liveSocketUrl, type LiveMeta } from "@/lib/liveStream";
import type { TrackBoundaries } from "@/lib/telemetry";
import type { SessionStatus } from "@/lib/weekendStatus";

const DEFAULT_DELAY_S = 10;
const DELAY_KEY = "tracksense.liveDelay";

type FeedView = "timing" | "control" | "pits" | "radio";
const FEED_TABS: { id: FeedView; label: string }[] = [
  { id: "timing", label: "Timing" },
  { id: "control", label: "Race control" },
  { id: "pits", label: "Pit stops" },
  { id: "radio", label: "Radio" },
];

function savedDelay(): number {
  try {
    const value = Number(window.localStorage.getItem(DELAY_KEY));
    return DELAYS_S.includes(value) ? value : DEFAULT_DELAY_S;
  } catch {
    return DEFAULT_DELAY_S;
  }
}

type Mode = "live" | "replay" | "final";
type Feed = { kind: "connecting"; note?: string } | { kind: "ready" } | { kind: "error"; message: string };
type Link = { key: number; startMs: number; endMs: number; mode: Mode; clock: () => number };

function toBoundaries(t: LiveTrack): TrackBoundaries {
  return {
    inner: t.inner,
    outer: t.outer,
    center: t.center,
    corridorWidthM: t.corridor_width_m,
    sectorSplits: [],
    drsZones: [],
    finishLine: t.finish_line,
    pitLane: t.pit_lane,
    rotation: t.rotation,
    corners: t.corners,
  };
}

function explain(message: string): string {
  if (/authenticat|api key|401/i.test(message)) {
    return "OpenF1 only serves data to account holders while a session is running. Add OPENF1_USERNAME and OPENF1_PASSWORD to the repo .env and restart the backend.";
  }
  return message;
}

/* ==================== Live Timing ==================== */
// The live session on the Simulation's components, fed by the engine's 25 fps stream
export function LiveTiming({ weekend, session, status }: { weekend: Weekend; session: WeekendSession; status: SessionStatus }) {
  const params = useSearchParams();
  const replayFrom = params.get("replay");
  // Test mode can fast forward a replay with speed 2 or 4
  const replaySpeed = Math.max(0.25, Math.min(8, Number(params.get("speed")) || 1));
  const [feed, setFeed] = useState<Feed>({ kind: "connecting" });
  const [track, setTrack] = useState<TrackBoundaries | null>(null);
  const [link, setLink] = useState<Link | null>(null);
  const [stream, setStream] = useState<LiveStream | null>(null);
  const [meta, setMeta] = useState<LiveMeta | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [feedView, setFeedView] = useState<FeedView>("timing");
  const [delayS, setDelayS] = useState(savedDelay);
  const isRace = session.key === "R" || session.key === "S";

  const changeDelay = (s: number) => {
    setDelayS(s);
    try {
      window.localStorage.setItem(DELAY_KEY, String(s));
    } catch {
      /* ==================== Storage Blocked ==================== */
    }
  };

  // ==================== Session + Track ====================
  useEffect(() => {
    let cancelled = false;
    let retry: ReturnType<typeof setInterval> | undefined;
    let again: ReturnType<typeof setTimeout> | undefined;
    const connect = async () => {
      try {
        const info = await fetchLiveSession(weekend.year, weekend.location, session.name);
        const opened = Date.now();
        const replayStart = replayFrom ? Date.parse(replayFrom) : null;
        // Replay with a UTC time follows a past session as if it were live
        const mode: Mode = replayStart != null ? "replay" : status === "live" ? "live" : "final";
        const endMs = Date.parse(info.date_end);
        const clock =
          mode === "replay"
            ? () => replayStart! + (Date.now() - opened) * replaySpeed
            : mode === "live"
              ? () => Date.now()
              : () => endMs;
        if (cancelled) return;
        setLink({ key: info.session_key, startMs: Date.parse(info.date_start), endMs, mode, clock });

        // A missing outline never stops the timing, the map fills in later
        const loadTrack = async () => {
          try {
            const t = await fetchLiveTrack(info.session_key);
            if (!cancelled) setTrack(toBoundaries(t));
            return t.complete;
          } catch {
            return false;
          }
        };
        if (!(await loadTrack()))
          retry = setInterval(() => void loadTrack().then((done) => done && clearInterval(retry)), 60_000);
      } catch (e) {
        if (cancelled) return;
        const message = e instanceof Error ? e.message : String(e);
        // The OpenF1 request limit resets each minute, wait and try again
        if (/rate limit|budget/i.test(message)) {
          setFeed({ kind: "connecting", note: "Waiting for OpenF1, the request limit resets each minute" });
          again = setTimeout(() => void connect(), 10_000);
          return;
        }
        setFeed({ kind: "error", message: explain(message) });
      }
    };
    void connect();
    return () => {
      cancelled = true;
      clearInterval(retry);
      clearTimeout(again);
    };
  }, [weekend.year, weekend.location, session.name, status, replayFrom, replaySpeed]);

  // ==================== Stream ====================
  // A new delay opens a new stream
  useEffect(() => {
    if (!link) return;
    const live = new LiveStream(
      liveSocketUrl(
        link.key,
        link.mode === "final" ? 0 : delayS,
        link.mode === "replay" ? replayFrom : null,
        replaySpeed,
      ),
    );
    // The stage mounts on the first timing message, when there is something to show
    const offMeta = live.onMeta((m) => {
      setStream(live);
      setMeta(m);
      setFeed({ kind: "ready" });
    });
    const offError = live.onError((message) => setFeed({ kind: "error", message: explain(message) }));
    const offWait = live.onWait((note) => setFeed({ kind: "connecting", note }));
    return () => {
      offMeta();
      offError();
      offWait();
      live.close();
    };
  }, [link, delayS, replayFrom, replaySpeed]);

  // Session time on screen, radio clips appear when the cars reach them
  const followClock = useMemo(
    () => (link ? () => link.clock() - (link.mode === "final" ? 0 : delayS * 1000) : null),
    [link, delayS],
  );

  if (feed.kind === "error") {
    return (
      <div className="rounded-[10px] border border-line bg-carbon-2 p-6">
        <h3 className={`${MONO_LABEL} mb-2`}>Live timing unavailable</h3>
        <p className={PANEL_COPY}>{feed.message}</p>
      </div>
    );
  }

  const cars = meta?.drivers ?? {};
  const order = Object.entries(cars).sort(([, a], [, b]) =>
    isRace || a.best_lap_s == null || b.best_lap_s == null
      ? (a.position ?? 99) - (b.position ?? 99) || (a.best_lap_s == null ? 1 : 0) - (b.best_lap_s == null ? 1 : 0)
      : a.best_lap_s - b.best_lap_s,
  );
  const circuit = ALL_CIRCUITS.find((c) => c.id === VENUE_TRACK[weekend.location]);
  const sessionInfo = {
    event_name: weekend.event_name,
    location: weekend.location,
    country: weekend.country,
    round: weekend.round_number,
    total_laps: isRace ? circuit?.laps : undefined,
  };
  const followed = followClock ? followClock() : 0;
  const mode = feed.kind === "ready" && link ? link.mode : "connecting";
  const pick = (code: string) => setFocus((prev) => (prev === code ? null : code));
  const feedTabs = <PanelTabs tabs={FEED_TABS} active={feedView} onChange={setFeedView} />;
  const messages = meta?.race_control ?? [];

  return (
    <div className="flex flex-col gap-6">
      {stream && link ? (
        <LiveStage
          stream={stream}
          track={track}
          sessionInfo={sessionInfo}
          isRace={isRace}
          mode={mode}
          startMs={link.startMs}
          endMs={link.endMs}
          selected={focus}
          onPick={pick}
          delayS={delayS}
          onDelay={changeDelay}
          latest={messages.find((m) => (m.flag ?? "").toUpperCase() !== "BLUE") ?? null}
          onClose={() => setFocus(null)}
          sessionKey={`live-${link.key}-${replayFrom ?? ""}`}
          radio={(code) =>
            followClock && (
              <TeamRadio
                title="Team radio"
                className="max-h-[300px]"
                sessionKey={link.key}
                clock={followClock}
                final={link.mode === "final"}
                now={followed}
                driver={code}
              />
            )
          }
        />
      ) : (
        <div className="flex h-[640px] items-center justify-center bg-deep font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
          {feed.kind === "connecting" ? (feed.note ?? "Connecting to OpenF1") : "Connecting"}
        </div>
      )}

      {/* ==================== Timing + Race Control + Pits + Radio ==================== */}
      <div className="grid grid-cols-12 gap-3">
        <div className="col-span-8">
          {feedView === "timing" && (
            <TimingBoard
              title={feedTabs}
              order={order}
              isRace={isRace}
              totalLaps={sessionInfo.total_laps}
              selected={focus}
              onSelect={pick}
            />
          )}
          {feedView === "control" && (
            <RaceControl title={feedTabs} className="h-[560px]" messages={messages} now={followed} />
          )}
          {feedView === "pits" && (
            <PitStops title={feedTabs} className="h-[560px]" stops={meta?.pits ?? []} now={followed} />
          )}
          {feedView === "radio" &&
            (link ? (
              <TeamRadio
                title={feedTabs}
                className="h-[560px]"
                sessionKey={link.key}
                clock={followClock ?? link.clock}
                final={link.mode === "final"}
                now={followed}
              />
            ) : (
              <LivePanel title={feedTabs} className="h-[560px]">
                <PanelEmpty>Connecting</PanelEmpty>
              </LivePanel>
            ))}
        </div>

        {/* ==================== Gap Ring ==================== */}
        <GapRing className="col-span-4 self-start" order={order} isRace={isRace} selected={focus} onSelect={pick} />
      </div>
    </div>
  );
}
