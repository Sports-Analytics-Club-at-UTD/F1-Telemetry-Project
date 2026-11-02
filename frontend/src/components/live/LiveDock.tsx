"use client";

import { Crosshair, Maximize2, Minimize2 } from "lucide-react";
import { DELAYS_S, FLAG_COLOR, timeAgo } from "@/components/live/shared/format";
import type { RaceControlMessage } from "@/lib/api";

/* ==================== Live Dock ==================== */
export function LiveDock({ latest, now, live, delayS, onDelay, view, onView, follow, canFollow, onFollow, fullscreen, onFullscreen, className = "", style }: { latest: RaceControlMessage | null; now: number; live: boolean; delayS: number; onDelay: (s: number) => void; view: "tilt" | "top"; onView: (v: "tilt" | "top") => void; follow: boolean; canFollow: boolean; onFollow: () => void; fullscreen: boolean; onFullscreen: () => void; className?: string; style?: React.CSSProperties }) {
  const iconBtn =
    "flex h-9 w-9 items-center justify-center rounded-full border border-line text-paper cursor-pointer transition-colors duration-300 hover:border-line-2 hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-40";
  const seg = (active: boolean) =>
    `px-2 py-1.5 font-plex-mono text-[10px] font-semibold uppercase tracking-[0.1em] cursor-pointer transition-colors duration-300 ${
      active ? "bg-paper text-carbon" : "text-mute hover:text-paper"
    }`;

  return (
    <div
      className={`flex items-center gap-4 rounded-[10px] border border-line bg-carbon/85 px-4 py-3 backdrop-blur-md ${className}`}
      style={style}
    >
      {/* ==================== Race Control Ticker ==================== */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span
          className="h-6 w-[3px] shrink-0"
          style={{ background: FLAG_COLOR[(latest?.flag ?? "").toUpperCase()] ?? "var(--color-line-2)" }}
        />
        <span className="shrink-0 font-plex-mono text-[9px] uppercase tracking-[0.16em] text-mute">Race control</span>
        <span
          key={latest?.date}
          className="min-w-0 truncate font-chakra-petch text-[14px] text-paper animate-fade-in motion-reduce:animate-none"
        >
          {latest?.message ?? "No messages yet"}
        </span>
        {latest && (
          <span className="shrink-0 font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">
            {timeAgo(latest.date, now)}
          </span>
        )}
      </div>

      {/* ==================== Delay / View / Follow / Fullscreen ==================== */}
      {live && (
        <div className="flex items-center gap-2">
          <span className="font-plex-mono text-[9px] uppercase tracking-[0.16em] text-mute">Delay</span>
          <div className="flex border border-line">
            {DELAYS_S.map((s) => (
              <button key={s} type="button" onClick={() => onDelay(s)} className={seg(delayS === s)}>
                {s}s
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="flex border border-line">
        {(["tilt", "top"] as const).map((v) => (
          <button key={v} type="button" onClick={() => onView(v)} className={seg(view === v)}>
            {v === "tilt" ? "3D" : "2D"}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={onFollow}
        disabled={!canFollow}
        className={`${iconBtn} ${follow ? "border-red text-red" : ""}`}
        title="Follow the selected driver"
      >
        <Crosshair size={15} strokeWidth={1.75} />
      </button>
      <button type="button" onClick={onFullscreen} className={iconBtn} title="Fullscreen (F)">
        {fullscreen ? <Minimize2 size={15} strokeWidth={1.75} /> : <Maximize2 size={15} strokeWidth={1.75} />}
      </button>
    </div>
  );
}
