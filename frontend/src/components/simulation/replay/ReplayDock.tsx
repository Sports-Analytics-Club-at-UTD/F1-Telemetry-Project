import { useRef, useState } from "react";
import { FastForward, Maximize2, Minimize2, Pause, Play, Rewind, RotateCcw } from "lucide-react";
import { formatRaceClock } from "./standings";

const FPS = 25;
const SPEEDS = [0.5, 1, 2, 4, 8];
export const SKIP_FRAMES = 10 * FPS;

/* ==================== Replay Dock ==================== */
export function ReplayDock({ isPlaying, playbackSpeed, frameIndex, totalFrames, disabled, view, fullscreen, onPlay, onPause, onRestart, onSeek, onSpeedChange, onView, onFullscreen, className = "" } : { isPlaying: boolean; playbackSpeed: number; frameIndex: number; totalFrames: number; disabled?: boolean; view: "tilt" | "top"; fullscreen: boolean; onPlay: () => void; onPause: () => void; onRestart: () => void; onSeek: (frame: number) => void; onSpeedChange: (speed: number) => void; onView: (view: "tilt" | "top") => void; onFullscreen: () => void; className?: string }) {
  const barRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const total = Math.max(1, totalFrames);
  const frac = drag ?? frameIndex / total;
  const fracAt = (clientX: number) => {
    const r = barRef.current?.getBoundingClientRect();
    return r ? Math.max(0, Math.min(1, (clientX - r.left) / r.width)) : 0;
  };

  const iconBtn =
    "flex h-9 w-9 items-center justify-center rounded-full border border-line text-paper cursor-pointer transition-colors duration-300 hover:border-line-2 hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-40";
  const seg = (active: boolean) =>
    `px-2 py-1.5 font-plex-mono text-[10px] font-semibold uppercase tracking-[0.1em] cursor-pointer transition-colors duration-300 disabled:cursor-not-allowed ${
      active ? "bg-paper text-carbon" : "text-mute hover:text-paper"
    }`;

  return (
    <div
      className={`flex items-center gap-4 rounded-[10px] border border-line bg-carbon/85 px-4 py-3 backdrop-blur-md ${className}`}
    >
      <div className="flex items-center gap-2">
        <button type="button" onClick={onRestart} disabled={disabled} className={iconBtn} title="Restart" aria-label="Restart">
          <RotateCcw size={15} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={() => onSeek(Math.max(0, frameIndex - SKIP_FRAMES))}
          disabled={disabled}
          className={iconBtn}
          title="Back 10 s (←)"
          aria-label="Back 10 seconds"
        >
          <Rewind size={15} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={isPlaying ? onPause : onPlay}
          disabled={disabled}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-red text-paper cursor-pointer transition-transform duration-300 hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40"
          title={isPlaying ? "Pause (space)" : "Play (space)"}
          aria-label={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? (
            <Pause size={18} fill="currentColor" />
          ) : (
            <Play size={18} fill="currentColor" className="ml-0.5" />
          )}
        </button>
        <button
          type="button"
          onClick={() => onSeek(Math.min(total - 1, frameIndex + SKIP_FRAMES))}
          disabled={disabled}
          className={iconBtn}
          title="Forward 10 s (→)"
          aria-label="Forward 10 seconds"
        >
          <FastForward size={15} strokeWidth={1.75} />
        </button>
      </div>

      {/* ==================== Scrubber ==================== */}
      <span className="w-[52px] text-right font-plex-mono text-[11px] tabular-nums text-paper">
        {formatRaceClock((frac * total) / FPS)}
      </span>
      <div
        ref={barRef}
        role="slider"
        aria-label="Race position"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.round(frac * total)}
        aria-valuetext={formatRaceClock((frac * total) / FPS)}
        tabIndex={0}
        className={`group relative h-6 flex-1 ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
        onPointerDown={(e) => {
          if (disabled) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDrag(fracAt(e.clientX));
        }}
        onPointerMove={(e) => {
          if (drag != null) setDrag(fracAt(e.clientX));
        }}
        onPointerUp={(e) => {
          if (drag == null) return;
          onSeek(Math.floor(fracAt(e.clientX) * (total - 1)));
          setDrag(null);
        }}
      >
        <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-line transition-[height] duration-200 group-hover:h-[5px]">
          <div className="h-full bg-red" style={{ width: `${frac * 100}%` }} />
        </div>
        <div
          className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-carbon bg-paper"
          style={{ left: `${frac * 100}%` }}
        />
      </div>
      <span className="w-[52px] font-plex-mono text-[11px] tabular-nums text-mute">{formatRaceClock(total / FPS)}</span>

      {/* ==================== Speed / View / Fullscreen ==================== */}
      <div className="flex border border-line">
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            disabled={disabled}
            onClick={() => onSpeedChange(s)}
            className={seg(playbackSpeed === s)}
            aria-pressed={playbackSpeed === s}
            aria-label={`${s}x speed`}
          >
            {s}×
          </button>
        ))}
      </div>
      <div className="flex border border-line">
        {(["tilt", "top"] as const).map((v) => (
          <button key={v} type="button" onClick={() => onView(v)} className={seg(view === v)} aria-pressed={view === v} aria-label={v === "tilt" ? "3D view" : "2D view"}>
            {v === "tilt" ? "3D" : "2D"}
          </button>
        ))}
      </div>
      <button type="button" onClick={onFullscreen} className={iconBtn} title="Fullscreen (F)" aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}>
        {fullscreen ? <Minimize2 size={15} strokeWidth={1.75} /> : <Maximize2 size={15} strokeWidth={1.75} />}
      </button>
    </div>
  );
}
