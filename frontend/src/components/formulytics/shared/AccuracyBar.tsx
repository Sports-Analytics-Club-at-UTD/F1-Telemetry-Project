"use client";

/* ==================== Accuracy Bar ==================== */
export function AccuracyBar({
  label,
  pct,
  delta,
  color,
}: {
  label: string;
  pct: number;
  delta: string;
  color: string;
}) {
  return (
    <div className="mb-4">
      <div className="flex justify-between items-center mb-1.5">
        <span className="font-alumni-sans text-[14px] text-white font-semibold">{label}</span>
        <div className="flex items-center gap-3">
          <span
            className="font-alumni-sans text-[11px]"
            style={{
              color: delta.startsWith("+") ? "var(--color-f1-green)" : "var(--color-f1-danger)",
            }}
          >
            {delta}
          </span>
          <span className="font-zen-dots text-[14px]" style={{ color }}>
            {pct}%
          </span>
        </div>
      </div>
      <div className="bg-f1-steel-08 rounded-full h-2 relative overflow-hidden">
        <div
          className="h-2 rounded-full transition-all duration-700"
          style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${color}cc, ${color})`,
            boxShadow: `0 0 8px ${color}55`,
          }}
        />
      </div>
    </div>
  );
}
