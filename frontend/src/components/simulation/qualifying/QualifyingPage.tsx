import { useMemo, useState } from "react";
import type { QualifyingSummary } from "@/lib/telemetry";
import { MONO_LABEL, PANEL_COPY } from "@/components/layout";
import { SIM_PANEL } from "@/components/simulation/shared/styles";

interface Props {
  summary: QualifyingSummary | null;
}

/* ==================== Qualifying Page ==================== */
export default function QualifyingPage({ summary }: Props) {
  const [selectedDriver, setSelectedDriver] = useState<string | null>(null);
  const [segment, setSegment] = useState<"Q1" | "Q2" | "Q3">("Q3");

  const segmentFrames = useMemo(() => {
    if (!summary || !selectedDriver) return [];
    return summary.telemetry[selectedDriver]?.segments?.[segment] ?? [];
  }, [summary, selectedDriver, segment]);

  if (!summary) {
    return (
      <div className={`${SIM_PANEL} p-6`}>
        <p className={PANEL_COPY}>No qualifying data loaded.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
      <div className={SIM_PANEL}>
        <h3 className={`${MONO_LABEL} border-b border-line px-5 py-3`}>Qualifying results</h3>
        <div className="flex flex-col gap-px bg-line max-h-[550px] overflow-auto">
          {summary.results.map((driver) => (
            <button
              key={driver.code}
              onClick={() => setSelectedDriver(driver.code)}
              className={`grid w-full grid-cols-[36px_48px_1fr] items-center gap-3 border-l-2 px-4 py-2.5 text-left cursor-pointer transition-colors duration-300 ${
                selectedDriver === driver.code
                  ? "border-l-red bg-carbon"
                  : "border-l-transparent bg-carbon-2 hover:bg-carbon"
              }`}
            >
              <span className="font-chakra-petch font-bold italic text-[15px] text-paper">P{driver.position}</span>
              <span className="font-chakra-petch font-bold italic uppercase text-[15px] text-paper">{driver.code}</span>
              <span className="truncate font-plex-mono text-[11px] uppercase tracking-[0.12em] text-mute">
                {driver.full_name}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className={`${SIM_PANEL} lg:col-span-2 p-5`}>
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className={MONO_LABEL}>Telemetry</h3>
          <select
            value={segment}
            onChange={(event) => setSegment(event.target.value as "Q1" | "Q2" | "Q3")}
            className="border border-line bg-carbon px-3 py-1.5 font-plex-mono text-[12px] uppercase text-paper outline-none"
          >
            <option>Q1</option>
            <option>Q2</option>
            <option>Q3</option>
          </select>
        </div>
        {!selectedDriver && <p className={PANEL_COPY}>Select a driver to view segment telemetry.</p>}
        {selectedDriver && (
          <div className="space-y-2">
            <p className="font-plex-mono text-[11px] uppercase tracking-[0.14em] text-paper">
              {selectedDriver} · {segment}
            </p>
            <p className="font-plex-mono text-[11px] uppercase tracking-[0.14em] text-mute">
              {segmentFrames.length} frames
            </p>
            <div className="h-72 overflow-auto border border-line bg-carbon p-3 text-[11px]">
              {segmentFrames.slice(0, 120).map((frame, idx) => (
                <div key={idx} className="font-plex-mono tabular-nums text-mute">
                  t={frame.t.toFixed(2)} | speed={Math.round(frame.telemetry.speed)} | gear=
                  {frame.telemetry.gear} | drs={frame.telemetry.drs}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
