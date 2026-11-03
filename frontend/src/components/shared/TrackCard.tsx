
import { useState } from "react";

/* ==================== Types ==================== */
type Difficulty = "High" | "Medium" | "Low";

interface Corner {
  num: number;
  name: string;
  type: string;
  apexSpeed: string;
  difficulty: Difficulty;
}

interface WeatherEntry {
  session: string;
  icon: string;
  temp: string;
}

interface Circuit {
  id: string;
  name: string;
  fullName: string;
  country: string;
  flag: string;
  nextRace: string;
  length: string;
  turns: number;
  lapRecord: string;
  lapRecordHolder: string;
  drsZones: number;
  grip: number;
  trackTemp: number;
  rubberBuildup: "High" | "Medium" | "Low";
  overtakingDifficulty: Difficulty;
  tyreWear: "High" | "Medium" | "Low";
  fuelLoad: "High" | "Medium" | "Low";
  corners: Corner[];
  weather: WeatherEntry[];
  description: string;
  lapRecordYear: number;
}

/* ==================== Circuit Image Map ==================== */
const CIRCUIT_IMAGES: Record<string, string> = {
  australia: "/images/circuits/australia.png",
  bahrain: "/images/circuits/bahrain.png",
  jeddah: "/images/circuits/jeddah.png",
  japan: "/images/circuits/japan.png",
  china: "/images/circuits/china.png",
  miami: "/images/circuits/miami.png",
  imola: "/images/circuits/imola.png",
  monaco: "/images/circuits/monaco.png",
  spain: "/images/circuits/spain.png",
  canada: "/images/circuits/canada.png",
  austria: "/images/circuits/austria.png",
  silverstone: "/images/circuits/silverstone.png",
  hungary: "/images/circuits/hungary.png",
  spa: "/images/circuits/spa.png",
  zandvoort: "/images/circuits/zandvoort.png",
  monza: "/images/circuits/monza.png",
  baku: "/images/circuits/baku.png",
  singapore: "/images/circuits/singapore.png",
  austin: "/images/circuits/austin.png",
  mexico: "/images/circuits/mexico.png",
  interlagos: "/images/circuits/interlagos.png",
  lasvegas: "/images/circuits/lasvegas.png",
  qatar: "/images/circuits/qatar.png",
  abudhabi: "/images/circuits/abudhabi.png",
};

/* ==================== Track Card ==================== */
function TrackCard({
  circuit: c,
  selected,
  onClick,
}: {
  circuit: Circuit;
  selected: boolean;
  onClick: () => void;
}) {
  const [hov, setHov] = useState(false);
  const img = CIRCUIT_IMAGES[c.id];

  const words = c.name.split(" ");
  const line1 = words[0];
  const line2 = words.slice(1).join(" ") || "Grand Prix";

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      className="relative rounded-xl cursor-pointer overflow-hidden transition-all duration-200"
      style={{
        background: "var(--color-card)",
        border: `1px solid ${
          selected
            ? "var(--color-red)"
            : hov
              ? "var(--color-steel-35)"
              : "var(--color-steel-12)"
        }`,
        transform: selected ? "translateY(-4px)" : hov ? "translateY(-2px)" : "none",
        boxShadow: selected
          ? "0 12px 32px var(--color-red-35)"
          : hov
            ? "0 4px 16px var(--color-steel-12)"
            : "none",
      }}
    >
      {/* ==================== Top Colour Stripe ==================== */}
      <div
        className="h-[5px] w-full"
        style={{ background: selected ? "var(--color-red)" : "var(--color-red-35)" }}
      />

      {/* ==================== Circuit Image ==================== */}
      {img && (
        <img
          src={img}
          alt={c.name}
          className="w-full object-cover block"
          style={{ aspectRatio: "16/9", background: "#0d1013" }}
          onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = "none")}
        />
      )}

      {/* ==================== Card Footer ==================== */}
      <div className="p-3 pb-4">
        {/* ==================== Country Flag ==================== */}
        <div className="flex justify-between items-center mb-1.5">
          <span
            className="font-alumni-sans text-[11px] uppercase tracking-wider"
            style={{ color: selected ? "var(--color-red)" : "var(--color-slate)" }}
          >
            {c.country}
          </span>
          <span className="text-base">{c.flag}</span>
        </div>

        {/* ==================== Name ==================== */}
        <p className="font-alumni-sans font-bold text-white text-[18px] leading-tight">{line1}</p>
        <p
          className="font-alumni-sans font-bold text-[18px] leading-tight"
          style={{ color: selected ? "var(--color-red)" : "white" }}
        >
          {line2}
        </p>

        {/* ==================== Lap Record Pill Mirrors ELO Pill ==================== */}
        <div
          className="mt-3 flex justify-between items-center rounded-md px-2 py-1.5"
          style={{
            background: selected ? "var(--color-red-10)" : "var(--color-steel-08)",
            border: `1px solid ${selected ? "var(--color-red-35)" : "var(--color-steel-15)"}`,
          }}
        >
          <span className="font-alumni-sans text-[10px] text-slate uppercase tracking-wide">
            Lap record
          </span>
          <span
            className="font-zen-dots text-[11px]"
            style={{ color: selected ? "var(--color-red)" : "var(--color-lav)" }}
          >
            {c.lapRecord}
          </span>
        </div>
      </div>

      {/* ==================== Selected Diamond Pointer Identical To Driver ==================== */}
      {selected && (
        <div
          className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 rotate-45 bg-red"
          style={{ boxShadow: "0 0 10px var(--color-red)" }}
        />
      )}
    </div>
  );
}

/* ==================== Tracks Grid ==================== */
export default function TracksGrid({
  circuits,
  selectedId,
  onSelect,
}: {
  circuits: Circuit[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
      {circuits.map((c) => (
        <TrackCard
          key={c.id}
          circuit={c}
          selected={selectedId === c.id}
          onClick={() => onSelect(c.id)}
        />
      ))}
    </div>
  );
}
