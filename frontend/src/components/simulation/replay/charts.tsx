"use client";

import { useEffect, useRef, useState } from "react";
import { MONO_LABEL } from "@/components/layout";

export type Series = { values: number[]; color: string; label: string; dashed?: boolean; until?: number };
type Corner = { number: number; letter: string; distance: number };

const PAD_L = 44;
const PAD_R = 12;

/* ==================== Use Width ==================== */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1000);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(200, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/* ==================== Path Of ==================== */
function pathOf(xs: number[], ys: number[], sx: (v: number) => number, sy: (v: number) => number) {
  let d = "";
  for (let i = 0; i < xs.length; i++) d += `${i ? "L" : "M"}${sx(xs[i]).toFixed(1)},${sy(ys[i]).toFixed(1)}`;
  return d;
}

/* ==================== Trace Chart ==================== */
export function TraceChart({ title, unit, live, distance, series, corners, cursor, onCursor, height = 170, domain, step = false, ticks = 4 }: { title: string; unit?: string; live?: React.ReactNode; distance: number[]; series: Series[]; corners: Corner[]; cursor: number | null; onCursor: (i: number | null) => void; height?: number; domain?: [number, number]; step?: boolean; ticks?: number; }) {
  const [ref, W] = useWidth();
  const H = height;
  const top = 18;
  const bottom = H - 8;
  const max = distance[distance.length - 1] || 1;
  const all = series.flatMap((s) => s.values).filter((v) => Number.isFinite(v));
  const [lo, hi] = domain ?? [Math.min(...all), Math.max(...all)];
  const span = hi - lo || 1;
  const sx = (d: number) => PAD_L + (d / max) * (W - PAD_L - PAD_R);
  const sy = (v: number) => bottom - ((v - lo) / span) * (bottom - top);
  const stepped = (s: Series) => {
    const n = Math.min(distance.length, (s.until ?? distance.length - 1) + 1);
    if (n < 2) return "";
    if (!step) return pathOf(distance.slice(0, n), s.values.slice(0, n), sx, sy);
    let d = "";
    for (let i = 0; i < n; i++) {
      const x = sx(distance[i]).toFixed(1);
      d += i ? `H${x}V${sy(s.values[i]).toFixed(1)}` : `M${x},${sy(s.values[i]).toFixed(1)}`;
    }
    return d;
  };

  return (
    <div ref={ref} className="pb-3 pt-3.5">
      <div className="mb-1 flex items-end justify-between gap-4">
        <span className="flex items-end gap-5">
          <span className={MONO_LABEL}>
            {title}
            {unit ? <span className="ml-1.5 text-mute/70">{unit}</span> : null}
          </span>
          {live}
        </span>
        {cursor != null && (
          <span className="flex gap-4 font-plex-mono text-[11px] tabular-nums">
            {series.map((s) => (
              <span key={s.label} style={{ color: s.color }}>
                {s.label} {/* Fixed width so the label doesn't shift as the number changes */}
                <span className="inline-block w-[4ch] text-right">
                  {s.until != null && cursor > s.until ? "—" : formatValue(s.values[cursor])}
                </span>
              </span>
            ))}
          </span>
        )}
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full cursor-crosshair"
        style={{ height: H }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * W;
          const d = ((x - PAD_L) / (W - PAD_L - PAD_R)) * max;
          if (d < 0 || d > max) return onCursor(null);
          onCursor(Math.max(0, Math.min(distance.length - 1, Math.round((d / max) * (distance.length - 1)))));
        }}
        onPointerLeave={() => onCursor(null)}
      >
        {Array.from({ length: ticks + 1 }, (_, i) => lo + (span * i) / ticks).map((v) => (
          <g key={v}>
            <line
              x1={PAD_L}
              x2={W - PAD_R}
              y1={sy(v)}
              y2={sy(v)}
              stroke="#26262e"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
            <text x={PAD_L - 8} y={sy(v) + 3} textAnchor="end" className="fill-mute font-plex-mono" fontSize={10}>
              {Math.round(v)}
            </text>
          </g>
        ))}
        {corners.map((c) => (
          <g key={`${c.number}${c.letter}`}>
            <line
              x1={sx(c.distance)}
              x2={sx(c.distance)}
              y1={top - 4}
              y2={bottom}
              stroke="#33333d"
              strokeDasharray="2 4"
              vectorEffect="non-scaling-stroke"
            />
            <text x={sx(c.distance)} y={10} textAnchor="middle" className="fill-mute font-plex-mono" fontSize={9}>
              T{c.number}
              {c.letter}
            </text>
          </g>
        ))}
        {series.map((s) => (
          <path
            key={s.label}
            d={stepped(s)}
            fill="none"
            stroke={s.color}
            strokeWidth={1.6}
            strokeDasharray={s.dashed ? "5 4" : undefined}
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
          />
        ))}
        {cursor != null && (
          <line
            x1={sx(distance[cursor])}
            x2={sx(distance[cursor])}
            y1={top - 4}
            y2={bottom}
            stroke="#f5f5f3"
            strokeOpacity={0.6}
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
    </div>
  );
}

/* ==================== Delta Chart ==================== */
export function DeltaChart({ distance, delta, colorA, colorB, codeA, codeB, corners, cursor, onCursor }: { distance: number[]; delta: number[]; colorA: string; colorB: string; codeA: string; codeB: string; corners: Corner[]; cursor: number | null; onCursor: (i: number | null) => void; }) {
  const [ref, W] = useWidth();
  const H = 190;
  const top = 18;
  const bottom = H - 8;
  const max = distance[distance.length - 1] || 1;
  const reach = Math.max(0.1, ...delta.map((v) => Math.abs(v))) * 1.1;
  const sx = (d: number) => PAD_L + (d / max) * (W - PAD_L - PAD_R);
  const sy = (v: number) => top + ((reach - v) / (2 * reach)) * (bottom - top);
  const line = pathOf(distance, delta, sx, sy);
  const zero = sy(0);
  const area = `${line}L${sx(max).toFixed(1)},${zero.toFixed(1)}L${sx(0).toFixed(1)},${zero.toFixed(1)}Z`;
  const now = cursor != null ? delta[cursor] : null;

  return (
    <div ref={ref} className="pb-3 pt-3.5">
      <div className="mb-1 flex items-baseline justify-between gap-4">
        <span className={MONO_LABEL}>
          Gap <span className="ml-1.5 text-mute/70">seconds · above = {codeA} ahead</span>
        </span>
        {now != null && (
          <span className="font-plex-mono text-[11px] tabular-nums" style={{ color: now >= 0 ? colorA : colorB }}>
            {now >= 0 ? codeA : codeB} ahead by {Math.abs(now).toFixed(3)} s
          </span>
        )}
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full cursor-crosshair"
        style={{ height: H }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * W;
          const d = ((x - PAD_L) / (W - PAD_L - PAD_R)) * max;
          if (d < 0 || d > max) return onCursor(null);
          onCursor(Math.max(0, Math.min(distance.length - 1, Math.round((d / max) * (distance.length - 1)))));
        }}
        onPointerLeave={() => onCursor(null)}
      >
        <defs>
          <clipPath id="delta-above">
            <rect x={0} y={0} width={W} height={zero} />
          </clipPath>
          <clipPath id="delta-below">
            <rect x={0} y={zero} width={W} height={H - zero} />
          </clipPath>
        </defs>
        {[reach, reach / 2, 0, -reach / 2, -reach].map((v) => (
          <g key={v}>
            <line
              x1={PAD_L}
              x2={W - PAD_R}
              y1={sy(v)}
              y2={sy(v)}
              stroke={v === 0 ? "#4a4a55" : "#26262e"}
              vectorEffect="non-scaling-stroke"
            />
            <text x={PAD_L - 8} y={sy(v) + 3} textAnchor="end" className="fill-mute font-plex-mono" fontSize={10}>
              {v === 0 ? "0" : `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(2)}`}
            </text>
          </g>
        ))}
        {corners.map((c) => (
          <g key={`${c.number}${c.letter}`}>
            <line
              x1={sx(c.distance)}
              x2={sx(c.distance)}
              y1={top - 4}
              y2={bottom}
              stroke="#33333d"
              strokeDasharray="2 4"
              vectorEffect="non-scaling-stroke"
            />
            <text x={sx(c.distance)} y={10} textAnchor="middle" className="fill-mute font-plex-mono" fontSize={9}>
              T{c.number}
              {c.letter}
            </text>
          </g>
        ))}
        <path d={area} fill={colorA} fillOpacity={0.18} clipPath="url(#delta-above)" />
        <path d={area} fill={colorB} fillOpacity={0.18} clipPath="url(#delta-below)" />
        <path d={line} fill="none" stroke="#f5f5f3" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
        {cursor != null && (
          <line
            x1={sx(distance[cursor])}
            x2={sx(distance[cursor])}
            y1={top - 4}
            y2={bottom}
            stroke="#f5f5f3"
            strokeOpacity={0.6}
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
    </div>
  );
}

function formatValue(v: number | undefined) {
  if (v == null || !Number.isFinite(v)) return "—";
  return Math.abs(v) >= 100 ? String(Math.round(v)) : String(Math.round(v * 10) / 10);
}
