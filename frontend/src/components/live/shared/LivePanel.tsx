"use client";

import { MONO_LABEL } from "@/components/layout";

/* ==================== Live Panel ==================== */
// The bordered card every live widget sits in
export function LivePanel({ title, aside, className = "", bodyClassName = "", children }: { title: React.ReactNode; aside?: React.ReactNode; className?: string; bodyClassName?: string; children: React.ReactNode }) {
  return (
    <section className={`flex flex-col overflow-hidden rounded-[10px] border border-line bg-carbon-2 ${className}`}>
      <div className="flex min-h-[46px] items-center justify-between gap-4 border-b border-line px-5 py-2.5">
        {typeof title === "string" ? <h3 className={MONO_LABEL}>{title}</h3> : title}
        {aside}
      </div>
      <div className={`min-h-0 flex-1 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

/* ==================== Panel Empty ==================== */
export function PanelEmpty({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex h-full min-h-[120px] items-center justify-center px-6 text-center font-plex-mono text-[11px] uppercase tracking-[0.14em] text-mute">
      {children}
    </p>
  );
}

/* ==================== Panel Tabs ==================== */
// Stands in for a panel title when one panel switches between views
export function PanelTabs<T extends string>({ tabs, active, onChange }: { tabs: { id: T; label: string }[]; active: T; onChange: (id: T) => void }) {
  return (
    <div role="tablist" className="flex items-center gap-5">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={active === t.id}
          onClick={() => onChange(t.id)}
          className={`relative py-1 font-plex-mono text-[11px] font-semibold uppercase tracking-[0.18em] cursor-pointer transition-colors duration-300 ${
            active === t.id ? "text-paper" : "text-mute hover:text-paper"
          }`}
        >
          {t.label}
          <span
            className="absolute inset-x-0 -bottom-[11px] h-[2px] bg-red"
            style={{ scale: active === t.id ? "1 1" : "0 1", transition: "scale 0.35s cubic-bezier(0.16,1,0.3,1)" }}
          />
        </button>
      ))}
    </div>
  );
}
