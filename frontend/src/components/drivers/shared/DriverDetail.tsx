"use client";

import { getPhotoAsset, getMomentAsset } from "@/components/drivers/shared/assets";
import type { Driver } from "@/data/drivers/types";

/* ==================== Driver Detail ==================== */
export function DriverDetail({ driver, onClose }: { driver: Driver; onClose: () => void }) {
  const momentUrl = getMomentAsset(driver.photoId);
  const photoUrl = getPhotoAsset(driver.photoId);

  return (
    <div
      className="col-span-5 rounded-xl overflow-hidden border"
      style={{
        background: "linear-gradient(135deg,var(--color-f1-panel) 0%,var(--color-f1-card) 100%)",
        borderColor: `${driver.color}55`,
      }}
    >
      {/* ==================== Header ==================== */}
      <div
        className="relative flex items-center justify-between px-6 py-5 tire-texture border-b overflow-hidden"
        style={{
          background: `linear-gradient(105deg,${driver.color}22 0%,${driver.color}08 100%)`,
          borderBottomColor: "var(--color-f1-steel-12)",
        }}
      >
        <div className="absolute inset-0 diag-stripes opacity-40" />
        <div className="relative flex items-center gap-5">
          {/* ==================== Driver Photo In Header ==================== */}
          <div
            className="w-16 h-16 rounded-xl overflow-hidden shrink-0"
            style={{
              background: `${driver.color}22`,
              border: `2px solid ${driver.color}`,
              boxShadow: `0 0 24px ${driver.color}44`,
            }}
          >
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={driver.name}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center font-zen-dots text-2xl"
                style={{ color: driver.color }}
              >
                {driver.number}
              </div>
            )}
          </div>
          <div>
            <h2 className="font-zen-dots text-2xl text-white font-normal leading-none">
              {driver.name}
            </h2>
            <p className="font-alumni-sans text-[15px] mt-1" style={{ color: driver.color }}>
              {driver.team}
            </p>
          </div>
          <div
            className="ml-4 flex items-center gap-2 rounded-lg px-3 py-1.5"
            style={{
              background: "var(--color-f1-black-30)",
              border: "1px solid var(--color-f1-steel-20)",
            }}
          >
            <span className="text-xl">{driver.flag}</span>
            <span className="font-alumni-sans text-[13px] text-f1-lav">{driver.nationality}</span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="relative w-8 h-8 rounded-full flex items-center justify-center text-f1-lav font-alumni-sans text-xl cursor-pointer"
          style={{
            border: "1px solid var(--color-f1-steel-25)",
            background: "transparent",
          }}
        >
          ×
        </button>
      </div>

      {/* ==================== Body 3 Columns ==================== */}
      <div className="grid grid-cols-3 divide-x divide-[var(--color-f1-steel-08)]">
        {/* ==================== Bio Stats ==================== */}
        <div className="p-5 flex flex-col gap-5 border-r border-f1-steel-12">
          <div>
            <h3
              className="font-zen-dots text-[12px] font-normal mb-2"
              style={{ color: driver.color }}
            >
              ◆ Biography
            </h3>
            <p className="font-alumni-sans text-[16px] text-f1-lav leading-relaxed">{driver.bio}</p>
          </div>
          <div>
            <h3
              className="font-zen-dots text-[12px] font-normal mb-3"
              style={{ color: driver.color }}
            >
              ◆ Career Stats
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {driver.stats.map((s) => (
                <div
                  key={s.label}
                  className="rounded-lg p-3 text-center"
                  style={{
                    background: `${driver.color}0f`,
                    border: `1px solid ${driver.color}22`,
                  }}
                >
                  <p
                    className="font-alumni-sans-inline text-[22px] leading-none mb-0.5"
                    style={{ color: driver.color }}
                  >
                    {s.value}
                  </p>
                  <p className="font-alumni-sans text-[10px] text-f1-slate uppercase tracking-wide">
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ==================== The Moment ==================== */}
        <div className="p-5 flex flex-col gap-4 border-r border-f1-steel-12">
          <h3 className="font-zen-dots text-[12px] font-normal text-f1-steel">◆ The Moment</h3>
          <div
            className="w-full rounded-xl overflow-hidden relative"
            style={{
              aspectRatio: "16/9",
              background: `linear-gradient(135deg,${driver.color}18 0%,rgba(8,10,11,0.8) 100%)`,
              border: `1px solid ${driver.color}33`,
            }}
          >
            {momentUrl ? (
              <img
                src={momentUrl}
                alt="key moment"
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <>
                <div className="absolute inset-0 carbon-hex" />
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5">
                  <span
                    className="font-zen-dots text-[56px] leading-none"
                    style={{ color: `${driver.color}30` }}
                  >
                    {driver.number}
                  </span>
                  <p className="font-alumni-sans text-[10px] text-f1-slate text-center px-4">
                    Add image: src/assets/driverbio_moments/{driver.id}.jpg
                  </p>
                </div>
              </>
            )}
            <div
              className="absolute top-3 right-3 font-zen-dots text-xs px-2 py-0.5 rounded"
              style={{
                background: `${driver.color}55`,
                border: `1px solid ${driver.color}77`,
                color: "#fff",
              }}
            >
              {driver.moment.year}
            </div>
          </div>
          <div
            className="rounded-lg p-4 border-l-[3px] overflow-y-auto"
            style={{
              background: "var(--color-f1-surface-80)",
              borderLeftColor: driver.color,
              maxHeight: 160,
            }}
          >
            <p className="font-alumni-sans text-[13px] text-[#d1d5dc] leading-relaxed italic">
              "{driver.moment.caption}"
            </p>
          </div>
        </div>

        {/* ==================== ELO Rating ==================== */}
        <div className="p-5 flex flex-col gap-4">
          <h3 className="font-zen-dots text-[12px] font-normal text-f1-lav">◆ ELO Rating</h3>
          <div
            className="rounded-xl p-5 text-center"
            style={{
              background: `${driver.color}0f`,
              border: `1px solid ${driver.color}33`,
            }}
          >
            <p className="font-alumni-sans text-[10px] text-f1-slate uppercase tracking-[2px] mb-1">
              Career Rating
            </p>
            <p
              className="font-alumni-sans-inline text-[48px] leading-none mb-1.5"
              style={{
                color: driver.color,
                textShadow: `0 0 30px ${driver.color}55`,
              }}
            >
              {driver.eloRating.toFixed(1)}
            </p>
            <p className="font-alumni-sans text-[12px] text-f1-slate">
              Based on all career races since 1994
            </p>
          </div>
          <div
            className="rounded-lg p-4"
            style={{
              background: "rgba(28,33,36,0.7)",
              border: "1px solid var(--color-f1-steel-12)",
            }}
          >
            <p className="font-alumni-sans text-[11px] text-f1-slate uppercase tracking-wide mb-2">
              How it's calculated
            </p>
            <p className="font-alumni-sans text-[12px] text-f1-lav leading-relaxed">
              Each race updates this driver's rating by{" "}
              <span
                style={{
                  color: driver.color,
                  fontFamily: "'Zen Dots', sans-serif",
                  fontSize: 11,
                }}
              >
                K × (S − E)
              </span>
              , where K weights the importance of the race by championship standings pressure, S is
              the fraction of the field beaten, and E is the expected score based on relative
              ratings entering the race.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
