"use client";

import { ChevronDown } from "lucide-react";
import { PageHero } from "@/components/shared/PageHero";
import { StatStrip } from "@/components/shared/StatStrip";
import { DRIVERS, RACES } from "@/data/performance/data";

const SELECT =
  "w-full cursor-pointer appearance-none bg-transparent pr-6 font-plex-mono text-[14px] uppercase text-paper outline-none";

/* ==================== Select ==================== */
function Select({ value,onChange,options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string; disabled?: boolean }[]}) {
  return (
    <span className="relative block">
      <select value={value} onChange={(e) => onChange(e.target.value)} className={SELECT}>
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled} className="bg-carbon-2 text-paper">
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-mute" />
    </span>
  );
}

/* ==================== Intro ==================== */
// Header plus the head-to-head pickers laid out as a stat strip
export function Intro({ d1Code,d2Code,race,onD1Change,onD2Change,onRaceChange }: { d1Code: string; d2Code: string; race: string; onD1Change: (code: string) => void; onD2Change: (code: string) => void; onRaceChange: (race: string) => void }) {
  const driverOptions = (other: string) =>
    DRIVERS.map((d) => ({ value: d.code, label: `${d.code} · ${d.name}`, disabled: d.code === other }));

  return (
    <PageHero title="Performance" watermark="Head to Head">
      <StatStrip
        cells={[
          { label: "Driver 1", value: <Select value={d1Code} onChange={onD1Change} options={driverOptions(d2Code)} /> },
          { label: "Driver 2", value: <Select value={d2Code} onChange={onD2Change} options={driverOptions(d1Code)} /> },
          {
            label: "Race",
            value: <Select value={race} onChange={onRaceChange} options={RACES.map((r) => ({ value: r, label: r }))} />,
          },
          { label: "Comparison", value: "Lap-by-lap race pace" },
        ]}
      />
    </PageHero>
  );
}
