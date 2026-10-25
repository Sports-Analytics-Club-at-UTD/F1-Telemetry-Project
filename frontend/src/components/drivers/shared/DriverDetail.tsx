"use client";

import { Fragment } from "react";
import { X } from "lucide-react";
import { getMomentAsset, personaBackdrop } from "@/components/drivers/shared/assets";
import { DriverPortrait } from "@/components/drivers/shared/DriverPortrait";
import { DRIVERS as ELO_ROWS } from "@/data/elo/drivers";
import type { Driver, Series, Stat } from "@/data/drivers/types";

const LABEL = "font-plex-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-mute";
const COPY = "font-chakra-petch text-[15px] leading-[1.65] text-[#c8c8cf]";
const CELL = "bg-carbon-2 p-6 flex flex-col gap-4";

/* ==================== Driver Detail ==================== */
export function DriverDetail({ driver, series, onClose }: { driver: Driver; series: Series; onClose: () => void }) {
  return (
    <div
      key={driver.id}
      className="rounded-[10px] overflow-hidden border bg-carbon-2 animate-fade-in motion-reduce:animate-none"
      style={{ borderColor: `color-mix(in srgb,${driver.color} 35%,var(--color-line))` }}
    >
      {/* ==================== Header ==================== */}
      <div
        className="relative flex items-center justify-between gap-6 px-6 py-5 border-b border-line"
        style={{
          background: `linear-gradient(90deg,color-mix(in srgb,${driver.color} 16%,var(--color-carbon-2)) 0%,var(--color-carbon-2) 62%)`,
        }}
      >
        <div className="absolute inset-0 film-grain opacity-[0.05] mix-blend-overlay pointer-events-none" />
        <div className="relative flex items-center gap-5 min-w-0">
          <div
            className="w-[72px] h-[96px] rounded-[6px] overflow-hidden shrink-0 border border-line"
            style={{ background: personaBackdrop(driver.color) }}
          >
            <DriverPortrait driver={driver} series={series} className="w-full h-full" />
          </div>
          <div className="min-w-0">
            <h2 className="font-chakra-petch font-bold italic uppercase text-[40px] leading-[0.95] tracking-[-0.015em] text-paper truncate">
              {driver.name}
            </h2>
            <p className="mt-2 font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
              {driver.nationality}
              {driver.backer && <> · Supported by {driver.backer}</>}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="relative w-9 h-9 shrink-0 flex items-center justify-center border border-line text-mute cursor-pointer transition-colors duration-300 hover:text-paper hover:border-line-2"
        >
          <X size={16} strokeWidth={1.75} />
        </button>
      </div>

      {/* ==================== Body ==================== */}
      <div className="grid grid-cols-3 gap-px bg-line">
        {/* ==================== Bio + Season + Career ==================== */}
        <div className={`${CELL} gap-6`}>
          <div>
            <h3 className={`${LABEL} mb-3`}>Biography</h3>
            <p className={COPY}>{driver.bio}</p>
          </div>
          <StatGrid title="2026 Season" stats={driver.season} />
          <StatGrid
            title={series === "f1" ? "Career" : "F1 Academy Career"}
            stats={driver.career}
          />
        </div>

        <ResultsPanel driver={driver} series={series} />
        <ChampionshipPanel driver={driver} series={series} />

        {/* ==================== F1 Second Row ==================== */}
        {driver.eloRating !== undefined && (
          <EloPanel driver={driver} eloRating={driver.eloRating} />
        )}
        {driver.moment && (
          <>
            <MomentImage driver={driver} year={driver.moment.year} />
            <MomentStory driver={driver} caption={driver.moment.caption} />
          </>
        )}
      </div>
    </div>
  );
}

/* ==================== Stat Grid ==================== */
function StatGrid({ title, stats }: { title: string; stats: Stat[] }) {
  return (
    <div>
      <h3 className={`${LABEL} mb-3`}>{title}</h3>
      <div className="grid grid-cols-2 gap-px bg-line border border-line">
        {stats.map((s) => (
          <div key={s.label} className="bg-carbon px-4 py-3">
            <p className="font-plex-mono text-[10px] uppercase tracking-[0.18em] text-mute">
              {s.label}
            </p>
            <p className="mt-1 font-chakra-petch font-bold italic text-[26px] leading-none text-paper">
              {s.value}
            </p>
            {s.note && (
              <p className="mt-1.5 font-plex-mono text-[10px] uppercase tracking-[0.12em] leading-snug text-mute">
                {s.note}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== Points Chart ==================== */
function ResultsPanel({ driver, series }: { driver: Driver; series: Series }) {
  const results = driver.results;
  const max = Math.max(25, ...results.map((r) => r.points ?? 0));
  const run = results.filter(
    (r): r is (typeof results)[number] & { points: number } => r.points !== null,
  );
  const best = run.reduce((a, b) => (b.points > a.points ? b : a), run[0]);
  const summary: Stat[] = [
    { label: "Best Round", value: best ? `${best.points} PTS` : "–", note: best?.name },
    {
      label: "Average",
      value: run.length ? (run.reduce((n, r) => n + r.points, 0) / run.length).toFixed(1) : "–",
    },
    { label: "Scoring", value: `${run.filter((r) => r.points > 0).length} / ${run.length}` },
    { label: series === "f1" ? "Rounds" : "Races", value: `${run.length} / ${results.length}` },
  ];

  return (
    <div className={CELL}>
      {/* Each phrase stays whole so a wrap never splits "RG reverse grid" */}
      <h3 className={LABEL}>
        {(series === "f1"
          ? ["Points per Grand Prix weekend"]
          : ["Points per race", "RG reverse grid", "FR feature", "OR opening"]
        ).map((part, i) => (
          <Fragment key={part}>
            {i > 0 && " "}
            <span className="whitespace-nowrap">
              {i > 0 && "· "}
              {part}
            </span>
          </Fragment>
        ))}
      </h3>
      {/* Chart grows with the row so the column never ends in empty space */}
      <div className="flex-1 min-h-[200px] flex items-end gap-1 border-b border-line pb-px">
        {results.map((r, i) => (
          <div key={r.round} className="flex-1 h-full flex flex-col items-center gap-1.5">
            <span className="font-plex-mono text-[10px] leading-none text-mute mt-auto">
              {r.points ?? "–"}
            </span>
            <div className="w-full flex-1 min-h-0 flex items-end">
              <div
                className="w-full origin-bottom animate-[bar-rise_0.8s_cubic-bezier(0.16,1,0.3,1)_both] motion-reduce:animate-none"
                style={{
                  height: r.points === null ? 1 : `${Math.max(1.5, (r.points / max) * 100)}%`,
                  background: r.points === null ? "var(--color-line-2)" : driver.color,
                  animationDelay: `${i * 25}ms`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-1 -mt-2">
        {results.map((r) => (
          <span
            key={r.round}
            className="flex-1 font-plex-mono text-[8px] uppercase leading-tight text-mute text-center"
          >
            {r.round.split(" ")[0]}
            {r.round.includes(" ") && (
              <>
                <br />
                {r.round.split(" ")[1]}
              </>
            )}
          </span>
        ))}
      </div>
      <StatGrid title="Season Form" stats={summary} />
    </div>
  );
}

/* ==================== Championship ==================== */
function ChampionshipPanel({ driver, series }: { driver: Driver; series: Series }) {
  return (
    <div className={CELL}>
      <h3 className={LABEL}>Championship</h3>
      <div>
        <p className="font-chakra-petch font-bold italic text-[64px] leading-none tracking-[-0.02em] text-paper">
          {driver.points}
          <span className="ml-2 font-plex-mono not-italic font-normal text-[14px] tracking-[0.16em] text-mute">
            PTS
          </span>
        </p>
        <p className="mt-2 font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
          P{driver.standing} in the drivers&apos; standings
        </p>
      </div>
      <div className="mt-auto border-t border-line pt-4">
        <p className={`${LABEL} mb-2`}>Car #{driver.number}</p>
        <p className={`${COPY} text-[13px]`}>
          Races for <span className="text-paper">{driver.team}</span>
          {driver.backer && (
            <>
              {" "}
              in a livery supported by <span className="text-paper">{driver.backer}</span>
            </>
          )}
          .{" "}
          {series === "f1"
            ? "The 2026 title is decided over 23 Grands Prix and 6 Sprints."
            : "F1 Academy fields 18 identical cars across six teams, with the title decided over 14 races."}
        </p>
      </div>
    </div>
  );
}

/* ==================== ELO Rating ==================== */
function EloPanel({ driver, eloRating }: { driver: Driver; eloRating: number }) {
  const row = ELO_ROWS.find((r) => r.short === driver.short);

  return (
    <div className={CELL}>
      <h3 className={LABEL}>ELO Rating</h3>
      <div>
        <p className="font-chakra-petch font-bold italic text-[64px] leading-none tracking-[-0.02em] text-paper">
          {eloRating.toFixed(1)}
        </p>
        {row && (
          <p className="mt-2 font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
            P{row.rank} of {ELO_ROWS.length} on the grid
          </p>
        )}
      </div>
      <p className="mt-auto font-plex-mono text-[10px] uppercase tracking-[0.12em] leading-relaxed text-mute">
        Career rating · all races since 1994
      </p>
    </div>
  );
}

/* ==================== The Moment ==================== */
function MomentImage({ driver, year }: { driver: Driver; year: string }) {
  const momentUrl = getMomentAsset(driver.photoId);

  return (
    <div className={CELL}>
      <h3 className={LABEL}>The Moment · {year}</h3>
      <div className="relative flex-1 min-h-[220px] w-full rounded-[6px] overflow-hidden border border-line bg-carbon">
        {momentUrl && (
          <img
            src={momentUrl}
            alt="key moment"
            className="absolute inset-0 w-full h-full object-cover"
            onError={(e) => (e.currentTarget.style.display = "none")}
          />
        )}
      </div>
    </div>
  );
}

function MomentStory({ driver, caption }: { driver: Driver; caption: string }) {
  return (
    <div className={CELL}>
      <h3 className={LABEL}>The Story</h3>
      <p className={`${COPY} pl-4 border-l-2`} style={{ borderLeftColor: driver.color }}>
        {caption}
      </p>
    </div>
  );
}
