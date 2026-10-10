"use client";

import { PAGE_HEADER } from "@/components/layout";

/* ==================== Intro ==================== */
export function Intro({
  search,
  onSearchChange,
}: {
  search: string;
  onSearchChange: (value: string) => void;
}) {
  return (
    <div
      className={PAGE_HEADER}
      style={{
        background:
          "linear-gradient(105deg,var(--color-f1-base) 0%,var(--color-f1-lav-08) 50%,var(--color-f1-base) 100%)",
      }}
    >
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-f1-red" />
      <div className="relative flex items-end justify-between">
        <div>
          <p className="font-alumni-sans text-[11px] text-f1-steel tracking-[3px] uppercase mb-1">
            2026 Season Grid
          </p>
          <h1 className="font-zen-dots text-[32px] text-white font-normal">Drivers</h1>
        </div>
        <div className="relative">
          <input
            type="text"
            placeholder="Search driver, team or nationality…"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="font-alumni-sans text-[13px] text-white placeholder:text-f1-slate outline-none rounded-lg py-2 pl-9 pr-4 bg-f1-card-95"
            style={{
              width: 300,
              border: "1px solid var(--color-f1-steel-25)",
            }}
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-f1-slate text-sm">🔍</span>
        </div>
      </div>
    </div>
  );
}
