"use client";

import { PANEL, BORDER, H2 } from "@/components/layout";
import { FEATURE_IMPORTANCE, CATEGORY_COLORS } from "@/data/formulytics/page";

/* ==================== Feature Importance ==================== */
export function FeatureImportance() {
  return (
    <div className={PANEL}>
      <div className="flex items-center gap-3 mb-5">
        <div className="h-[2px] w-5 bg-f1-steel" />
        <h2 className={H2}>Feature Importance</h2>
      </div>
      <div className="flex flex-col gap-2">
        {FEATURE_IMPORTANCE.map((f, i) => (
          <div key={f.feature} className="flex items-center gap-3">
            <span className="font-zen-dots text-[10px] text-f1-slate w-5 text-right shrink-0">
              {i + 1}
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between mb-1">
                <span className="font-alumni-sans text-[12px] text-[#d1d5dc] truncate">
                  {f.feature}
                </span>
                <span className="font-alumni-sans text-[12px] text-white ml-2 shrink-0">
                  {f.importance}%
                </span>
              </div>
              <div className="bg-f1-steel-08 rounded-full h-1">
                <div
                  className="h-1 rounded-full"
                  style={{
                    width: `${f.importance}%`,
                    background: CATEGORY_COLORS[f.category] ?? "var(--color-f1-slate)",
                  }}
                />
              </div>
            </div>
            <span
              className="font-alumni-sans text-[10px] rounded px-1.5 py-0.5 shrink-0 capitalize"
              style={{
                background: `${CATEGORY_COLORS[f.category] ?? "var(--color-f1-slate)"}18`,
                color: CATEGORY_COLORS[f.category] ?? "var(--color-f1-slate)",
                border: `1px solid ${CATEGORY_COLORS[f.category] ?? "var(--color-f1-slate)"}33`,
              }}
            >
              {f.category}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2 flex-wrap">
        {Object.entries(CATEGORY_COLORS).map(([cat, clr]) => (
          <span
            key={cat}
            className="font-alumni-sans text-[10px] rounded-full px-2 py-0.5 capitalize"
            style={{ background: `${clr}15`, color: clr, border: `1px solid ${clr}30` }}
          >
            {cat}
          </span>
        ))}
      </div>
      <div className={BORDER} />
    </div>
  );
}
