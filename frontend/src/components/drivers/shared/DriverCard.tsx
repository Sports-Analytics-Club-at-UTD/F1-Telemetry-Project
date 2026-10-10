"use client";

import { useState } from "react";
import { getPhotoAsset } from "@/components/drivers/shared/assets";
import type { Driver } from "@/data/drivers/types";

/* ==================== Driver Card ==================== */
export function DriverCard({
  driver,
  selected,
  onClick,
}: {
  driver: Driver;
  selected: boolean;
  onClick: () => void;
}) {
  const [hov, setHov] = useState(false);
  const photoUrl = getPhotoAsset(driver.photoId);

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      className="relative rounded-xl cursor-pointer overflow-hidden transition-all duration-200"
      style={{
        background: "var(--color-f1-card)",
        border: `1px solid ${selected ? driver.color : hov ? "var(--color-f1-steel-35)" : "var(--color-f1-steel-12)"}`,
        transform: selected ? "translateY(-4px)" : hov ? "translateY(-2px)" : "none",
        boxShadow: selected
          ? `0 10px 30px ${driver.color}44`
          : hov
            ? `0 4px 16px var(--color-f1-steel-12)`
            : "none",
      }}
    >
      {/* ==================== Team Colour Stripe ==================== */}
      <div
        className="h-[5px] w-full tire-texture"
        style={{ background: selected ? driver.color : `${driver.color}88` }}
      />

      <div className="p-4">
        <div className="flex justify-between items-start mb-3">
          <span
            className="font-zen-dots text-[32px] leading-none"
            style={{ color: selected ? driver.color : `${driver.color}55` }}
          >
            {driver.number}
          </span>
          <span className="text-xl">{driver.flag}</span>
        </div>

        {/* ==================== Driver Photo ==================== */}
        <div
          className="w-full rounded-lg mb-2 overflow-hidden"
          style={{
            aspectRatio: "3/4",
            background: `${driver.color}10`,
            border: `1px solid ${driver.color}20`,
          }}
        >
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={driver.name}
              className="w-full h-full object-cover"
              style={{ objectPosition: "center 10%" }}
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="font-zen-dots text-[36px]" style={{ color: `${driver.color}40` }}>
                {driver.short}
              </span>
            </div>
          )}
        </div>

        <div className="mb-2.5">
          <p className="font-alumni-sans font-bold text-white text-[15px] leading-tight">
            {driver.name.split(" ")[0]}
          </p>
          <p
            className="font-alumni-sans font-bold text-[15px] leading-tight"
            style={{ color: selected ? driver.color : "white" }}
          >
            {driver.name.split(" ").slice(1).join(" ")}
          </p>
        </div>

        <div className="h-px mb-2.5" style={{ background: `${driver.color}33` }} />
        <p className="font-alumni-sans text-[11px] text-f1-lav truncate mb-0.5">{driver.team}</p>
        <p className="font-alumni-sans text-[11px]" style={{ color: `${driver.color}99` }}>
          {driver.nationality}
        </p>

        <div
          className="mt-3 flex justify-between items-center rounded-md px-2 py-1.5"
          style={{
            background: selected ? `${driver.color}18` : "var(--color-f1-steel-08)",
            border: `1px solid ${selected ? driver.color + "44" : "var(--color-f1-steel-15)"}`,
          }}
        >
          <span className="font-alumni-sans text-[10px] text-f1-slate uppercase tracking-wide">
            ELO
          </span>
          <span className="font-zen-dots text-[12px]" style={{ color: driver.color }}>
            {driver.eloRating.toFixed(1)}
          </span>
        </div>
      </div>

      {selected && (
        <div
          className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 rotate-45"
          style={{
            background: driver.color,
            boxShadow: `0 0 10px ${driver.color}`,
          }}
        />
      )}
    </div>
  );
}
