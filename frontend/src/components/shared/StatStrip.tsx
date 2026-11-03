"use client";

/* ==================== Stat Strip ==================== */
export function StatStrip({ cells, className}: { cells: { label: string; value: React.ReactNode; grow?: number }[]; className?: string }) {
  return (
    <div className={`grid gap-px rounded-[10px] border border-line bg-line ${className}`} style={{ gridTemplateColumns: cells.map((c) => `minmax(0,${c.grow ?? 1}fr)`).join(" ") }}>
      {cells.map((c) => (
        <div
          key={c.label}
          className="flex min-w-0 flex-col gap-1.5 bg-carbon-2 px-4 py-3.5 first:rounded-l-[9px] last:rounded-r-[9px]"
        >
          <span className="font-plex-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-mute">
            {c.label}
          </span>
          <div className="min-w-0 font-plex-mono text-[14px] text-paper">{c.value}</div>
        </div>
      ))}
    </div>
  );
}
