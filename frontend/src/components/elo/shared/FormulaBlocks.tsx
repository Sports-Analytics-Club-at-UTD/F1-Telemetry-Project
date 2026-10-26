"use client";

import { MONO_LABEL, PANEL_COPY } from "@/components/layout";

/* ==================== Formula Var ==================== */
export function FormulaVar({ children, color = "var(--color-paper)" }: { children: React.ReactNode; color?: string }) {
  return (
    <span className="font-chakra-petch font-bold italic" style={{ color }}>
      {children}
    </span>
  );
}

/* ==================== Formula Card ==================== */
export function FormulaCard({ label, expr, desc }: { label: string; expr: React.ReactNode; desc: string }) {
  return (
    <div className="flex flex-col gap-3 bg-carbon-2 p-6">
      <p className={MONO_LABEL}>{label}</p>
      <div className="flex min-h-[44px] flex-wrap items-center gap-2 font-chakra-petch text-[24px] text-paper">
        {expr}
      </div>
      <p className={`${PANEL_COPY} text-[14px]`}>{desc}</p>
    </div>
  );
}
