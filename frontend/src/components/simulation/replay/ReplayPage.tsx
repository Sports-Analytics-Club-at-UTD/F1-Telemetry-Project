import { useEffect, useMemo, useRef, useState } from "react";
import RaceTrack from "./RaceTrack";
import { DriverPanel } from "./DriverPanel";
import { LiveLapPanel } from "./LiveLapPanel";
import { ReplayDock, SKIP_FRAMES } from "./ReplayDock";
import { ReplayHud } from "./ReplayHud";
import { TimingTower } from "./TimingTower";
import { pickDisplayFastestLap, standingRows } from "./standings";
import type { SessionInfo, TelemetryFrame, TrackBoundaries } from "@/lib/telemetry";

interface Props {
  currentFrame: TelemetryFrame | null;
  sessionInfo: SessionInfo | null;
  trackBoundaries?: TrackBoundaries;
  initialGridMode?: boolean;
  isPlaying: boolean;
  playbackSpeed: number;
  frameIndex: number;
  totalFrames: number;
  onPlay: () => void;
  onPause: () => void;
  onRestart: () => void;
  onSpeedChange: (speed: number) => void;
  onSeek: (frame: number) => void;
  playbackDisabled?: boolean;
}

const TOWER_W = 356;
const PANEL_W = 320;
const GUTTER = 16;
const HUD_H = 64;
const DOCK_H = 68;

/* ==================== Replay Page ==================== */
export default function ReplayPage(props: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [follow, setFollow] = useState(false);
  const [view, setView] = useState<"tilt" | "top">("tilt");
  const [fullscreen, setFullscreen] = useState(false);

  const gridMode = props.initialGridMode ?? false;
  const rows = useMemo(() => standingRows(props.currentFrame, gridMode), [props.currentFrame, gridMode]);
  const fastestLap =
    !gridMode && (rows[0]?.[1].lap ?? 1) >= 2
      ? pickDisplayFastestLap(props.currentFrame?.fastest_lap ?? null, props.sessionInfo?.fastest_lap ?? null)
      : null;
  const selectedRow = selected ? rows.some(([c]) => c === selected) : false;

  const pick = (code: string) => {
    setSelected((cur) => (cur === code ? null : code));
    if (selected === code) setFollow(false);
  };
  const close = () => {
    setSelected(null);
    setFollow(false);
  };
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stageRef.current?.requestFullscreen();
  };

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const keys = useRef(props);
  useEffect(() => {
    keys.current = props;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      const p = keys.current;
      if (p.playbackDisabled) return;
      if (e.key === " ") {
        e.preventDefault();
        if (p.isPlaying) p.onPause();
        else p.onPlay();
      } else if (e.key === "ArrowRight") p.onSeek(Math.min(p.totalFrames - 1, p.frameIndex + SKIP_FRAMES));
      else if (e.key === "ArrowLeft") p.onSeek(Math.max(0, p.frameIndex - SKIP_FRAMES));
      else if (e.key === "f" || e.key === "F") toggleFullscreen();
      else if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Overlays sit flush with the stage, lining up with the session strip above; fullscreen gets a margin
  const edge = fullscreen ? GUTTER : 0;

  return (
    <div className="flex flex-col gap-6">
      <div
        ref={stageRef}
        className="relative overflow-hidden bg-deep"
        style={{ height: fullscreen ? "100vh" : "clamp(640px, 82vh, 940px)" }}
      >
        <div className="absolute inset-0">
          <RaceTrack
            fill
            frameData={props.currentFrame}
            sessionInfo={props.sessionInfo}
            trackBoundaries={props.trackBoundaries}
            selectedCode={selectedRow ? selected : null}
            onSelectDriver={pick}
            view={view}
            follow={follow && selectedRow}
            inset={{
              left: edge + TOWER_W + GUTTER,
              right: edge + (selectedRow ? PANEL_W + GUTTER : 0),
              top: edge + HUD_H + GUTTER,
              bottom: edge + DOCK_H + GUTTER,
            }}
          />
        </div>

        <div className="pointer-events-none absolute" style={{ inset: edge }}>
          <ReplayHud frame={props.currentFrame} fastestLap={fastestLap} className="absolute inset-x-0 top-0" />

          <TimingTower
            frame={props.currentFrame}
            sessionInfo={props.sessionInfo}
            gridMode={gridMode}
            selected={selected}
            onSelect={pick}
            className="pointer-events-auto absolute left-0 top-0"
            style={{ bottom: DOCK_H + GUTTER, width: TOWER_W }}
          />

          {selected && selectedRow && (
            <DriverPanel
              key={selected}
              code={selected}
              rows={rows}
              predictive={Boolean(props.currentFrame?.predictive_gap_model)}
              follow={follow}
              onFollow={() => setFollow((f) => !f)}
              onClose={close}
              className="pointer-events-auto absolute right-0"
              style={{ top: HUD_H + GUTTER, width: PANEL_W }}
            />
          )}

          <ReplayDock
            isPlaying={props.isPlaying}
            playbackSpeed={props.playbackSpeed}
            frameIndex={props.frameIndex}
            totalFrames={props.totalFrames}
            disabled={props.playbackDisabled}
            view={view}
            fullscreen={fullscreen}
            onPlay={props.onPlay}
            onPause={props.onPause}
            onRestart={props.onRestart}
            onSeek={props.onSeek}
            onSpeedChange={props.onSpeedChange}
            onView={setView}
            onFullscreen={toggleFullscreen}
            className="pointer-events-auto absolute inset-x-0 bottom-0"
          />
        </div>
      </div>

      {/* Where the time went for the picked driver, following the replay */}
      {selected && selectedRow && (
        <LiveLapPanel
          code={selected}
          frame={props.currentFrame}
          trackBoundaries={props.trackBoundaries}
          sessionKey={`${props.sessionInfo?.event_name ?? ""}-${props.sessionInfo?.round ?? ""}-${props.totalFrames}`}
        />
      )}
    </div>
  );
}
