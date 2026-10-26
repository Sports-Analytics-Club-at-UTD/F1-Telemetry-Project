"use client";

const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== Accuracy Bar ==================== */
export function AccuracyBar({
  label,
  pct,
  delta,
  index = 0,
}: {
  label: string;
  pct: number;
  delta: string;
  index?: number;
}) {
  const up = delta.startsWith("+");
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-chakra-petch text-[16px] font-semibold text-paper">{label}</span>
        <span className="flex items-baseline gap-3">
          <span className={`font-plex-mono text-[11px] ${up ? "text-[#22c55e]" : "text-red"}`}>{delta}</span>
          <span className="font-chakra-petch text-[22px] font-bold italic tabular-nums text-paper">{pct}%</span>
        </span>
      </div>
      <div className="h-[3px] w-full bg-line">
        <div
          className="h-full origin-left bg-red animate-[bar-grow_0.9s_cubic-bezier(0.16,1,0.3,1)_both] motion-reduce:animate-none"
          style={{ width: `${pct}%`, animationDelay: `${150 + index * 60}ms`, transition: `width 0.7s ${EASE}` }}
        />
      </div>
    </div>
  );
}
