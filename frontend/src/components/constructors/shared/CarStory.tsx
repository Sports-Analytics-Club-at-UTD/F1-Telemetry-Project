"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { MONO_LABEL, PANEL_COPY } from "@/components/layout";
import { CAR_PARTS, type CarDemo, type CarPart, type Season, type TeamCar } from "@/data/constructors/carAnatomy";

const EASE = "cubic-bezier(0.16,1,0.3,1)";

/* ==================== Car Story ==================== */
export function CarStory({ part, index, team, car, color, carUrl, season, onSeason, onStep }: { part: CarPart; index: number; team: string; car: TeamCar; color: string; carUrl: string | null; season: Season; onSeason: (s: Season) => void; onStep: (by: number) => void }) {
  const story = (season === 2025 ? part.then : part.now)(team, car);
  const prev = CAR_PARTS[(index - 1 + CAR_PARTS.length) % CAR_PARTS.length];
  const next = CAR_PARTS[(index + 1) % CAR_PARTS.length];

  return (
    <>
      {/* ==================== Header ==================== */}
      <div className="relative px-7 pt-6">
        <div className="flex gap-1">
          {CAR_PARTS.map((p, i) => (
            <button
              key={p.id}
              type="button"
              title={p.label}
              aria-label={p.label}
              onClick={() => onStep(i - index)}
              className="group h-3 flex-1 cursor-pointer"
            >
              <span
                className="block h-[3px] transition-colors duration-300 group-hover:bg-paper/60"
                style={{ background: i === index ? color : i < index ? "#4a4a55" : "var(--color-line)" }}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-7 pb-6 pt-4 [&>*]:shrink-0">
        {/* ==================== Title + Season ==================== */}
        <div key={part.id} className="flex items-end justify-between gap-4 animate-fade-up motion-reduce:animate-none">
          <div className="min-w-0">
            <h3 className="font-chakra-petch text-[32px] font-bold uppercase italic leading-none text-paper">
              {part.label}
            </h3>
            <p className="mt-2.5 flex items-center gap-2.5 font-plex-mono text-[11px] uppercase tracking-[0.14em] text-mute">
              <span className="h-3 w-[3px]" style={{ background: color }} />
              {team}
            </p>
          </div>
          <div className="flex shrink-0 border border-line">
            {([2025, 2026] as Season[]).map((s) => {
              const disabled = s === 2025 && !car.prev;
              return (
                <button
                  key={s}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSeason(s)}
                  title={disabled ? `${team} did not race in 2025` : undefined}
                  className={`px-3.5 py-2 text-left cursor-pointer transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-35 ${
                    season === s ? "bg-paper text-carbon" : "text-mute hover:text-paper"
                  }`}
                >
                  <span className="block font-plex-mono text-[10px] font-semibold uppercase tracking-[0.16em]">
                    {s}
                  </span>
                  <span className="block font-chakra-petch text-[13px] font-bold uppercase italic leading-tight">
                    {s === 2025 ? (car.prev?.chassis ?? "—") : car.chassis}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ==================== Media ==================== */}
        <div className="overflow-hidden rounded-[8px] border border-line bg-carbon-2">
          <Media part={part} demo={part.demo} season={season} color={color} carUrl={carUrl} />
          <p
            key={`${part.id}-${season}-cap`}
            className="border-t border-line px-4 py-3 font-chakra-petch text-[14px] text-mute animate-fade-in motion-reduce:animate-none"
          >
            {story.caption}
          </p>
        </div>

        {/* ==================== Story ==================== */}
        <div key={`${part.id}-${season}`} className="flex flex-col gap-3 animate-fade-up motion-reduce:animate-none">
          {story.body.map((p) => (
            <p key={p} className={PANEL_COPY}>
              {p}
            </p>
          ))}
        </div>

        {/* ==================== Specs ==================== */}
        <div>
          <p className={`${MONO_LABEL} mb-2 flex gap-4`}>
            <span>Regulations</span>
            <span>Every team</span>
          </p>
          <div className="grid grid-cols-2 gap-px border border-line bg-line">
            {part.specs.map((s, k) => {
              const value = season === 2025 ? s.then : s.now;
              const other = season === 2025 ? s.now : s.then;
              return (
                <div
                  key={s.label}
                  className={`bg-carbon-2 px-4 py-3 ${part.specs.length % 2 && k === 0 ? "col-span-2" : ""}`}
                >
                  <p
                    key={value}
                    className="font-chakra-petch text-[22px] font-bold italic leading-none text-paper animate-fade-in motion-reduce:animate-none"
                  >
                    {value}
                  </p>
                  <p className="mt-1.5 font-chakra-petch text-[13px] leading-snug text-[#c8c8cf]">{s.label}</p>
                  <p className="mt-1 font-plex-mono text-[10px] uppercase leading-relaxed tracking-[0.1em] text-mute">
                    {other === value ? "Unchanged" : `${season === 2025 ? 2026 : 2025}: ${other}`}
                  </p>
                  {s.note && (
                    <p className="mt-0.5 font-plex-mono text-[10px] uppercase leading-relaxed tracking-[0.1em] text-mute">
                      {s.note}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex items-stretch border-t border-line">
        <StepButton dir={-1} label={prev.label} onClick={() => onStep(-1)} />
        <span className="w-px bg-line" />
        <StepButton dir={1} label={next.label} onClick={() => onStep(1)} />
      </div>
    </>
  );
}

/* ==================== Media ==================== */
function Media({ part, demo, season, color, carUrl }: { part: CarPart; demo?: CarDemo; season: Season; color: string; carUrl: string | null }) {
  return (
    <div className="relative h-[172px] dot-grid">
      {demo?.kind === "flap" && (
        <FlapDemo key={`${part.id}-${season}`} wing={demo.wing} season={season} color={color} />
      )}
      {demo?.kind === "bars" && <BarsDemo bars={demo.bars} season={season} color={color} />}
      {demo?.kind === "size" && <SizeDemo season={season} color={color} />}
      {demo?.kind === "tyre" && <TyreDemo season={season} color={color} />}
      {!demo && carUrl && <CloseUp part={part} carUrl={carUrl} />}
    </div>
  );
}

/* ==================== Close Up ==================== */
function CloseUp({ part, carUrl }: { part: CarPart; carUrl: string }) {
  const [x, y] = part.at;
  return (
    <div
      key={part.id}
      className="absolute inset-0 animate-fade-in motion-reduce:animate-none"
      style={{
        backgroundImage: `url(${carUrl})`,
        backgroundSize: "250% auto",
        backgroundRepeat: "no-repeat",
        backgroundPosition: `${x * 100}% ${y * 100}%`,
      }}
    >
      <div
        className="absolute h-[54px] w-[54px] rounded-full border-2 border-red"
        style={{ left: `calc(${x * 100}% - 27px)`, top: `calc(${y * 100}% - 27px)` }}
      />
      <div className="absolute inset-0 shadow-[inset_0_0_60px_rgba(0,0,0,0.85)]" />
    </div>
  );
}

/* ==================== Flap Demo ==================== */
function FlapDemo({ wing, season, color }: { wing: "front" | "rear"; season: Season; color: string }) {
  const moves = season === 2026 || wing === "rear";
  const [open, setOpen] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!moves || paused) return;
    const hold = season === 2025 ? (open ? 1400 : 2600) : 1800;
    const timer = setTimeout(() => setOpen((o) => !o), hold);
    return () => clearTimeout(timer);
  }, [open, paused, moves, season]);

  const mode =
    season === 2025
      ? wing === "front"
        ? "Fixed"
        : open
          ? "DRS open"
          : "DRS closed"
      : open
        ? "Straight mode"
        : "Corner mode";

  return (
    <>
      <svg viewBox="0 0 520 200" className="absolute inset-0 h-full w-full" aria-label={`${wing} wing: ${mode}`}>
        {[0, 1].map((set) => (
          <g
            key={set}
            style={{ opacity: (set === 1) === open ? 0.55 : 0, transition: "opacity 0.6s ease" }}
            stroke="var(--color-mute)"
            strokeWidth="1.2"
            fill="none"
            strokeDasharray="6 8"
            className="animate-[flow_1.2s_linear_infinite] motion-reduce:animate-none"
          >
            {[48, 78, 150, 176].map((y) => (
              <path
                key={y}
                d={
                  set === 1
                    ? `M 20 ${y} L 500 ${y - (y < 110 ? 4 : 2)}`
                    : `M 20 ${y} C 200 ${y} 320 ${y - 4} 400 ${y - (y < 110 ? 26 : 12)} S 480 ${y - (y < 110 ? 44 : 20)} 510 ${y - (y < 110 ? 50 : 24)}`
                }
              />
            ))}
          </g>
        ))}

        <path d="M 96 120 C 150 100 240 100 300 112 C 240 122 150 128 96 120 Z" fill={color} opacity="0.85" />
        <g
          style={{
            transformOrigin: "312px 106px",
            rotate: open ? "-6deg" : "-30deg",
            transition: `rotate 0.8s ${EASE}`,
          }}
        >
          <path d="M 312 106 C 340 94 390 92 428 98 C 390 106 340 112 312 106 Z" fill="var(--color-paper)" />
        </g>
      </svg>

      <div className="absolute left-4 top-3">
        <p key={mode} className="font-chakra-petch text-[18px] font-bold uppercase italic text-paper animate-fade-in">
          {mode}
        </p>
        <p className="font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">
          {(open ? ["Drag ▼", "Downforce ▼"] : ["Downforce ▲", "Drag ▲"]).map((t) => (
            <span key={t} className="mr-4">
              {t}
            </span>
          ))}
        </p>
      </div>
      {moves && (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="absolute right-3 top-3 flex items-center gap-1.5 border border-line bg-carbon/70 px-2.5 py-1.5 font-plex-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-mute cursor-pointer transition-colors duration-300 hover:text-paper"
        >
          {paused ? <Play size={11} /> : <Pause size={11} />}
          {paused ? "Play" : "Pause"}
        </button>
      )}
    </>
  );
}

/* ==================== Bars Demo ==================== */
function BarsDemo({ bars, season, color }: { bars: { label: string; then: number; now: number; unit: string }[]; season: Season; color: string }) {
  const max = Math.max(...bars.flatMap((b) => [b.then, b.now])) * 1.08;
  return (
    <div className="absolute inset-0 flex flex-col justify-center gap-6 px-6">
      {bars.map((b) => {
        const value = season === 2025 ? b.then : b.now;
        const other = season === 2025 ? b.now : b.then;
        return (
          <div key={b.label}>
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <span className="font-plex-mono text-[11px] uppercase tracking-[0.14em] text-mute">{b.label}</span>
              <span className="font-chakra-petch text-[24px] font-bold italic leading-none tabular-nums text-paper">
                {value}
                <span className="ml-1 text-[13px] text-mute">{b.unit}</span>
              </span>
            </div>
            <div className="relative h-[10px] bg-line">
              <div
                className="absolute inset-y-0 left-0"
                style={{ width: `${(value / max) * 100}%`, background: color, transition: `width 0.9s ${EASE}` }}
              />
              <div
                className="absolute -top-1 -bottom-1 w-px bg-paper/60"
                style={{ left: `${(other / max) * 100}%`, transition: `left 0.9s ${EASE}` }}
              />
            </div>
          </div>
        );
      })}
      <p className="font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">
        Tick = {season === 2025 ? 2026 : 2025}
      </p>
    </div>
  );
}

/* ==================== Size Demo ==================== */
// Top-down footprint; the dashed outline is the other season
function SizeDemo({ season, color }: { season: Season; color: string }) {
  const scale = (s: Season) => (s === 2025 ? "1 1" : `${3400 / 3600} ${1900 / 2000}`);
  const other: Season = season === 2025 ? 2026 : 2025;
  const body = (
    <>
      <rect x="62" y="86" width="22" height="28" rx="2" />
      <path d="M 84 92 L 170 84 L 330 80 L 400 90 L 420 100 L 400 110 L 330 120 L 170 116 L 84 108 Z" />
      <rect x="392" y="62" width="18" height="76" rx="2" />
      <rect x="108" y="42" width="56" height="30" rx="5" />
      <rect x="108" y="128" width="56" height="30" rx="5" />
      <rect x="340" y="48" width="48" height="26" rx="5" />
      <rect x="340" y="126" width="48" height="26" rx="5" />
    </>
  );
  return (
    <>
      <svg viewBox="0 0 520 200" className="absolute inset-0 h-full w-full" aria-label={`${season} car footprint`}>
        <g transform="translate(20 0)">
          <g
            fill="none"
            stroke="var(--color-mute)"
            strokeDasharray="4 5"
            strokeWidth="1.2"
            style={{ transformOrigin: "240px 100px", scale: scale(other), transition: `scale 0.9s ${EASE}` }}
          >
            {body}
          </g>
          <g
            fill={color}
            fillOpacity="0.28"
            stroke={color}
            strokeWidth="1.6"
            style={{ transformOrigin: "240px 100px", scale: scale(season), transition: `scale 0.9s ${EASE}` }}
          >
            {body}
          </g>
        </g>
      </svg>
      <div className="absolute bottom-3 left-4 flex gap-6 font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">
        <span>
          Wheelbase <span className="text-paper">{season === 2025 ? "3,600" : "3,400"} mm</span>
        </span>
        <span>
          Width <span className="text-paper">{season === 2025 ? "2,000" : "1,900"} mm</span>
        </span>
        <span>Dashed = {other}</span>
      </div>
    </>
  );
}

/* ==================== Tyre Demo ==================== */
// Tread width front and rear, drawn to scale against the other season
function TyreDemo({ season, color }: { season: Season; color: string }) {
  const widths = { 2025: { front: 305, rear: 405 }, 2026: { front: 280, rear: 375 } } as const;
  const other: Season = season === 2025 ? 2026 : 2025;
  const px = (mm: number) => mm * 0.42;
  return (
    <>
      <svg viewBox="0 0 520 200" className="absolute inset-0 h-full w-full" aria-label={`${season} tyre widths`}>
        {(["front", "rear"] as const).map((axle, i) => {
          const cx = i === 0 ? 150 : 370;
          const w = px(widths[season][axle]);
          const wo = px(widths[other][axle]);
          return (
            <g key={axle}>
              <rect
                x={cx - wo / 2}
                y={36}
                width={wo}
                height={124}
                rx={14}
                fill="none"
                stroke="var(--color-mute)"
                strokeDasharray="4 5"
              />
              <rect
                x={cx - w / 2}
                y={36}
                width={w}
                height={124}
                rx={14}
                fill="#15151a"
                stroke={color}
                strokeWidth="1.6"
                style={{ transition: `x 0.9s ${EASE}, width 0.9s ${EASE}` }}
              />
              {[-0.25, 0.25].map((f) => (
                <line key={f} x1={cx + f * w} x2={cx + f * w} y1={44} y2={152} stroke="#2a2a32" strokeWidth="3" />
              ))}
              <text
                x={cx}
                y={182}
                textAnchor="middle"
                className="fill-paper font-plex-mono text-[12px] uppercase tracking-[0.12em]"
              >
                {axle} {widths[season][axle]} mm
              </text>
            </g>
          );
        })}
      </svg>
      <p className="absolute left-4 top-3 font-plex-mono text-[10px] uppercase tracking-[0.14em] text-mute">
        Dashed = {other}
      </p>
    </>
  );
}

/* ==================== Step Button ==================== */
function StepButton({ dir, label, onClick }: { dir: 1 | -1; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex flex-1 items-center gap-3 px-7 py-4 cursor-pointer transition-colors duration-300 hover:bg-white/[0.03] ${
        dir === 1 ? "flex-row-reverse text-right" : ""
      }`}
    >
      <span
        className="text-mute transition-[color,translate] duration-300 group-hover:text-paper group-hover:[translate:var(--nudge)_0]"
        style={{ ["--nudge" as string]: `${dir * 3}px` }}
      >
        {dir === 1 ? <ArrowRight size={15} /> : <ArrowLeft size={15} />}
      </span>
      <span className="min-w-0">
        <span className={`${MONO_LABEL} block text-[10px]`}>{dir === 1 ? "Next" : "Previous"}</span>
        <span className="block truncate font-chakra-petch text-[15px] font-bold uppercase italic text-paper">
          {label}
        </span>
      </span>
    </button>
  );
}
