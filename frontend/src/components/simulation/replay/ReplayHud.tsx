import type { FastestLap, TelemetryFrame } from "@/lib/telemetry";
import { formatLapTime } from "./standings";

const FL_PURPLE = "#a855f7";

/* ==================== Flag ==================== */
function flag(message: string | undefined): { label: string; bg: string; fg: string } {
  const m = (message ?? "").trim();
  if (!m || m === "AllClear") return { label: "Green", bg: "#16a34a", fg: "#08080a" };
  if (/vsc/i.test(m)) return { label: "VSC", bg: "#ea580c", fg: "#f5f5f3" };
  if (/red/i.test(m)) return { label: "Red flag", bg: "#D82B0D", fg: "#f5f5f3" };
  if (/yellow/i.test(m)) return { label: "Yellow", bg: "#eab308", fg: "#08080a" };
  if (/safety/i.test(m) || /^sc$/i.test(m)) return { label: "Safety car", bg: "#f59e0b", fg: "#08080a" };
  return { label: m.slice(0, 14), bg: "#33333d", fg: "#f5f5f3" };
}

/* ==================== Compass ==================== */
// Wind direction as degrees plus the nearest of 16 compass points, e.g. 33° NNE
const POINTS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
function compass(deg: number | undefined): string | null {
  if (typeof deg !== "number" || !Number.isFinite(deg)) return null;
  const d = ((deg % 360) + 360) % 360;
  return `${Math.round(d)}° ${POINTS[Math.round(d / 22.5) % 16]}`;
}

const Chip = ({ label, value }: { label: string; value: string }) => (
  <span className="flex items-baseline gap-1.5 whitespace-nowrap">
    <span className="font-plex-mono text-[9px] uppercase tracking-[0.16em] text-mute">{label}</span>
    <span className="font-plex-mono text-[11px] tabular-nums text-paper">{value}</span>
  </span>
);

/* ==================== Replay Hud ==================== */
export function ReplayHud({ frame, fastestLap, className = "" } : { frame: TelemetryFrame | null; fastestLap?: FastestLap; className?: string }) {
  const f = flag(frame?.track_status?.message);
  const w = frame?.weather;
  const num = (v: number | undefined, unit: string, dp = 0) =>
    typeof v === "number" && Number.isFinite(v) ? `${v.toFixed(dp)}${unit}` : null;
  const weather = [
    { label: "Air", value: num(w?.air_temp, "°") },
    { label: "Track", value: num(w?.track_temp, "°") },
    { label: "Hum", value: num(w?.humidity, "%") },
    { label: "Pres", value: num(w?.pressure, " hPa") },
    { label: "Wind", value: num(w?.wind_speed, " m/s", 1) },
    { label: "Dir", value: compass(w?.wind_direction) },
  ].filter((c): c is { label: string; value: string } => c.value != null);

  return (
    <div className={`pointer-events-none flex items-start justify-end gap-3 ${className}`}>
      {fastestLap && (
        <div
          key={`${fastestLap.abbrev}-${fastestLap.time_seconds}`}
          className="pointer-events-auto flex items-center gap-3 overflow-hidden rounded-[10px] bg-carbon/80 py-2.5 pl-0 pr-4 backdrop-blur-md animate-fade-in motion-reduce:animate-none"
        >
          <span className="h-6 w-[3px]" style={{ background: FL_PURPLE }} />
          <span className="font-plex-mono text-[9px] uppercase tracking-[0.16em] text-mute">Fastest lap</span>
          <span className="font-chakra-petch text-[15px] font-bold uppercase leading-none text-paper">
            {fastestLap.abbrev}
          </span>
          <span className="font-plex-mono text-[12px] tabular-nums" style={{ color: FL_PURPLE }}>
            {formatLapTime(fastestLap.time_seconds ?? 0)}
          </span>
          {fastestLap.lap ? (
            <span className="font-plex-mono text-[10px] uppercase tracking-[0.12em] text-mute">L{fastestLap.lap}</span>
          ) : null}
        </div>
      )}
      <div className="pointer-events-auto flex items-center gap-4 rounded-[10px] bg-carbon/80 px-4 py-2.5 backdrop-blur-md">
        <span
          className="px-2 py-1 font-plex-mono text-[10px] font-bold uppercase tracking-[0.14em]"
          style={{ background: f.bg, color: f.fg }}
        >
          {f.label}
        </span>
        {weather.map((c) => (
          <Chip key={c.label} label={c.label} value={c.value} />
        ))}
        {w?.rain_state && <Chip label="Surface" value={String(w.rain_state)} />}
      </div>
    </div>
  );
}
