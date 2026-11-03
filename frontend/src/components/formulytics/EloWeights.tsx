"use client";

import { MONO_LABEL, PANEL_COPY } from "@/components/layout";
import { Panel } from "@/components/formulytics/shared/Panel";
import { ELO_WEIGHTS } from "@/data/formulytics/page";

/* ==================== ELO Weights ==================== */
export function EloWeights() {
  const max = Math.max(...ELO_WEIGHTS.map((w) => w.weight));

  return (
    <Panel title="ELO algorithm weights" delay={140}>
      <p className={`${PANEL_COPY} mb-5 text-[14px]`}>
        The ELO system is adapted for F1&apos;s multi-car, multi-factor environment. Each race updates a driver&apos;s
        rating using a weighted composite score.
      </p>
      <div className="flex flex-col gap-px overflow-hidden rounded-[6px] border border-line bg-line">
        {ELO_WEIGHTS.map((w, i) => (
          <div key={w.factor} className="bg-carbon px-4 py-3">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <span className="font-chakra-petch text-[15px] font-semibold text-paper">{w.factor}</span>
              <span className="font-chakra-petch text-[20px] font-bold italic tabular-nums text-paper">
                {(w.weight * 100).toFixed(0)}%
              </span>
            </div>
            <div className="h-[3px] w-full bg-line">
              <div
                className="h-full origin-left bg-red animate-[bar-grow_0.9s_cubic-bezier(0.16,1,0.3,1)_both] motion-reduce:animate-none"
                style={{ width: `${(w.weight / max) * 100}%`, animationDelay: `${200 + i * 50}ms` }}
              />
            </div>
            <p className="mt-1.5 font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">{w.desc}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 border-t border-line pt-4">
        <p className={`${MONO_LABEL} mb-2`}>K-factor design</p>
        <p className={`${PANEL_COPY} text-[14px]`}>
          K = 32 for drivers with &lt; 50 races · K = 24 for established drivers · K = 16 for multi-champion drivers.
          Adaptive K prevents rating stagnation while rewarding consistency over time.
        </p>
      </div>
    </Panel>
  );
}
