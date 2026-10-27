import { Crosshair, X } from "lucide-react";
import { MONO_LABEL } from "@/components/layout";
import { DRIVERS } from "@/data/drivers/drivers";
import { compoundLetter } from "@/lib/tyreIcons";
import type { DriverTelemetry } from "@/lib/telemetry";
import { intervalLabel, leaderGapLabel, type Row } from "./standings";
import { TYRE_COLORS } from "./TimingTower";

const COMPOUND_NAME: Record<string, string> = { S: "Soft", M: "Medium", H: "Hard", I: "Inter", W: "Wet" };
const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== Driver Panel ==================== */
export function DriverPanel({ code, rows, predictive, follow, onFollow, onClose, className = "", style } : { code: string; rows: Row[]; predictive: boolean; follow: boolean; onFollow: () => void; onClose: () => void; className?: string; style?: React.CSSProperties }) {
  const index = rows.findIndex(([c]) => c === code);
  if (index < 0) return null;
  const d: DriverTelemetry = rows[index][1];
  const abbrev = d.abbrev ?? code;
  const name = DRIVERS.find((x) => x.short === abbrev)?.name ?? abbrev;
  const color = d.color || "#9b9ba4";
  const throttle = Math.max(0, Math.min(100, d.throttle ?? 0));
  const brake = Math.max(0, Math.min(100, (d.brake ?? 0) <= 1 ? (d.brake ?? 0) * 100 : (d.brake ?? 0)));
  const letter = compoundLetter(d.compound, d.tyre);
  const grid = typeof d.grid_position === "number" && d.grid_position < 99 ? d.grid_position : null;
  const gained = grid != null ? grid - (index + 1) : null;
  const drsOpen = (d.drs ?? 0) >= 10;

  const stats: { label: string; value: string; tone?: string }[] = [
    { label: "Lap", value: String(d.lap ?? "—") },
    { label: "Interval", value: index === 0 ? "Leader" : intervalLabel(rows, index, predictive) },
    { label: "Gap to leader", value: index === 0 ? "—" : leaderGapLabel(rows, index, predictive) },
    {
      label: "Grid",
      value: grid != null ? `P${grid}${gained ? ` · ${gained > 0 ? "▲" : "▼"}${Math.abs(gained)}` : ""}` : "—",
      tone: gained && gained > 0 ? "text-[#22c55e]" : gained && gained < 0 ? "text-red" : undefined,
    },
    { label: "Tyre", value: COMPOUND_NAME[letter] ?? "—" },
    { label: "Pit stops", value: String(d.pit_stops ?? 0) },
  ];

  return (
    <div
      className={`overflow-hidden animate-fade-up motion-reduce:animate-none ${className}`}
      style={style}
    >
      <div className="h-[3px]" style={{ background: color }} />
      <div className="flex items-start justify-between gap-3 px-5 pt-4">
        <div className="min-w-0">
          <p className="font-chakra-petch text-[40px] font-bold italic leading-none text-paper">P{index + 1}</p>
          <p className="mt-2 font-chakra-petch text-[18px] font-bold uppercase italic leading-tight text-paper">
            {name}
          </p>
          <p className="mt-0.5 truncate font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">
            {d.team ?? "—"}
          </p>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={onFollow}
            title={follow ? "Stop following" : "Follow this car"}
            aria-pressed={follow}
            className={`flex h-8 items-center gap-1.5 border px-2.5 font-plex-mono text-[10px] font-semibold uppercase tracking-[0.12em] cursor-pointer transition-colors duration-300 ${
              follow
                ? "border-paper bg-paper text-carbon"
                : "border-line text-mute hover:border-line-2 hover:text-paper"
            }`}
          >
            <Crosshair size={13} strokeWidth={2} />
            Follow
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center border border-line text-mute cursor-pointer transition-colors duration-300 hover:border-line-2 hover:text-paper"
          >
            <X size={14} strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* ==================== Speed + Gear ==================== */}
      <div className="mt-4 grid grid-cols-[1fr_auto] items-end gap-3 px-5">
        <div>
          <p className={MONO_LABEL}>Speed</p>
          <p className="mt-1 font-chakra-petch text-[44px] font-bold italic leading-none tabular-nums text-paper">
            {Math.round(d.speed ?? 0)}
            <span className="ml-1.5 font-plex-mono text-[12px] not-italic text-mute">km/h</span>
          </p>
        </div>
        <div className="flex items-end gap-2">
          {drsOpen && (
            <span className="mb-1 bg-[#22c55e] px-1.5 py-0.5 font-plex-mono text-[10px] font-bold text-carbon">
              DRS
            </span>
          )}
          <div className="flex h-[52px] w-[52px] flex-col items-center justify-center border border-line">
            <span className="font-plex-mono text-[9px] uppercase tracking-[0.14em] text-mute">Gear</span>
            <span className="font-chakra-petch text-[24px] font-bold italic leading-none text-paper">
              {d.gear ? d.gear : "N"}
            </span>
          </div>
        </div>
      </div>

      {/* ==================== Pedals ==================== */}
      <div className="mt-4 flex flex-col gap-2.5 px-5">
        {[
          { label: "Throttle", value: throttle, color: "#22c55e" },
          { label: "Brake", value: brake, color: "#D82B0D" },
        ].map((b) => (
          <div key={b.label}>
            <div className="mb-1 flex justify-between font-plex-mono text-[10px] uppercase tracking-[0.14em]">
              <span className="text-mute">{b.label}</span>
              <span className="tabular-nums text-paper">{Math.round(b.value)}%</span>
            </div>
            <div className="h-[5px] bg-line">
              <div
                className="h-full"
                style={{ width: `${b.value}%`, background: b.color, transition: `width 0.15s ${EASE}` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* ==================== Race Read-out ==================== */}
      <div className="mt-4 grid grid-cols-2 gap-px border-t border-line bg-line">
        {stats.map((s) => (
          <div key={s.label} className="bg-carbon-2/90 px-5 py-2.5">
            <p className="font-plex-mono text-[9px] uppercase tracking-[0.16em] text-mute">{s.label}</p>
            <p
              className={`mt-0.5 flex items-center gap-1.5 font-chakra-petch text-[15px] font-bold uppercase tabular-nums ${s.tone ?? "text-paper"}`}
            >
              {s.label === "Tyre" && letter !== "–" && (
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: TYRE_COLORS[letter] }} />
              )}
              {s.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
