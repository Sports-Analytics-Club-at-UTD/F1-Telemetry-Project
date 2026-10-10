"use client";

import { useState } from "react";

/* ==================== Lap Chart SVG ==================== */
export function LapChartSvg({
  laps1,
  laps2,
  c1,
  c2,
  d1Code,
  d2Code,
}: {
  laps1: { ms: number; time: string }[];
  laps2: { ms: number; time: string }[];
  c1: string;
  c2: string;
  d1Code: string;
  d2Code: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const all = [...laps1, ...laps2].map((l) => l.ms);
  const minMs = Math.min(...all),
    maxMs = Math.max(...all),
    range = maxMs - minMs || 1;
  const W = 700,
    H = 180,
    PL = 12,
    PR = 12,
    PT = 16,
    PB = 12;
  const iW = W - PL - PR,
    iH = H - PT - PB,
    n = laps1.length;
  const x = (i: number) => PL + (i / (n - 1 || 1)) * iW;
  const y = (ms: number) => PT + iH - ((ms - minMs) / range) * iH;

  const p1d = laps1
    .map((l, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(l.ms).toFixed(1)}`)
    .join(" ");
  const p2d = laps2
    .map((l, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(l.ms).toFixed(1)}`)
    .join(" ");

  function handleMouseMove(e: React.MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * W;
    let closest = 0,
      minDist = Infinity;
    for (let i = 0; i < n; i++) {
      const d = Math.abs(svgX - x(i));
      if (d < minDist) {
        minDist = d;
        closest = i;
      }
    }
    setHoverIdx(closest);
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      preserveAspectRatio="none"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setHoverIdx(null)}
    >
      {[0.25, 0.5, 0.75].map((t) => (
        <line
          key={t}
          x1={PL}
          y1={PT + t * iH}
          x2={W - PR}
          y2={PT + t * iH}
          stroke="var(--color-f1-steel-08)"
          strokeWidth="1"
        />
      ))}
      {laps1.map(
        (_, i) =>
          i > 0 &&
          i < n - 1 && (
            <line
              key={i}
              x1={x(i)}
              y1={PT}
              x2={x(i)}
              y2={PT + iH}
              stroke="var(--color-f1-steel-05)"
              strokeWidth="1"
            />
          ),
      )}
      <path d={p1d + ` L${x(n - 1)},${PT + iH} L${x(0)},${PT + iH} Z`} fill={`${c1}14`} />
      <path d={p2d + ` L${x(n - 1)},${PT + iH} L${x(0)},${PT + iH} Z`} fill={`${c2}14`} />
      <path
        d={p2d}
        fill="none"
        stroke={c2}
        strokeWidth="2"
        opacity="0.7"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d={p1d}
        fill="none"
        stroke={c1}
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
        style={{ filter: `drop-shadow(0 0 5px ${c1}88)` }}
      />
      {laps1.map((l, i) => (
        <circle key={i} cx={x(i)} cy={y(l.ms)} r="2.8" fill={c1} opacity="0.85" />
      ))}
      {laps2.map((l, i) => (
        <circle key={i} cx={x(i)} cy={y(l.ms)} r="2.2" fill={c2} opacity="0.7" />
      ))}

      {hoverIdx !== null &&
        (() => {
          const hx = x(hoverIdx);
          const y1 = y(laps1[hoverIdx].ms);
          const y2 = y(laps2[hoverIdx].ms);
          const t1 = laps1[hoverIdx].time;
          const t2 = laps2[hoverIdx].time;
          const delta = (laps1[hoverIdx].ms - laps2[hoverIdx].ms) / 1000;
          const d1faster = delta < 0;
          const tipW = 130,
            tipH = 54;
          const tipX = Math.min(Math.max(hx - tipW / 2, PL), W - PR - tipW);
          const tipY = PT - 4;

          return (
            <g>
              <line
                x1={hx}
                y1={PT}
                x2={hx}
                y2={PT + iH}
                stroke="var(--color-f1-egg-20)"
                strokeWidth="1"
                strokeDasharray="3 2"
              />
              <circle
                cx={hx}
                cy={y1}
                r="4.5"
                fill={c1}
                stroke="var(--color-f1-ink)"
                strokeWidth="1.5"
              />
              <circle
                cx={hx}
                cy={y2}
                r="4.5"
                fill={c2}
                stroke="var(--color-f1-ink)"
                strokeWidth="1.5"
              />
              <rect
                x={tipX}
                y={tipY}
                width={tipW}
                height={tipH}
                rx="5"
                fill="var(--color-f1-base)"
                stroke="var(--color-f1-steel-25)"
                strokeWidth="0.75"
                opacity="0.97"
              />
              <text
                x={tipX + 8}
                y={tipY + 13}
                style={{
                  fontFamily: "'Alumni Sans',sans-serif",
                  fontSize: 9,
                  fill: "var(--color-f1-lav-60)",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: 1,
                }}
              >
                Lap {hoverIdx + 1}
              </text>
              <text
                x={tipX + 8}
                y={tipY + 26}
                style={{
                  fontFamily: "'Alumni Sans',sans-serif",
                  fontSize: 11,
                  fill: c1,
                  fontWeight: 700,
                }}
              >
                {d1Code} {t1}
              </text>
              <text
                x={tipX + 8}
                y={tipY + 39}
                style={{
                  fontFamily: "'Alumni Sans',sans-serif",
                  fontSize: 11,
                  fill: c2,
                  fontWeight: 700,
                }}
              >
                {d2Code} {t2}
              </text>
              <text
                x={tipX + tipW - 8}
                y={tipY + 33}
                textAnchor="end"
                style={{
                  fontFamily: "'Zen Dots',sans-serif",
                  fontSize: 10,
                  fill: d1faster ? c1 : c2,
                  fontWeight: 700,
                }}
              >
                {d1faster ? `−${Math.abs(delta).toFixed(3)}` : `+${Math.abs(delta).toFixed(3)}`}
              </text>
            </g>
          );
        })()}
    </svg>
  );
}
