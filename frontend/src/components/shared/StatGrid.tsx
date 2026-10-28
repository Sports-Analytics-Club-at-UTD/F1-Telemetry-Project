"use client";

import { MONO_LABEL } from "@/components/layout";

export type Stat = { label: string; value: string; note?: string };

/* ==================== Stat Grid ==================== */
export function StatGrid({ title, stats }: { title: string; stats: Stat[] }) {
  return (
    <div>
      <h3 className={`${MONO_LABEL} mb-3`}>{title}</h3>
      <div className="grid grid-cols-2 gap-px bg-line border border-line">
        {stats.map((s) => (
          <div key={s.label} className="bg-carbon px-4 py-3">
            <p className="font-plex-mono text-[10px] uppercase tracking-[0.18em] text-mute">{s.label}</p>
            <p className="mt-1 font-chakra-petch font-bold italic text-[26px] leading-none text-paper">{s.value}</p>
            {s.note && (
              <p className="mt-1.5 font-plex-mono text-[10px] uppercase tracking-[0.12em] leading-snug text-mute">
                {s.note}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
