"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import RaceTrack from "@/components/simulation/replay/RaceTrack";
import { LiveLapPanel } from "@/components/simulation/replay/LiveLapPanel";
import { ReplayHud } from "@/components/simulation/replay/ReplayHud";
import { standingRows } from "@/components/simulation/replay/standings";
import { LiveDock } from "@/components/live/LiveDock";
import { LiveTower } from "@/components/live/LiveTower";
import { SideDrawer } from "@/components/shared/SideDrawer";
import type { LapAnalysis, RaceControlMessage } from "@/lib/api";
import type { LiveCar, LiveStream } from "@/lib/liveStream";
import type { SessionInfo, TelemetryFrame, TrackBoundaries } from "@/lib/telemetry";

const TOWER_W = 356;
const GUTTER = 16;
const HUD_H = 64;
const DOCK_H = 68;
const PANEL_W = 720;
const PANEL_INSET = PANEL_W - 52;

/* ==================== Live Stage ==================== */
export function LiveStage({ stream, track, sessionInfo, isRace, mode, startMs, endMs, selected, onPick, delayS, onDelay, latest, sessionKey, onClose, radio }: { stream: LiveStream; track: TrackBoundaries | null; sessionInfo: SessionInfo; isRace: boolean; mode: "live" | "replay" | "final" | "connecting"; startMs: number; endMs: number; selected: string | null; onPick: (code: string) => void; delayS: number; onDelay: (s: number) => void; latest: RaceControlMessage | null; sessionKey: string; onClose: () => void; radio?: (code: string) => React.ReactNode }) {
  const [frame, setFrame] = useState<TelemetryFrame | null>(null);
  const [camera, setCamera] = useState<"tilt" | "top">("tilt");
  const [follow, setFollow] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => stream.onFrame(setFrame), [stream]);
  const watch = useMemo(() => (code: string, fn: (data: LapAnalysis) => void) => stream.watchLaps(code, fn), [stream]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stageRef.current?.requestFullscreen();
  };
  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === stageRef.current);
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (e.key === "f" || e.key === "F") toggleFullscreen();
    };
    document.addEventListener("fullscreenchange", onChange);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  // Picking a driver points the camera at them, as on the Simulation page
  const [picked, setPicked] = useState(selected);
  if (picked !== selected) {
    setPicked(selected);
    setFollow(selected != null);
  }

  const cars = (frame?.drivers ?? {}) as Record<string, LiveCar>;
  // Races run in track order, practice and qualifying rank by best lap
  const order = Object.entries(cars).sort(([, a], [, b]) =>
    isRace || a.best_lap_s == null || b.best_lap_s == null
      ? (a.position ?? 99) - (b.position ?? 99) || (a.best_lap_s == null ? 1 : 0) - (b.best_lap_s == null ? 1 : 0)
      : a.best_lap_s - b.best_lap_s,
  );
  const rows = useMemo(() => standingRows(frame, false), [frame]);
  const followedMs = frame?.t != null ? startMs + frame.t * 1000 : null;
  const edge = fullscreen ? GUTTER : 0;
  const active = selected && cars[selected] ? selected : null;
  const panelOpen = Boolean(active);
  const shift = panelOpen && !fullscreen ? PANEL_INSET : 0;

  return (
    <div className="flex flex-col gap-6">
      <div
        ref={stageRef}
        className="relative z-[85] overflow-hidden bg-deep"
        style={{ height: fullscreen ? "100vh" : "clamp(640px, 82vh, 940px)" }}
      >
        <div className="absolute inset-0">
          {track ? (
            <RaceTrack
              fill
              buffered
              frameData={frame}
              sessionInfo={sessionInfo}
              trackBoundaries={track}
              selectedCode={active}
              onSelectDriver={onPick}
              view={camera}
              follow={follow && active != null}
              inset={{
                left: edge + TOWER_W + GUTTER,
                right: edge + shift,
                top: edge + HUD_H + GUTTER,
                bottom: edge + DOCK_H + GUTTER,
              }}
            />
          ) : (
            <p className="flex h-full items-center justify-center font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
              {mode === "connecting" ? "Connecting to OpenF1" : "The map appears once a car completes a lap"}
            </p>
          )}
        </div>

        <div className="pointer-events-none absolute" style={{ inset: edge }}>
          <ReplayHud frame={frame} fastestLap={frame?.fastest_lap ?? null} className="absolute right-0 top-0" />

          <LiveTower
            feed={mode}
            remainingMs={followedMs != null ? endMs - followedMs : null}
            order={order}
            isRace={isRace}
            lap={frame?.lap as number | undefined}
            totalLaps={sessionInfo.total_laps}
            selected={active}
            onSelect={onPick}
            className="pointer-events-auto absolute left-0 top-0"
            style={{ bottom: DOCK_H + GUTTER, width: TOWER_W }}
          />

          <LiveDock
            latest={latest}
            now={followedMs ?? 0}
            live={mode === "live"}
            delayS={delayS}
            onDelay={onDelay}
            view={camera}
            onView={setCamera}
            follow={follow && active != null}
            canFollow={active != null}
            onFollow={() => setFollow((f) => !f)}
            fullscreen={fullscreen}
            onFullscreen={toggleFullscreen}
            className="pointer-events-auto absolute inset-x-0 bottom-0"
          />
        </div>
      </div>

      {/* ==================== Driver Panel ==================== */}
      {/* The Simulation's lap panel in the right drawer, fed by the live socket */}
      <SideDrawer
        open={panelOpen}
        color={cars[active ?? ""]?.color || "#9b9ba4"}
        onClose={onClose}
        width={PANEL_W}
        dim={false}
      >
        {active && (
          <LiveLapPanel
            code={active}
            frame={frame}
            rows={rows}
            predictive={false}
            trackBoundaries={track ?? undefined}
            sessionKey={sessionKey}
            watch={watch}
            extra={radio?.(active)}
          />
        )}
      </SideDrawer>
    </div>
  );
}
