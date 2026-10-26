"use client";

import { MONO_LABEL } from "@/components/layout";

/* ==================== Panel ==================== */
export function Panel({
  title,
  aside,
  delay = 0,
  className = "",
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  delay?: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`rounded-[10px] border border-line bg-carbon-2 p-6 animate-fade-up motion-reduce:animate-none ${className}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className={MONO_LABEL}>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
