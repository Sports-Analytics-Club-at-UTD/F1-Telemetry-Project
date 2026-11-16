"use client";

import { ArrowRight } from "lucide-react";
import type { F1SessionFormRenderProps } from "@/components/simulation/F1ReplayRoot";
import { Dropdown } from "@/components/simulation/shared/Dropdown";
import { StatStrip } from "@/components/shared/StatStrip";
import { SESSION_SELECT_CLS, SESSION_TYPE_OPTIONS, YEARS } from "@/data/simulation/constants";

/* ==================== Simulation Chrome ==================== */
export function SimulationChrome({ p }: { p: F1SessionFormRenderProps }) {
  const note = p.loadError
    ? p.loadError
    : p.scheduleError
      ? `Couldn't load calendar: ${p.scheduleError}`
      : p.loading
        ? p.isPredictiveSelection
          ? "Future event: building the predicted race from the lap-time model"
          : "Preparing replay. The first load downloads and processes telemetry."
        : null;

  return (
    <div className="flex flex-col gap-3">
      <StatStrip
        cells={[
          {
            label: "Season",
            value: (
              <Dropdown
                value={p.year}
                onChange={p.setYear}
                options={YEARS.map((y) => ({ value: y, label: String(y) }))}
                className={SESSION_SELECT_CLS}
              />
            ),
          },
          {
            label: "Round",
            grow: 1.6,
            value: (
              <Dropdown
                value={p.roundNum}
                onChange={p.setRoundNum}
                options={p.roundOptions}
                className={SESSION_SELECT_CLS}
              />
            ),
          },
          {
            label: "Session",
            value: (
              <Dropdown
                value={p.sessionType}
                onChange={p.setSessionType}
                options={SESSION_TYPE_OPTIONS}
                className={SESSION_SELECT_CLS}
              />
            ),
          },
          {
            label: p.isPredictiveSelection ? "Date · predicted" : "Date",
            grow: 1.4,
            value: (
              <span className="block truncate">
                {p.scheduleLoading
                  ? "Loading calendar…"
                  : p.scheduleError
                    ? "Calendar unavailable"
                    : p.selectedEventDateDisplay || "—"}
              </span>
            ),
          },
          {
            label: p.sessionLoaded ? "Replay" : "Ready",
            value: (
              <button
                type="button"
                onClick={() => void p.onLoadSession()}
                disabled={p.loading}
                className="group flex items-center gap-2 font-plex-mono text-[14px] font-semibold uppercase tracking-[0.06em] text-red cursor-pointer transition-opacity duration-300 disabled:cursor-wait disabled:opacity-60"
              >
                {p.loading ? "Loading…" : p.sessionLoaded ? "Reload session" : "Load session"}
                <ArrowRight
                  size={15}
                  strokeWidth={2}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </button>
            ),
          },
        ]}
      />
      {note && (
        <p
          role={p.loadError ? "alert" : "status"}
          className={`font-plex-mono text-[11px] uppercase tracking-[0.12em] ${p.loadError || p.scheduleError ? "text-red" : "text-mute"}`}
        >
          {note}
        </p>
      )}
    </div>
  );
}
