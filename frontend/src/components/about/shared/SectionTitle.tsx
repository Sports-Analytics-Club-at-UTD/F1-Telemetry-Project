"use client";

import { MONO_LABEL } from "@/components/layout";

/* ==================== Section Title ==================== */
export function SectionTitle({ label, title, aside }: { label: string; title: string; aside?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-6 border-b border-line pb-4">
      <div>
        <p className={`${MONO_LABEL} mb-1`}>{label}</p>
        <h2 className="font-chakra-petch text-[40px] font-bold uppercase italic leading-[0.95] tracking-[-0.015em] text-paper">
          {title}
        </h2>
      </div>
      {aside}
    </div>
  );
}
