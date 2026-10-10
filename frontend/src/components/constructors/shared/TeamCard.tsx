"use client";

import { useState } from "react";
import { getCarUrl } from "@/components/constructors/shared/assets";
import { DEFAULT_TEAM_DETAILS, TEAM_DETAILS } from "@/data/constructors/standings";
import { TeamLogo } from "@/components/constructors/shared/TeamLogo";

/* ==================== Team Card ==================== */
export function TeamCard({
  name,
  rank,
  points,
  wins,
  eloRating,
}: {
  name: string;
  rank: number;
  points: number;
  wins: number;
  eloRating: number;
}) {
  const [hovered, setHovered] = useState(false);
  const d = TEAM_DETAILS[name] ?? DEFAULT_TEAM_DETAILS;
  const carUrl = getCarUrl(d.teamId);

  return (
    <div
      className="relative rounded-xl overflow-hidden tire-texture cursor-pointer"
      style={{
        background: `linear-gradient(120deg,${d.color} 0%,${d.lightColor}88 40%,${d.color}cc 100%)`,
        transform: hovered ? "translateY(-3px)" : "none",
        boxShadow: hovered ? `0 12px 40px ${d.color}55` : `0 4px 16px ${d.color}22`,
        transition: "transform 0.2s ease, box-shadow 0.2s ease",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="absolute inset-0 diag-stripes-team" />

      {carUrl && (
        <img
          src={carUrl}
          alt=""
          className="absolute right-0 bottom-0 h-[75%] object-contain pointer-events-none select-none"
          style={{
            opacity: 0.7,
            maskImage: "linear-gradient(to left, rgba(0,0,0,0.6) 40%, transparent 100%)",
          }}
        />
      )}

      <div
        className="absolute top-4 left-4 w-9 h-9 rounded-lg flex items-center justify-center font-zen-dots text-base text-f1-egg"
        style={{
          background: "var(--color-f1-black-30)",
          border: "1px solid var(--color-f1-egg-20)",
        }}
      >
        {rank}
      </div>

      <div
        className="absolute top-4 right-4 w-12 h-12 rounded-full flex items-center justify-center"
        style={{
          background: "var(--color-f1-black-30)",
          border: "1.5px solid var(--color-f1-egg-20)",
        }}
      >
        <TeamLogo name={name} color="var(--color-f1-egg)" size={30} />
      </div>

      <div className="relative p-5 pt-14">
        <h3
          className="font-alumni-sans font-bold text-[28px] leading-tight mb-1 text-f1-egg"
          style={{ textShadow: "0 2px 12px var(--color-f1-black-50)" }}
        >
          {name}
        </h3>
        <div className="flex items-center gap-3 mb-4">
          {d.drivers.map((dr) => (
            <div key={dr} className="flex items-center gap-1.5">
              <div
                className="w-5 h-5 rounded-full shrink-0"
                style={{
                  background: "var(--color-f1-black-30)",
                  border: "1px solid rgba(240,235,216,0.3)",
                }}
              />
              <span
                className="font-alumni-sans text-[13px]"
                style={{ color: "rgba(240,235,216,0.85)" }}
              >
                {dr.split(" ")[0]} <strong>{dr.split(" ").slice(1).join(" ")}</strong>
              </span>
            </div>
          ))}
        </div>
        <div
          className="grid grid-cols-4 gap-2 pt-3 border-t"
          style={{ borderColor: "rgba(240,235,216,0.15)" }}
        >
          {[
            { label: "Points", value: points },
            { label: "Wins", value: wins },
            { label: "ELO", value: eloRating },
            { label: "Championships", value: d.championships },
          ].map((s) => (
            <div key={s.label}>
              <p
                className="font-alumni-sans-inline text-[20px] leading-none text-f1-egg"
                style={{ fontSize: "45px" }}
              >
                {s.value}
              </p>
              <p
                className="font-alumni-sans text-[10px] uppercase tracking-wide mt-0.5"
                style={{ color: "rgba(240,235,216,0.55)" }}
              >
                {s.label}
              </p>
            </div>
          ))}
        </div>
        <div className="flex gap-4 mt-3">
          <span className="font-alumni-sans text-[11px] text-f1-egg-25">🔧 {d.engine}</span>
          <span className="font-alumni-sans text-[11px] text-f1-egg-25">📍 {d.base}</span>
        </div>
      </div>
    </div>
  );
}
