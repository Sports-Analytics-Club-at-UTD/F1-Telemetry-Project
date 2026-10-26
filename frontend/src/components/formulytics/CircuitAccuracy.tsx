"use client";

import { Panel } from "@/components/formulytics/shared/Panel";
import { CIRCUIT_BREAKDOWN, DIFFICULTY_COLORS } from "@/data/formulytics/page";

/* ==================== Circuit Accuracy ==================== */
export function CircuitAccuracy() {
  return (
    <Panel title="Circuit-level accuracy" delay={80}>
      <div className="-mx-6 -mb-6 flex flex-col gap-px border-t border-line bg-line">
        {CIRCUIT_BREAKDOWN.map((c, i) => (
          <div key={c.circuit} className="grid grid-cols-[1fr_120px_72px] items-center gap-4 bg-carbon-2 px-6 py-3.5">
            <div className="min-w-0">
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <span className="font-chakra-petch text-[17px] font-bold uppercase italic text-paper">{c.circuit}</span>
                <span className="font-chakra-petch text-[18px] font-bold italic tabular-nums text-paper">
                  {c.accuracy}%
                </span>
              </div>
              <div className="h-[3px] w-full bg-line">
                <div
                  className="h-full origin-left bg-red animate-[bar-grow_0.9s_cubic-bezier(0.16,1,0.3,1)_both] motion-reduce:animate-none"
                  style={{ width: `${c.accuracy}%`, animationDelay: `${200 + i * 50}ms` }}
                />
              </div>
            </div>
            <span className="font-plex-mono text-[11px] tabular-nums text-mute">avg err {c.error}</span>
            <span
              className="text-right font-plex-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: DIFFICULTY_COLORS[c.difficulty] }}
            >
              {c.difficulty}
            </span>
          </div>
        ))}
      </div>
    </Panel>
  );
}
