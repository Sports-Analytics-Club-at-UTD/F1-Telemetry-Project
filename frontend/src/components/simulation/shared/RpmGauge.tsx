"use client";

/* ==================== RPM Gauge ==================== */
export function RpmGauge({ value, max = 380 }: { value: number; max?: number }) {
  const pct = Math.min(value / max, 1);
  const cx = 70,
    cy = 70,
    r = 54;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const start = 220,
    sweep = 280;
  const arcPt = (angle: number) => ({
    x: cx + r * Math.cos(toRad(angle - 90)),
    y: cy + r * Math.sin(toRad(angle - 90)),
  });
  const s = arcPt(start);
  const e = arcPt(start + sweep * pct);
  const bg_e = arcPt(start + sweep);
  const large = sweep * pct > 180 ? 1 : 0;
  const stroke = pct > 0.8 ? "var(--color-f1-red)" : pct > 0.5 ? "#ff8c00" : "#fff";
  return (
    <svg width={140} height={120} viewBox="0 0 140 120">
      <path
        d={`M${s.x},${s.y} A${r},${r} 0 1 1 ${bg_e.x},${bg_e.y}`}
        fill="none"
        stroke="var(--color-f1-white-08)"
        strokeWidth="8"
        strokeLinecap="round"
      />
      {pct > 0 && (
        <path
          d={`M${s.x},${s.y} A${r},${r} 0 ${large} 1 ${e.x},${e.y}`}
          fill="none"
          stroke={stroke}
          strokeWidth="8"
          strokeLinecap="round"
          style={{ filter: pct > 0.7 ? `drop-shadow(0 0 6px ${stroke})` : "none" }}
        />
      )}
      {(() => {
        const tip = arcPt(start + sweep * pct);
        return (
          <line
            x1={cx}
            y1={cy}
            x2={tip.x}
            y2={tip.y}
            stroke="#fff"
            strokeWidth="2"
            strokeLinecap="round"
          />
        );
      })()}
      <circle cx={cx} cy={cy} r="5" fill="var(--color-f1-red)" />
      {Array.from({ length: 9 }).map((_, i) => {
        const a = start + (sweep / 8) * i;
        const o = {
          x: cx + (r - 10) * Math.cos(toRad(a - 90)),
          y: cy + (r - 10) * Math.sin(toRad(a - 90)),
        };
        const ou = {
          x: cx + (r + 2) * Math.cos(toRad(a - 90)),
          y: cy + (r + 2) * Math.sin(toRad(a - 90)),
        };
        return (
          <line
            key={i}
            x1={o.x}
            y1={o.y}
            x2={ou.x}
            y2={ou.y}
            stroke="rgba(255,255,255,0.25)"
            strokeWidth={i % 4 === 0 ? 2 : 1}
          />
        );
      })}
      <text
        x={cx}
        y={cy + 20}
        textAnchor="middle"
        style={{
          fontFamily: "'Zen Dots',sans-serif",
          fontSize: 13,
          fill: pct > 0.8 ? "var(--color-f1-red)" : "#fff",
        }}
      >
        {value > 0 ? value : "---"}
      </text>
      <text
        x={cx}
        y={cy + 33}
        textAnchor="middle"
        style={{ fontFamily: "'Alumni Sans',sans-serif", fontSize: 9, fill: "var(--color-f1-lav)" }}
      >
        km/h
      </text>
    </svg>
  );
}
