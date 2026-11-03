"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { QUICKLINKS } from "@/data/home";

const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== Quick Links ==================== */
export function QuickLinks() {
  return (
    <div className="grid grid-cols-5 gap-px border-b border-line bg-line">
      {QUICKLINKS.map(({ label, desc, icon: Icon, path }, i) => (
        <Link
          key={label}
          href={path}
          className="group relative flex items-center justify-between gap-4 overflow-hidden bg-carbon-2 px-6 py-5 transition-colors duration-300 hover:bg-carbon animate-fade-up motion-reduce:animate-none"
          style={{ animationDelay: `${i * 60 + 100}ms` }}
        >
          <span
            className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-red group-hover:scale-x-100"
            style={{ transition: `scale 0.6s ${EASE}` }}
          />
          <span className="flex min-w-0 items-center gap-4">
            <Icon
              size={18}
              strokeWidth={1.75}
              className="shrink-0 text-mute transition-colors duration-300 group-hover:text-red"
            />
            <span className="min-w-0">
              <span className="block truncate font-chakra-petch text-[17px] font-bold uppercase italic leading-tight text-paper">
                {label}
              </span>
              <span className="block truncate font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">
                {desc}
              </span>
            </span>
          </span>
          <ArrowUpRight
            size={15}
            strokeWidth={1.75}
            className="shrink-0 text-mute group-hover:-translate-y-[2px] group-hover:translate-x-[2px] group-hover:text-paper"
            style={{ transition: `translate 0.4s ${EASE}, color 0.3s ease` }}
          />
        </Link>
      ))}
    </div>
  );
}
