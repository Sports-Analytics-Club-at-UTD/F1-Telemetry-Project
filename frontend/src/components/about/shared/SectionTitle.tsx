"use client";

import { RED } from "@/components/layout";

/* ==================== Section Title ==================== */
export function SectionTitle({
  label,
  title,
  color = RED,
}: {
  label: string;
  title: string;
  color?: string;
}) {
  return (
    <div className="mb-2">
      <div className="flex items-center gap-3 mb-2">
        <div className="h-px w-7 shrink-0" style={{ background: color }} />
        <span
          className="font-alumni-sans text-[13px] font-bold uppercase tracking-[3.5px]"
          style={{ color }}
        >
          {label}
        </span>
      </div>
      <h2 className="font-zen-dots text-[26px] text-white font-normal leading-snug">{title}</h2>
    </div>
  );
}
