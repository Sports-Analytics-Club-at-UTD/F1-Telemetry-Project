"use client";

import { MONO_LABEL } from "@/components/layout";

/* ==================== Section Header ==================== */
export function SectionHeader({ kicker, title, aside }: { kicker: string; title: string; aside?: string }) {
  return (
    <div className="flex items-end justify-between gap-6 border-b border-line pb-4">
      <div>
        <p className={`${MONO_LABEL} mb-1`}>{kicker}</p>
        <h2 className="font-chakra-petch text-[40px] font-bold uppercase italic leading-[0.95] tracking-[-0.015em] text-paper">
          {title}
        </h2>
      </div>
      {aside && <span className="font-plex-mono text-[11px] uppercase tracking-[0.18em] text-mute">{aside}</span>}
    </div>
  );
}
