"use client";

import { MONO_LABEL } from "@/components/layout";
import TyreIcon from "@/components/simulation/replay/TyreIcon";
import type { LiveDriver } from "@/lib/api";

const MAX_RPM = 13_000;

/* ==================== Minisector Colours ==================== */
// OpenF1 segment status codes, coloured the way the broadcast timing screens show them
const SEGMENT: Record<number, { color: string; label: string }> = {
  2051: { color: "#a855f7", label: "Fastest overall" },
  2049: { color: "#22c55e", label: "Personal best" },
  2048: { color: "#eab308", label: "Slower" },
  2064: { color: "#3b82f6", label: "Pit lane" },
};

/* ==================== Format Lap ==================== */
export function formatLap(seconds?: number | null): string {
  if (seconds == null || !Number.isFinite(seconds)) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m > 0 ? `${m}:${s.toFixed(3).padStart(6, "0")}` : s.toFixed(3);
}

/* ==================== Driver Telemetry ==================== */
export function DriverTelemetry({ driver, name }: { driver: Omit<LiveDriver, "samples">; name: string }) {
  const brake = driver.brake > 1 ? driver.brake : driver.brake * 100;

  return (
    <div
      className="rounded-[10px] overflow-hidden border bg-carbon-2 animate-fade-in motion-reduce:animate-none"
      style={{ borderColor: `color-mix(in srgb,${driver.color} 40%,var(--color-line))` }}
    >
      {/* ==================== Header ==================== */}
      <div
        className="flex items-center justify-between gap-6 border-b border-line px-6 py-4"
        style={{
          background: `linear-gradient(90deg,color-mix(in srgb,${driver.color} 16%,var(--color-carbon-2)) 0%,var(--color-carbon-2) 60%)`,
        }}
      >
        <div className="flex items-center gap-4 min-w-0">
          <span className="h-10 w-[3px]" style={{ background: driver.color }} />
          <div className="min-w-0">
            <p className="font-chakra-petch font-bold italic uppercase text-[28px] leading-none text-paper truncate">
              {name}
            </p>
            <p className="mt-1 font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
              P{driver.position ?? "—"} · #{driver.driver_number} · {driver.team}
            </p>
          </div>
        </div>
        <span className="font-plex-mono text-[11px] uppercase tracking-[0.18em] text-mute">Lap {driver.lap}</span>
      </div>

      <div className="grid grid-cols-4 gap-px bg-line">
        {/* ==================== Speed + Gear ==================== */}
        <div className="bg-carbon-2 p-5">
          <h4 className={`${MONO_LABEL} mb-2`}>Speed</h4>
          <p className="font-chakra-petch font-bold italic text-[48px] leading-none text-paper tabular-nums">
            {Math.round(driver.speed)}
            <span className="ml-1.5 font-plex-mono not-italic font-normal text-[12px] text-mute">KM/H</span>
          </p>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <p className="font-plex-mono text-[10px] uppercase tracking-[0.18em] text-mute">Gear</p>
              <p className="font-chakra-petch font-bold italic text-[32px] leading-none text-paper">
                {driver.gear === 0 ? "N" : driver.gear}
              </p>
            </div>
            <div className="text-right">
              <p className="font-plex-mono text-[10px] uppercase tracking-[0.18em] text-mute">RPM</p>
              <p className="font-plex-mono text-[15px] text-paper tabular-nums">
                {Math.round(driver.rpm).toLocaleString()}
              </p>
            </div>
          </div>
          <Bar
            value={driver.rpm / MAX_RPM}
            color={driver.rpm > MAX_RPM * 0.85 ? "var(--color-red)" : "var(--color-paper)"}
          />
        </div>

        {/* ==================== Pedals ==================== */}
        <div className="bg-carbon-2 p-5 flex flex-col gap-4">
          <h4 className={MONO_LABEL}>Inputs</h4>
          <Pedal label="Throttle" value={driver.throttle} color="#22c55e" />
          <Pedal label="Brake" value={brake} color="var(--color-red)" />
          <div className="mt-auto flex items-center justify-between border-t border-line pt-3">
            <span className="font-plex-mono text-[10px] uppercase tracking-[0.18em] text-mute">DRS</span>
            <span
              className={`font-plex-mono text-[12px] font-semibold uppercase tracking-[0.18em] ${driver.drs >= 10 ? "text-[#a855f7]" : "text-mute"}`}
            >
              {driver.drs >= 10 ? "Open" : "Closed"}
            </span>
          </div>
        </div>

        {/* ==================== Laps + Tyre ==================== */}
        <div className="bg-carbon-2 p-5 flex flex-col gap-3">
          <h4 className={MONO_LABEL}>Laps</h4>
          <Row label="Last lap" value={formatLap(driver.last_lap_s)} />
          <Row label="Best lap" value={formatLap(driver.best_lap_s)} />
          <div className="mt-auto flex items-center justify-between border-t border-line pt-3">
            <span className="font-plex-mono text-[10px] uppercase tracking-[0.18em] text-mute">Tyre</span>
            <span className="flex items-center gap-2 font-plex-mono text-[12px] uppercase text-paper">
              <TyreIcon compound={driver.compound ?? undefined} tyre={null} size="sm" />
              {driver.compound ?? "—"}
              {driver.tyre != null && <span className="text-mute">· {driver.tyre} laps</span>}
            </span>
          </div>
        </div>

        {/* ==================== Sectors ==================== */}
        <div className="bg-carbon-2 p-5 flex flex-col gap-3">
          <h4 className={MONO_LABEL}>Sectors · last lap</h4>
          {driver.sectors_s.map((sec, i) => (
            <Row key={i} label={`Sector ${i + 1}`} value={formatLap(sec)} />
          ))}
        </div>
      </div>

      {/* ==================== Minisectors ==================== */}
      <div className="border-t border-line px-6 py-4">
        <div className="mb-3 flex items-center justify-between gap-6">
          <h4 className={MONO_LABEL}>Minisectors · last lap</h4>
          <span className="flex items-center gap-4">
            {Object.values(SEGMENT).map((s) => (
              <span
                key={s.label}
                className="flex items-center gap-1.5 font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute"
              >
                <span className="h-2 w-3" style={{ background: s.color }} />
                {s.label}
              </span>
            ))}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {driver.minisectors.map((segments, i) => (
            <div key={i}>
              <div className="flex gap-[3px]">
                {(segments.length ? segments : Array(6).fill(null)).map((code, j) => (
                  <span
                    key={j}
                    className="h-3 flex-1"
                    style={{
                      background: (code != null && SEGMENT[code]?.color) || "var(--color-line-2)",
                      transition: "background 0.4s ease",
                    }}
                  />
                ))}
              </div>
              <p className="mt-1.5 font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">Sector {i + 1}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ==================== Parts ==================== */
function Bar({ value, color }: { value: number; color: string }) {
  return (
    <div className="mt-3 h-[3px] w-full bg-line overflow-hidden">
      <div
        className="h-full"
        style={{
          width: `${Math.max(0, Math.min(1, value)) * 100}%`,
          background: color,
          transition: "width 0.25s linear",
        }}
      />
    </div>
  );
}

function Pedal({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="font-plex-mono text-[10px] uppercase tracking-[0.18em] text-mute">{label}</span>
        <span className="font-plex-mono text-[12px] text-paper tabular-nums">{Math.round(value)}%</span>
      </div>
      <Bar value={value / 100} color={color} />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="font-plex-mono text-[10px] uppercase tracking-[0.18em] text-mute">{label}</span>
      <span className="font-plex-mono text-[15px] text-paper tabular-nums">{value}</span>
    </div>
  );
}
