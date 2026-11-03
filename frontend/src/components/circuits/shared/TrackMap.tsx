"use client";

import { TRACKS, TRACK_VIEWBOX } from "@/data/circuits/tracks";

/* ==================== Start Line ==================== */
function startLine(d: string, start: [number, number], width: number) {
  const next = d.match(/C[\d.\s-]+?([\d.]+) ([\d.]+)(?= C| Z)/);
  const [nx, ny] = next ? [Number(next[1]), Number(next[2])] : [start[0] + 1, start[1]];
  const a = Math.round(Math.atan2(ny - start[1], nx - start[0]) * (180 / Math.PI) * 100) / 100;
  return { angle: a, half: width * 1.6 };
}

/* ==================== Track Map ==================== */
export function TrackMap({ id, className, style, line = 5, trace, delay = 0 }: { id: string; className?: string; style?: React.CSSProperties; line?: number; trace?: boolean; delay?: number }) {
  const track = TRACKS[id];
  if (!track) return null;
  const { angle, half } = startLine(track.d, track.start, line * 3.4);

  return (
    <svg
      viewBox={`0 0 ${TRACK_VIEWBOX.width} ${TRACK_VIEWBOX.height}`}
      className={className}
      style={style}
      role="img"
      aria-label={`${id} track layout`}
    >
      <path d={track.d} fill="none" stroke="#000" strokeOpacity="0.5" strokeWidth={line * 5} strokeLinejoin="round" />
      <path d={track.d} fill="none" stroke="#1f2026" strokeWidth={line * 3.4} strokeLinejoin="round" />
      <path
        d={track.d}
        fill="none"
        stroke="var(--color-paper)"
        strokeWidth={line}
        strokeLinejoin="round"
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray="1"
        className="animate-track-draw motion-reduce:animate-none"
        style={{ animationDelay: `${delay}ms` }}
      />

      {/* ==================== Lap Trace ==================== */}
      <path
        d={track.d}
        fill="none"
        stroke="var(--color-red)"
        strokeWidth={line * 1.15}
        strokeLinejoin="round"
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray="1"
        className="[stroke-dashoffset:1] group-hover:[stroke-dashoffset:0] motion-reduce:transition-none"
        style={{
          strokeDashoffset: trace ? 0 : undefined,
          transition: "stroke-dashoffset 1.4s cubic-bezier(0.65,0,0.35,1)",
        }}
      />

      {/* ==================== Start / Finish ==================== */}
      <g transform={`translate(${track.start[0]} ${track.start[1]}) rotate(${angle + 90})`}>
        {[-3, -2, -1, 0, 1, 2].map((i) => (
          <rect
            key={i}
            x={(i * half) / 3}
            y={i % 2 ? -line * 0.9 : 0}
            width={half / 3}
            height={line * 0.9}
            fill={i % 2 ? "var(--color-paper)" : "#0d0d10"}
          />
        ))}
        {[-3, -2, -1, 0, 1, 2].map((i) => (
          <rect
            key={`b${i}`}
            x={(i * half) / 3}
            y={i % 2 ? 0 : -line * 0.9}
            width={half / 3}
            height={line * 0.9}
            fill={i % 2 ? "#0d0d10" : "var(--color-paper)"}
          />
        ))}
      </g>
    </svg>
  );
}
