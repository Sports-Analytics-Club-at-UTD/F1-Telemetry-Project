"use client";

import type { Series } from "@/data/drivers/types";

const SERIES_TABS: { id: Series; label: string; watermark: string }[] = [
  { id: "f1", label: "Formula 1", watermark: "Drivers" },
  { id: "f1academy", label: "F1 Academy", watermark: "Academy" },
];

/* ==================== Intro ==================== */
export function Intro({ series, onSeriesChange }: { series: Series; onSeriesChange: (series: Series) => void }) {
  const active = SERIES_TABS.find((tab) => tab.id === series)!;

  return (
    <header
      className="relative overflow-hidden border-b border-line pt-16 pb-10 pl-[100px] pr-[52px]"
      style={{
        background:
          "linear-gradient(180deg,color-mix(in srgb,var(--color-red) 14%,var(--color-carbon)) 0%,var(--color-carbon) 100%)",
      }}
    >
      {/* ==================== Outline Watermark ==================== */}
      {/* Right side, vertically centred, clear of the toggle on the left */}
      <div
        aria-hidden="true"
        className="absolute top-1/2 right-[52px] -translate-y-1/2 whitespace-nowrap pointer-events-none select-none"
        style={{ opacity: 0.12 }}
      >
        <span
          key={active.watermark}
          className="block pl-[0.12em] font-chakra-petch font-bold italic uppercase leading-none animate-fade-in"
          style={{
            fontSize: "clamp(64px, 11vw, 170px)",
            color: "transparent",
            WebkitTextStroke: "2px var(--color-red)",
          }}
        >
          {active.watermark}
        </span>
      </div>

      <div className="relative">
        <h1 className="mb-7 font-chakra-petch font-bold italic uppercase text-[64px] leading-[0.95] tracking-[-0.015em] text-paper">
          Drivers
        </h1>

        {/* ==================== Controls ==================== */}
        <div className="flex items-center gap-4">
          <div className="flex border border-line">
            {SERIES_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSeriesChange(tab.id)}
                className={`px-5 py-2.5 font-plex-mono text-[12px] font-semibold uppercase tracking-[0.18em] cursor-pointer transition-colors duration-300 ${
                  series === tab.id
                    ? "bg-paper text-carbon"
                    : "bg-transparent text-mute hover:text-paper"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
