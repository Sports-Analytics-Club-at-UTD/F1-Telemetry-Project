"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { LivePanel, PanelEmpty } from "@/components/live/shared/LivePanel";
import { clockTime, timeAgo } from "@/components/live/shared/format";
import { fetchLiveRadio, type RadioClip } from "@/lib/api";

const POLL_MS = 15_000;

/* ==================== Team Radio ==================== */
// OpenF1 clips are mp3s with no transcript, with a driver set only their clips show
export function TeamRadio({ sessionKey, clock, final, now, driver, title, className = "" }: { sessionKey: number; clock: () => number; final: boolean; now: number; driver?: string; title?: React.ReactNode; className?: string }) {
  const [clips, setClips] = useState<RadioClip[]>([]);
  const [playing, setPlaying] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = () =>
      fetchLiveRadio(sessionKey, new Date(clock()).toISOString(), driver)
        .then((rows) => !cancelled && setClips(rows))
        .catch(() => {})
        .finally(() => {
          if (!cancelled && !final) timer = setTimeout(load, POLL_MS);
        });
    void load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [sessionKey, clock, final, driver]);

  useEffect(() => () => audio.current?.pause(), []);

  const toggle = (url: string) => {
    if (playing === url) {
      audio.current?.pause();
      setPlaying(null);
      return;
    }
    audio.current?.pause();
    const a = new Audio(url);
    a.ontimeupdate = () => setProgress(a.duration ? a.currentTime / a.duration : 0);
    a.onended = () => setPlaying(null);
    audio.current = a;
    setProgress(0);
    setPlaying(url);
    void a.play().catch(() => setPlaying(null));
  };

  return (
    <LivePanel
      title={title ?? "Team radio"}
      className={className}
      bodyClassName="overflow-y-auto"
      aside={
        <span className="font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">{clips.length} clips</span>
      }
    >
      {clips.length === 0 ? (
        <PanelEmpty>No radio yet</PanelEmpty>
      ) : (
        <ol className="flex flex-col">
          {clips.map((c) => {
            const on = playing === c.url;
            return (
              <li key={c.url} className="flex items-center gap-4 border-b border-line px-5 py-3 last:border-b-0">
                <button
                  type="button"
                  onClick={() => toggle(c.url)}
                  aria-label={on ? `Pause ${c.driver} radio` : `Play ${c.driver} radio`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center border cursor-pointer transition-colors duration-300"
                  style={{
                    borderColor: on ? c.color : "var(--color-line)",
                    background: on ? `color-mix(in srgb,${c.color} 22%,transparent)` : "transparent",
                    color: on ? "var(--color-paper)" : "var(--color-mute)",
                  }}
                >
                  {on ? <Pause size={14} /> : <Play size={14} />}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="h-3.5 w-[3px] shrink-0" style={{ background: c.color }} />
                      <span className="font-chakra-petch text-[15px] font-bold uppercase italic text-paper">
                        {c.driver}
                      </span>
                      <span className="truncate font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">
                        {c.team}
                      </span>
                    </span>
                    <span
                      className="shrink-0 font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute"
                      title={clockTime(c.date)}
                    >
                      {timeAgo(c.date, now)}
                    </span>
                  </div>
                  <div className="mt-2 h-[2px] bg-line">
                    <span
                      className="block h-full"
                      style={{
                        width: on ? `${progress * 100}%` : "0%",
                        background: c.color,
                        transition: "width 0.25s linear",
                      }}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </LivePanel>
  );
}
