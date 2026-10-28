"use client";

import { Panel } from "@/components/formulytics/shared/Panel";
import { SLATE } from "@/components/layout";
import { CATEGORY_COLORS, FEATURE_IMPORTANCE } from "@/data/formulytics/page";

/* ==================== Feature Importance ==================== */
export function FeatureImportance() {
  return (
    <Panel title="Feature importance" delay={140}>
      <div className="flex flex-col gap-4">
        {FEATURE_IMPORTANCE.map((f, i) => {
          const color = CATEGORY_COLORS[f.category] ?? SLATE;
          return (
            <div key={f.feature} className="grid grid-cols-[24px_1fr_auto] items-center gap-3">
              <span className="font-plex-mono text-[11px] tabular-nums text-mute">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <div className="mb-1.5 flex items-baseline justify-between gap-3">
                  <span className="truncate font-chakra-petch text-[15px] font-semibold text-paper">{f.feature}</span>
                  <span className="shrink-0 font-plex-mono text-[12px] tabular-nums text-paper">{f.importance}%</span>
                </div>
                <div className="h-[3px] w-full bg-line">
                  <div
                    className="h-full origin-left animate-[bar-grow_0.9s_cubic-bezier(0.16,1,0.3,1)_both] motion-reduce:animate-none"
                    style={{ width: `${f.importance}%`, background: color, animationDelay: `${200 + i * 45}ms` }}
                  />
                </div>
              </div>
              <span className="font-plex-mono text-[10px] uppercase tracking-[0.14em]" style={{ color }}>
                {f.category}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-6 flex flex-wrap gap-4 border-t border-line pt-4">
        {Object.entries(CATEGORY_COLORS).map(([cat, clr]) => (
          <span
            key={cat}
            className="flex items-center gap-2 font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute"
          >
            <span className="h-2 w-3" style={{ background: clr }} />
            {cat}
          </span>
        ))}
      </div>
    </Panel>
  );
}
