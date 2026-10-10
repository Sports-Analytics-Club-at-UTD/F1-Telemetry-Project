"use client";

import { PANEL, BORDER } from "@/components/layout";
import { DRIVERS, RACES } from "@/data/performance/data";

const selCls = "bg-f1-surface border border-f1-steel-20 rounded-lg px-3 py-1.5 font-alumni-sans text-sm text-white outline-none cursor-pointer";

/* ==================== Controls ==================== */
export function Controls({
  d1Code,
  d2Code,
  race,
  onD1Change,
  onD2Change,
  onRaceChange,
}: {
  d1Code: string;
  d2Code: string;
  race: string;
  onD1Change: (code: string) => void;
  onD2Change: (code: string) => void;
  onRaceChange: (race: string) => void;
}) {
  return (
    <div
      className={`${PANEL} py-4`}
      style={{
        background:
          "linear-gradient(105deg,var(--color-f1-panel) 0%,var(--color-f1-steel-05) 60%,var(--color-f1-panel) 100%)",
      }}
    >
      <div className="relative flex items-center gap-4 flex-wrap">
        <div className="flex flex-col gap-1.5">
          <p className="font-alumni-sans text-[10px] text-f1-slate uppercase tracking-[2px]">
            Driver 1
          </p>
          <div className="flex gap-1.5 flex-wrap">
            {DRIVERS.map((d) => (
              <button
                key={d.code}
                onClick={() => {
                  if (d.code !== d2Code) onD1Change(d.code);
                }}
                className="rounded-md px-3 py-1 font-zen-dots text-[11px] transition-all duration-150"
                style={{
                  border:
                    d.code === d1Code
                      ? `1px solid ${d.color}`
                      : "1px solid var(--color-f1-white-08)",
                  background: d.code === d1Code ? `${d.color}22` : "var(--color-f1-black-30)",
                  color: d.code === d1Code ? d.color : "var(--color-f1-slate)",
                  opacity: d.code === d2Code ? 0.25 : 1,
                  cursor: d.code === d2Code ? "not-allowed" : "pointer",
                }}
              >
                {d.code}
              </button>
            ))}
          </div>
        </div>
        <div
          className="font-zen-dots text-[22px] px-2 text-f1-red"
          style={{ textShadow: "0 0 20px var(--color-f1-red-45)" }}
        >
          VS
        </div>
        <div className="flex flex-col gap-1.5">
          <p className="font-alumni-sans text-[10px] text-f1-slate uppercase tracking-[2px]">
            Driver 2
          </p>
          <div className="flex gap-1.5 flex-wrap">
            {DRIVERS.map((d) => (
              <button
                key={d.code}
                onClick={() => {
                  if (d.code !== d1Code) onD2Change(d.code);
                }}
                className="rounded-md px-3 py-1 font-zen-dots text-[11px] transition-all duration-150"
                style={{
                  border:
                    d.code === d2Code
                      ? `1px solid ${d.color}`
                      : "1px solid var(--color-f1-white-08)",
                  background: d.code === d2Code ? `${d.color}22` : "var(--color-f1-black-30)",
                  color: d.code === d2Code ? d.color : "var(--color-f1-slate)",
                  opacity: d.code === d1Code ? 0.25 : 1,
                  cursor: d.code === d1Code ? "not-allowed" : "pointer",
                }}
              >
                {d.code}
              </button>
            ))}
          </div>
        </div>
        <div className="ml-auto flex flex-col gap-1.5">
          <p className="font-alumni-sans text-[10px] text-f1-slate uppercase tracking-[2px]">
            Race
          </p>
          <select value={race} onChange={(e) => onRaceChange(e.target.value)} className={selCls}>
            {RACES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className={BORDER} />
    </div>
  );
}
