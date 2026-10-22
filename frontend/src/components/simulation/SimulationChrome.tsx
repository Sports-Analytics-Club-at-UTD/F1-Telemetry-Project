"use client";

import { BORDER, H2, SIMULATION_SESSION_SURFACE } from "@/components/layout";
import type { F1SessionFormRenderProps } from "@/components/simulation/F1ReplayRoot";
import { Dropdown } from "@/components/simulation/shared/Dropdown";
import {
  SESSION_SELECT_CLS,
  SESSION_TYPE_OPTIONS,
  YEARS,
} from "@/data/simulation/constants";

/* ==================== Simulation Chrome ==================== */
export function SimulationChrome({ p }: { p: F1SessionFormRenderProps }) {
  return (
    <div className="flex flex-col gap-5">
      <div className={`${SIMULATION_SESSION_SURFACE} overflow-visible`}>
        <h2 className={`${H2} mb-4`}>Session Selection</h2>
        {p.isPredictiveSelection && (
          <div
            className="mb-4 rounded-lg border px-5 py-4 font-alumni-sans text-[17px] leading-relaxed"
            style={{
              borderColor: "rgba(167, 139, 250, 0.45)",
              background: "rgba(99, 102, 241, 0.08)",
              color: "#ddd6fe",
            }}
          >
            <span className="font-semibold text-[18px] text-[#e9d5ff]">
              Predictive lap-time simulation.
            </span>{" "}
            This event is still in the future. Historical replay is not available. Lap times and
            race progression are driven by the TrackSense predictive lap-time model for this
            preview.
          </div>
        )}
        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(9.5rem,1.25fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <label className="block font-alumni-sans text-[16px] text-lav tracking-[0.6px] uppercase mb-1.5">
              Season
            </label>
            <Dropdown
              value={p.year}
              onChange={p.setYear}
              options={YEARS.map((y) => ({ value: y, label: String(y) }))}
              className={SESSION_SELECT_CLS}
            />
          </div>
          <div className="min-w-0 sm:min-w-[9.5rem]">
            <label className="block font-alumni-sans text-[16px] text-lav tracking-[0.6px] uppercase mb-1.5">
              Round
            </label>
            <Dropdown
              value={p.roundNum}
              onChange={p.setRoundNum}
              options={p.roundOptions}
              className={SESSION_SELECT_CLS}
            />
          </div>
          <div className="min-w-0">
            <label className="block font-alumni-sans text-[16px] text-lav tracking-[0.6px] uppercase mb-1.5">
              Session
            </label>
            <Dropdown
              value={p.sessionType}
              onChange={p.setSessionType}
              options={SESSION_TYPE_OPTIONS}
              className={SESSION_SELECT_CLS}
            />
          </div>
        </div>
        {(p.scheduleLoading || p.scheduleError || p.selectedEventName || p.selectedEventDateDisplay) && (
          <div className="mb-4 rounded-lg border border-steel-20 bg-wash px-4 py-3">
            <div className="font-alumni-sans text-[12px] uppercase tracking-[0.55em] text-slate">
              Selected event
            </div>
            {p.scheduleLoading ? (
              <div className="mt-2 font-alumni-sans text-[15px] text-lav">Loading calendar…</div>
            ) : p.scheduleError ? (
              <div className="mt-2 font-alumni-sans text-sm text-danger">
                ⚠ Couldn&apos;t load calendar: {p.scheduleError}
              </div>
            ) : (
              <>
                {p.selectedEventName && (
                  <div className="mt-1 font-alumni-sans text-[19px] font-semibold text-egg">
                    {p.selectedEventName}
                  </div>
                )}
                {p.selectedEventDateDisplay && (
                  <div className="mt-0.5 font-alumni-sans text-[16px] text-lav">
                    {p.selectedEventDateDisplay}
                  </div>
                )}
              </>
            )}
          </div>
        )}
        <div className="flex gap-3 items-center flex-wrap">
          <button
            type="button"
            onClick={() => void p.onLoadSession()}
            disabled={p.loading}
            className="border-none rounded-lg py-[10px] px-6 font-zen-dots text-[13px] text-white transition-all duration-200"
            style={{
              background: p.loading ? "var(--color-red-35)" : "var(--color-red)",
              cursor: p.loading ? "not-allowed" : "pointer",
            }}
          >
            {p.loading ? "Loading telemetry…" : "Load Session"}
          </button>
          {p.loadError && (
            <p className="font-alumni-sans text-sm text-danger">⚠ {p.loadError}</p>
          )}
        </div>
        {p.loading && (
          <p className="font-alumni-sans text-[13px] text-[rgba(153,161,175,0.7)] mt-3">
            {p.year === 2026 && p.roundNum === 5 && p.sessionType === "R"
              ? "Opening predictive preview (model lap times; minimal data download)."
              : p.isPredictiveSelection
                ? "This event is in the future — the backend may still download data or return an error if the session is not available yet."
                : "First load downloads from FastF1 — may take 30–120 seconds. Future loads use cache"}
          </p>
        )}
        <div className={BORDER} />
      </div>
    </div>
  );
}
