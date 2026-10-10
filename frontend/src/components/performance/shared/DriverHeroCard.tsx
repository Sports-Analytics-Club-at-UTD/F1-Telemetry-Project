"use client";

import { useEffect, useRef, useState } from "react";
import { getPhotoUrl } from "@/components/performance/shared/getPhotoUrl";
import { DRIVERS, MOCK_PROFILE } from "@/data/performance/data";

/* ==================== Driver Hero Card ==================== */
export function DriverHeroCard({
  d,
  code,
  p,
}: {
  d: (typeof DRIVERS)[number];
  code: string;
  p: (typeof MOCK_PROFILE)[string];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [vis, setV] = useState(false);
  const photoUrl = getPhotoUrl(d.photoId);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setV(true);
          obs.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="relative rounded-xl overflow-hidden"
      style={{
        background: `linear-gradient(120deg,${d.color}18 0%,var(--color-f1-panel) 55%)`,
        border: `1px solid ${d.color}33`,
        borderTop: `3px solid ${d.color}`,
        opacity: vis ? 1 : 0,
        transform: vis ? "translateY(0)" : "translateY(16px)",
        transition: "opacity 0.4s ease, transform 0.4s ease",
      }}
    >
      {/* ==================== Bold Left Accent ==================== */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: vis ? 4 : 0,
          background: `linear-gradient(180deg, ${d.color} 0%, ${d.color}44 100%)`,
          transition: "width 0.35s cubic-bezier(0.16,1,0.3,1) 0.1s",
          boxShadow: vis ? `2px 0 12px ${d.color}44` : "none",
        }}
      />

      <div className="relative p-5 pl-6 flex items-center gap-5">
        {/* ==================== Driver Photo Or Code Badge Fallback ==================== */}
        <div
          className="w-16 h-16 rounded-xl overflow-hidden shrink-0 flex items-center justify-center font-zen-dots text-2xl"
          style={{ background: `${d.color}18`, border: `1.5px solid ${d.color}55`, color: d.color }}
        >
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={d.name}
              className="w-full h-full object-cover object-top"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            code
          )}
        </div>
        <div className="flex-1">
          <p className="font-zen-dots text-[16px] text-white font-normal">{d.name}</p>
          <p className="font-alumni-sans text-[13px] text-f1-lav">{d.team}</p>
        </div>
        <div className="flex gap-5 text-right">
          {[
            { label: "Best Lap", value: p.bestLap },
            { label: "Avg Lap", value: p.avgLap },
            { label: "Top Speed", value: p.topSpeed },
          ].map((s) => (
            <div key={s.label}>
              <p className="font-alumni-sans text-[10px] text-f1-slate uppercase tracking-[1.5px] mb-0.5">
                {s.label}
              </p>
              <p
                className="font-alumni-sans-inline text-[18px] leading-none"
                style={{ color: d.color }}
              >
                {s.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
