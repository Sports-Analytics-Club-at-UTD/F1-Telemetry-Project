"use client";

import { useEffect, useRef, useState } from "react";
import type { DropdownOption } from "./types";

/* ==================== Dropdown ==================== */
export function Dropdown<T extends string | number>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: DropdownOption<T>[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);

  // Close when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative z-20 w-full min-w-0">
      {/* ==================== Trigger Button Looks Identical To Your ==================== */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={className}
        style={{
          display: "flex",
          width: "100%",
          minWidth: 0,
          boxSizing: "border-box",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          textAlign: "left",
        }}
      >
        <span className="min-w-0 flex-1 whitespace-nowrap text-left">{selected?.label ?? "—"}</span>
        <span
          className="shrink-0 text-[10px] leading-none text-f1-slate"
          style={{
            transform: open ? "rotate(180deg)" : "none",
            transition: "transform 0.15s",
          }}
        >
          ▾
        </span>
      </button>

      {/* ==================== Dropdown List Always Opens Downward ==================== */}
      {open && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 4px)", // ← below the button, never above
            left: 0,
            right: 0,
            zIndex: 9999,
            background: "var(--color-f1-card)",
            border: "1px solid var(--color-f1-red-35)",
            borderRadius: 8,
            maxHeight: 260,
            overflowY: "auto",
            boxShadow: "0 8px 24px var(--color-f1-black-50)",
          }}
        >
          {options.map((o) => (
            <div
              key={String(o.value)}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
              style={{
                padding: "8px 12px",
                cursor: "pointer",
                fontSize: 16,
                fontFamily: "'Alumni Sans', sans-serif",
                color: o.value === value ? "var(--color-f1-red)" : "#d1d5dc",
                background: o.value === value ? "var(--color-f1-red-10)" : "transparent",
                borderLeft:
                  o.value === value ? "2px solid var(--color-f1-red)" : "2px solid transparent",
              }}
              onMouseEnter={(e) => {
                if (o.value !== value)
                  (e.currentTarget as HTMLElement).style.background = "var(--color-f1-white-04)";
              }}
              onMouseLeave={(e) => {
                if (o.value !== value)
                  (e.currentTarget as HTMLElement).style.background = "transparent";
              }}
            >
              {o.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
