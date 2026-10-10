"use client";

import Link from "next/link";
import { QUICKLINKS } from "@/data/home";

/* ==================== Quick Links ==================== */
export function QuickLinks() {
  return (
    <div className="grid grid-cols-4 gap-0 border-b border-f1-steel-15">
      {QUICKLINKS.map((q, i) => (
        <Link
          key={q.label}
          href={q.path}
          className="flex items-center justify-between px-6 py-4 font-alumni-sans text-sm font-bold tracking-[1.5px] uppercase no-underline transition-all duration-150 hover:scale-[1.02] animate-slide-up bg-f1-card-80 text-f1-lav hover:bg-f1-red-10 hover:text-f1-egg"
          style={{
            borderRight: i < 3 ? "1px solid var(--color-f1-steel-12)" : "none",
            animationDelay: `${i * 75 + 100}ms`,
          }}
        >
          <div className="flex items-center gap-3">
            <i className={`${q.icon} text-[18px]`} />
            <span>{q.label}</span>
          </div>
          <span className="text-[10px] opacity-50">↗</span>
        </Link>
      ))}
    </div>
  );
}
