"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MONO_LABEL, PANEL_COPY } from "@/components/layout";
import RaceTrack from "@/components/simulation/replay/RaceTrack";
import TyreIcon from "@/components/simulation/replay/TyreIcon";
import { DriverTelemetry, formatLap } from "@/components/live/DriverTelemetry";
import { ALL_CIRCUITS } from "@/data/circuits/catalog";
import { DRIVERS } from "@/data/drivers/drivers";
import { VENUE_TRACK } from "@/data/live/venues";
import { fetchLiveFrame, fetchLiveSession, fetchLiveTrack, type LiveTrack, type Weekend, type WeekendSession } from "@/lib/api";
import type { TelemetryFrame, TrackBoundaries } from "@/lib/telemetry";
import type { SessionStatus } from "@/lib/weekendStatus";
import { LiveBuffer, type LiveCar } from "@/lib/liveFeed";

const LIVE_DELAY_MS = 4000;
const POLL_MS = 2000;
const DRAW_MS = 50;

const FLAG_COLOR: Record<string, string> = {
  GREEN: "#22c55e",
  CLEAR: "#22c55e",
  YELLOW: "#eab308",
  "DOUBLE YELLOW": "#eab308",
  SC: "#eab308",
  VSC: "#eab308",
  RED: "var(--color-red)",
  CHEQUERED: "var(--color-paper)",
};

type Feed =
  | { kind: "connecting" }
  | { kind: "ready"; mode: "live" | "replay" | "final"; stale?: boolean }
  | { kind: "error"; message: string };

function toBoundaries(t: LiveTrack): TrackBoundaries {
  return {
    inner: t.inner,
    outer: t.outer,
    center: t.center,
    corridorWidthM: t.corridor_width_m,
    sectorSplits: [],
    drsZones: [],
    finishLine: t.finish_line,
  };
}

function explain(message: string): string {
  if (/authenticat|api key|401/i.test(message)) {
    return "OpenF1 only serves data to account holders while a session is running. Add OPENF1_USERNAME and OPENF1_PASSWORD to the repo .env and restart the backend.";
  }
  return message;
}

/* ==================== Live Timing ==================== */
export function LiveTiming({ weekend,session,status }: { weekend: Weekend; session: WeekendSession; status: SessionStatus}) {
  const replayFrom = useSearchParams().get("replay");
  const [feed, setFeed] = useState<Feed>({ kind: "connecting" });
  const [track, setTrack] = useState<TrackBoundaries | null>(null);
  const [frame, setFrame] = useState<TelemetryFrame | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const isRace = session.key === "R" || session.key === "S";

  useEffect(() => {
    let cancelled = false;
    const timers: ReturnType<typeof setInterval>[] = [];
    let pollTimer: ReturnType<typeof setTimeout> | undefined;

    (async () => {
      try {
        const info = await fetchLiveSession(weekend.year, weekend.location, session.name);
        const opened = Date.now();
        const replayStart = replayFrom ? Date.parse(replayFrom) : null;
        // ?replay=<UTC time> follows a past session as if it were live; handy outside race weekends
        const mode = replayStart != null ? "replay" : status === "live" ? "live" : "final";
        const clock =
          mode === "replay"
            ? () => replayStart! + (Date.now() - opened)
            : mode === "live"
              ? () => Date.now() - LIVE_DELAY_MS
              : () => Date.parse(info.date_end);

        const loadTrack = async () => {
          const t = await fetchLiveTrack(info.session_key);
          if (!cancelled) setTrack(toBoundaries(t));
          return t.complete;
        };
        if (!(await loadTrack())) {
          // Lap 1 only gives a partial outline; redraw once a full lap exists
          const retry = setInterval(
            () =>
              void loadTrack()
                .then((done) => done && clearInterval(retry))
                .catch(() => {}),
            30_000,
          );
          timers.push(retry);
        }

        const buffer = new LiveBuffer(clock);
        let received = false;
        let delay = POLL_MS;
        const poll = async () => {
          try {
            buffer.push(await fetchLiveFrame(info.session_key, new Date(clock()).toISOString()));
            if (cancelled) return;
            received = true;
            delay = POLL_MS;
            if (mode === "final") setFrame(buffer.frame());
            setFeed({ kind: "ready", mode });
          } catch (e) {
            if (cancelled) return;
            const message = e instanceof Error ? e.message : String(e);
            // Rate limits pass on their own; anything else before the first frame is a real failure
            if (!received && !/rate limit|budget/i.test(message)) {
              setFeed({ kind: "error", message: explain(message) });
              return;
            }
            // Once cars are on screen a failed poll (rate limit, blip) keeps them there and backs off
            delay = Math.min(delay * 2, 16_000);
            if (received) setFeed({ kind: "ready", mode, stale: true });
          }
          if (mode !== "final" || !received) pollTimer = setTimeout(poll, delay);
        };
        await poll();
        if (mode !== "final" && !cancelled) timers.push(setInterval(() => setFrame(buffer.frame()), DRAW_MS));
      } catch (e) {
        if (!cancelled) setFeed({ kind: "error", message: explain(e instanceof Error ? e.message : String(e)) });
      }
    })();

    return () => {
      cancelled = true;
      timers.forEach(clearInterval);
      clearTimeout(pollTimer);
    };
  }, [weekend.year, weekend.location, session.name, status, replayFrom]);

  const cars = (frame?.drivers ?? {}) as Record<string, LiveCar>;
  const order = Object.entries(cars).sort(([, a], [, b]) => (a.position ?? 99) - (b.position ?? 99));
  const selected = focus ?? order[0]?.[0] ?? null;
  const selectedDriver = selected ? cars[selected] : undefined;
  const circuit = ALL_CIRCUITS.find((c) => c.id === VENUE_TRACK[weekend.location]);
  const sessionInfo = {
    event_name: weekend.event_name,
    location: weekend.location,
    country: weekend.country,
    round: weekend.round_number,
    total_laps: isRace ? circuit?.laps : undefined,
  };
  const nameOf = (code: string) => DRIVERS.find((d) => d.short === code)?.name ?? code;

  if (feed.kind === "error") {
    return (
      <div className="rounded-[10px] border border-line bg-carbon-2 p-6">
        <h3 className={`${MONO_LABEL} mb-2`}>Live timing unavailable</h3>
        <p className={PANEL_COPY}>{feed.message}</p>
      </div>
    );
  }

  const flag = String(frame?.track_status?.status ?? "GREEN").toUpperCase();
  const wx = frame?.weather;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-12 gap-3 items-start">
        {/* ==================== Track ==================== */}
        <div className="col-span-8 rounded-[10px] overflow-hidden border border-line bg-carbon-2">
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
            <span className="flex items-center gap-4 font-plex-mono text-[11px] font-semibold uppercase tracking-[0.18em]">
              {feed.kind === "ready" && feed.mode !== "final" ? (
                <span className="flex items-center gap-2 text-red">
                  <span className="relative flex w-2 h-2">
                    <span className="absolute inset-0 rounded-full bg-red animate-ping motion-reduce:animate-none opacity-75" />
                    <span className="relative w-2 h-2 rounded-full bg-red" />
                  </span>
                  {feed.mode === "live" ? "Live" : "Replay"}
                </span>
              ) : (
                <span className="text-mute">{feed.kind === "connecting" ? "Connecting" : "Final order"}</span>
              )}
              {feed.kind === "ready" && feed.stale && <span className="text-mute">Reconnecting…</span>}
              <span className="text-paper">
                Lap {frame?.lap ?? "—"}
                {sessionInfo.total_laps ? ` / ${sessionInfo.total_laps}` : ""}
              </span>
              <span className="flex items-center gap-2 text-paper">
                <span className="w-2.5 h-2.5" style={{ background: FLAG_COLOR[flag] ?? "#22c55e" }} />
                {flag === "CLEAR" ? "GREEN" : flag}
              </span>
            </span>
            {wx?.air_temp != null && (
              <span className="font-plex-mono text-[11px] uppercase tracking-[0.12em] text-mute">
                Air {wx.air_temp}° · Track {wx.track_temp}° · {wx.rainfall ? "Wet" : "Dry"}
              </span>
            )}
          </div>
          <div className="p-3">
            {track && frame ? (
              <RaceTrack frameData={frame} sessionInfo={sessionInfo} trackBoundaries={track} focusCode={selected} />
            ) : (
              <div className="flex h-[420px] items-center justify-center font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
                Connecting to OpenF1…
              </div>
            )}
          </div>
        </div>

        {/* ==================== Standings ==================== */}
        <div className="col-span-4 rounded-[10px] overflow-hidden border border-line bg-carbon-2 flex flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <h3 className={MONO_LABEL}>Standings</h3>
            <span className="font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">
              {isRace ? "Interval" : "Best lap"}
            </span>
          </div>
          {/* Capped to the track panel height; the rest of the field scrolls */}
          <div className="flex flex-col gap-px bg-line overflow-y-auto max-h-[520px]">
            {order.map(([code, d], i) => (
              <button
                key={code}
                type="button"
                onClick={() => setFocus((prev) => (prev === code ? null : code))}
                className={`grid grid-cols-[30px_3px_1fr_auto_22px] items-center gap-3 px-4 py-[7px] text-left cursor-pointer transition-colors duration-300 ${
                  selected === code ? "bg-carbon" : "bg-carbon-2 hover:bg-carbon"
                }`}
              >
                <span className="font-chakra-petch font-bold italic text-[15px] text-paper tabular-nums">
                  {d.position ?? "—"}
                </span>
                <span className="h-5 w-[3px]" style={{ background: d.color }} />
                <span className="min-w-0 truncate font-chakra-petch font-bold italic uppercase text-[15px] text-paper">
                  {code}
                </span>
                <span className="font-plex-mono text-[12px] tabular-nums text-mute">
                  {isRace
                    ? i === 0
                      ? "Leader"
                      : typeof d.interval_s === "number"
                        ? `+${d.interval_s.toFixed(3)}`
                        : "—"
                    : formatLap(d.best_lap_s)}
                </span>
                <TyreIcon compound={d.compound ?? undefined} tyre={null} size="sm" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {selected && selectedDriver && <DriverTelemetry key={selected} driver={selectedDriver} name={nameOf(selected)} />}
    </div>
  );
}
