"use client";

import { LivePanel, PanelEmpty } from "@/components/live/shared/LivePanel";
import { timeAgo } from "@/components/live/shared/format";
import type { PitStop } from "@/lib/api";

// Longer lane times are cars parked in the garage, not pit stops
const REAL_STOP_S = 60;

function average(values: (number | null)[]): number | null {
  const real = values.filter((v): v is number => v != null && v > 0 && v < REAL_STOP_S);
  return real.length ? real.reduce((a, b) => a + b, 0) / real.length : null;
}

/* ==================== Pit Stops ==================== */
export function PitStops({ stops, now, title, className = "" }: { stops: PitStop[]; now: number; title?: React.ReactNode; className?: string }) {
  const lane = average(stops.map((s) => s.lane_s));
  const stop = average(stops.map((s) => s.stop_s));

  return (
    <LivePanel
      title={title ?? "Pit stops"}
      className={className}
      bodyClassName="flex flex-col"
      aside={
        <span className="font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">{stops.length} stops</span>
      }
    >
      {/* ==================== Averages ==================== */}
      <div className="grid grid-cols-2 gap-px border-b border-line bg-line">
        {[
          { label: "Lane average", value: lane },
          { label: "Stop average", value: stop },
        ].map((a) => (
          <div key={a.label} className="bg-carbon-2 px-5 py-3">
            <p className="font-chakra-petch text-[26px] font-bold italic leading-none tabular-nums text-paper">
              {a.value != null ? `${a.value.toFixed(1)}s` : "—"}
            </p>
            <p className="mt-1.5 font-plex-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
              {a.label}
            </p>
          </div>
        ))}
      </div>

      {/* ==================== Stops ==================== */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {stops.length === 0 ? (
          <PanelEmpty>No pit stops yet</PanelEmpty>
        ) : (
          <div className="grid grid-cols-[3px_44px_minmax(0,1fr)_40px_56px_56px] items-center gap-x-3 px-5 font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">
            <span />
            <span className="py-2">Driver</span>
            <span />
            <span className="text-right">Lap</span>
            <span className="text-right">Lane</span>
            <span className="text-right">Stop</span>
            {stops.map((s, i) => (
              <div key={`${s.date}-${i}`} className="contents">
                <span className="h-6 w-[3px]" style={{ background: s.color }} />
                <span className="border-t border-line py-2.5 font-chakra-petch text-[15px] font-bold normal-case italic tracking-normal text-paper">
                  {s.driver}
                </span>
                <span className="truncate border-t border-line py-2.5 normal-case tracking-normal">
                  {timeAgo(s.date, now)}
                </span>
                <span className="border-t border-line py-2.5 text-right text-[12px] tabular-nums text-paper">
                  {s.lap ?? "—"}
                </span>
                <span className="border-t border-line py-2.5 text-right text-[12px] tabular-nums text-paper">
                  {s.lane_s != null ? `${s.lane_s.toFixed(1)}s` : "—"}
                </span>
                <span className="border-t border-line py-2.5 text-right text-[12px] tabular-nums text-paper">
                  {s.stop_s != null ? `${s.stop_s.toFixed(1)}s` : "—"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </LivePanel>
  );
}
