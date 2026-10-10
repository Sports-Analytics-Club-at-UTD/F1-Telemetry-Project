"use client";

import { useState } from "react";
import type { CircuitCatalog } from "@/data/circuits/catalog";
import { CIRCUIT_IMAGES } from "@/data/circuits/images";

/* ==================== Track Card ==================== */
export function TrackCard({
  circuit: c,
  selected,
  onClick,
}: {
  circuit: CircuitCatalog;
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
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      className="relative rounded-xl cursor-pointer overflow-hidden transition-all duration-200"
      style={{
        background: "var(--color-f1-card)",
        border: `1px solid ${selected ? "var(--color-f1-red)" : hov ? "var(--color-f1-steel-35)" : "var(--color-f1-steel-12)"}`,
        transform: selected ? "translateY(-4px)" : hov ? "translateY(-2px)" : "none",
        boxShadow: selected
          ? "0 12px 32px var(--color-f1-red-35)"
          : hov
            ? "0 4px 16px var(--color-f1-steel-12)"
            : "none",
      }}
    >
      <div
        className="h-[5px] w-full"
        style={{ background: selected ? "var(--color-f1-red)" : "var(--color-f1-red-35)" }}
      />

      {img && (
        <img
          src={img}
          alt={c.name}
          className="w-full object-cover block"
          style={{ aspectRatio: "16/9", background: "#2d2e30" }}
          onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = "none")}
        />
      )}

      <div className="p-3 pb-4">
        <div className="flex justify-between items-center mb-1.5">
          <span
            className="font-alumni-sans text-[11px] uppercase tracking-wider"
            style={{ color: selected ? "var(--color-f1-red)" : "var(--color-f1-slate)" }}
          >
            {c.country}
          </span>
          <span className="text-base">{c.flag}</span>
        </div>

        <p className="font-alumni-sans font-bold text-white text-[17px] leading-tight">{line1}</p>
        <p
          className="font-alumni-sans font-bold text-[17px] leading-tight"
          style={{ color: selected ? "var(--color-f1-red)" : "white" }}
        >
          {line2}
        </p>

        <div
          className="mt-3 flex justify-between items-center rounded-md px-2 py-1.5"
          style={{
            background: selected ? "var(--color-f1-red-10)" : "var(--color-f1-steel-08)",
            border: `1px solid ${selected ? "var(--color-f1-red-35)" : "var(--color-f1-steel-15)"}`,
          }}
        >
          <span className="font-alumni-sans text-[10px] text-f1-slate uppercase tracking-wide">
            Lap record
          </span>
          <span
            className="font-zen-dots text-[11px]"
            style={{ color: selected ? "var(--color-f1-red)" : "var(--color-f1-lav)" }}
          >
            {c.lapRecord}
          </span>
        </div>
      </div>

      {selected && (
        <div
          className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 rotate-45 bg-f1-red"
          style={{ boxShadow: "0 0 10px var(--color-f1-red)" }}
        />
      )}
    </div>
  );
}
