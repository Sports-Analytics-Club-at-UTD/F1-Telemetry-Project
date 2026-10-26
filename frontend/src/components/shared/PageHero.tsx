"use client";

/* ==================== Page Hero ==================== */
export function PageHero<T extends string>({ title, watermark, tabs = [], active, onChange, children }: { title: string; watermark?: string; tabs?: { id: T; label: string; watermark: string }[]; active?: T; onChange?: (id: T) => void; children?: React.ReactNode }) {
  const current = { watermark: watermark ?? (tabs.find((tab) => tab.id === active) ?? tabs[0])?.watermark ?? title };

  return (
    <header
      className="relative overflow-hidden border-b border-line pt-16 pb-10 pl-[100px] pr-[52px]"
      style={{
        background:
          "linear-gradient(180deg,color-mix(in srgb,var(--color-red) 14%,var(--color-carbon)) 0%,var(--color-carbon) 100%)",
      }}
    >
      {/* ==================== Outline Watermark ==================== */}
      {/* Right side, clear of the toggle; with a strip it sits level with the title so the strip never covers it */}
      <div
        aria-hidden="true"
        className={`absolute right-[52px] whitespace-nowrap pointer-events-none select-none ${
          children ? "top-[34px]" : "top-1/2 -translate-y-1/2"
        }`}
        style={{ opacity: 0.12 }}
      >
        <span
          key={current.watermark}
          className="block pl-[0.12em] font-chakra-petch font-bold italic uppercase leading-none animate-fade-in"
          style={{
            fontSize: children ? "clamp(56px, 8vw, 118px)" : "clamp(64px, 11vw, 170px)",
            color: "transparent",
            WebkitTextStroke: "2px var(--color-red)",
          }}
        >
          {current.watermark}
        </span>
      </div>

      <div className="relative">
        <h1
          className={`${tabs.length || children ? "mb-7" : ""} font-chakra-petch font-bold italic uppercase text-[64px] leading-[0.95] tracking-[-0.015em] text-paper`}
        >
          {title}
        </h1>

        {children && <div className={tabs.length ? "mb-6" : ""}>{children}</div>}

        {/* ==================== Controls ==================== */}
        {tabs.length > 0 && (
          <div className="flex items-center gap-4">
            <div className="flex border border-line">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChange?.(tab.id)}
                  className={`px-5 py-2.5 font-plex-mono text-[12px] font-semibold uppercase tracking-[0.18em] cursor-pointer transition-colors duration-300 ${
                    active === tab.id ? "bg-paper text-carbon" : "bg-transparent text-mute hover:text-paper"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
