import { Play, Pause, RotateCcw, Rewind, FastForward } from "lucide-react";
import { SIM_PANEL } from "@/components/simulation/shared/styles";

interface ControlsProps {
  isPlaying: boolean;
  playbackSpeed: number;
  currentFrame: number;
  totalFrames: number;
  onPlay: () => void;
  onPause: () => void;
  onRestart: () => void;
  onSpeedChange: (speed: number) => void;
  onSeek: (frame: number) => void;
  playbackDisabled?: boolean;
}

/* ==================== Controls ==================== */
export default function Controls({
  isPlaying,
  playbackSpeed,
  currentFrame,
  totalFrames,
  onPlay,
  onPause,
  onRestart,
  onSpeedChange,
  onSeek,
  playbackDisabled = false,
}: ControlsProps) {
  const speeds = [0.25, 0.5, 1, 2, 4, 8];

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = clickX / rect.width;
    const frame = Math.floor(percentage * totalFrames);
    onSeek(frame);
  };

  const progress = totalFrames > 0 ? (currentFrame / totalFrames) * 100 : 0;

  return (
    <div className={`${SIM_PANEL} p-5`}>
      {playbackDisabled && (
        <p className="mb-3 font-plex-mono text-[11px] uppercase tracking-[0.14em] text-mute">
          Playback controls are disabled for this offline predictive preview.
        </p>
      )}
      {/* ==================== Progress Bar ==================== */}
      <div className="mb-4">
        <div
          className={`h-[3px] bg-line transition-colors ${playbackDisabled ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-line-2"}`}
          onClick={playbackDisabled ? undefined : handleProgressClick}
          role={playbackDisabled ? undefined : "slider"}
        >
          <div
            className="h-full transition-all duration-100"
            style={{ width: `${progress}%`, background: "var(--color-red)" }}
          />
        </div>
        <div className="mt-2 flex justify-between font-plex-mono text-[10px] uppercase tracking-[0.14em] tabular-nums text-mute">
          <span>Frame {currentFrame}</span>
          <span>{totalFrames} total</span>
        </div>
      </div>

      {/* ==================== Control Buttons ==================== */}
      <div className="flex flex-wrap items-center justify-center gap-4">
        {/* ==================== Restart ==================== */}
        <button
          type="button"
          onClick={onRestart}
          disabled={playbackDisabled}
          className="rounded-full border border-line bg-carbon p-3 text-paper cursor-pointer transition-colors duration-300 hover:border-line-2 disabled:cursor-not-allowed disabled:opacity-40"
          title="Restart"
        >
          <RotateCcw size={20} />
        </button>

        {/* ==================== Rewind ==================== */}
        <button
          type="button"
          onClick={() => onSeek(Math.max(0, currentFrame - 100))}
          disabled={playbackDisabled}
          className="rounded-full border border-line bg-carbon p-3 text-paper cursor-pointer transition-colors duration-300 hover:border-line-2 disabled:cursor-not-allowed disabled:opacity-40"
          title="Rewind 100 frames"
        >
          <Rewind size={20} />
        </button>

        {/* ==================== Play Pause ==================== */}
        <button
          type="button"
          onClick={isPlaying ? onPause : onPlay}
          disabled={playbackDisabled}
          className="rounded-full p-4 text-paper transition-opacity duration-300 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 bg-red cursor-pointer"
          title={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? <Pause size={24} /> : <Play size={24} className="ml-1" />}
        </button>

        {/* ==================== Fast Forward ==================== */}
        <button
          type="button"
          onClick={() => onSeek(Math.min(Math.max(0, totalFrames - 1), currentFrame + 100))}
          disabled={playbackDisabled}
          className="rounded-full border border-line bg-carbon p-3 text-paper cursor-pointer transition-colors duration-300 hover:border-line-2 disabled:cursor-not-allowed disabled:opacity-40"
          title="Fast forward 100 frames"
        >
          <FastForward size={20} />
        </button>

        {/* ==================== Speed Control ==================== */}
        <div className="ml-0 flex items-center gap-3 sm:ml-4">
          <span className="font-plex-mono text-[10px] uppercase tracking-[0.18em] text-mute">Speed</span>
          <div className="flex flex-wrap border border-line">
            {speeds.map((speed) => (
              <button
                type="button"
                key={speed}
                onClick={() => onSpeedChange(speed)}
                disabled={playbackDisabled}
                className={`px-3 py-1.5 font-plex-mono text-[12px] tabular-nums cursor-pointer transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-40 ${
                  playbackSpeed === speed ? "bg-paper text-carbon" : "bg-transparent text-mute hover:text-paper"
                }`}
              >
                {speed}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
