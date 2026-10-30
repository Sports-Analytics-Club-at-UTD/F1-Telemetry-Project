"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { DropdownOption } from "./types";

/* ==================== Dropdown ==================== */
export function Dropdown<T extends string | number>({ value,onChange,options,className }: { value: T; onChange: (v: T) => void; options: DropdownOption<T>[]; className?: string }) {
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
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        aria-haspopup="listbox"
        aria-expanded={open}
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
        <ChevronDown
          size={14}
          strokeWidth={1.75}
          className="shrink-0 text-mute"
          style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 0.3s" }}
        />
      </button>

      {/* ==================== Dropdown List Always Opens Downward ==================== */}
      {open && (
        <div
          role="listbox"
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          style={{
            position: "absolute",
            top: "calc(100% + 4px)", // ← below the button, never above
            left: 0,
            right: 0,
            zIndex: 9999,
            background: "var(--color-carbon-2)",
            border: "1px solid var(--color-line-2)",
            maxHeight: 260,
            overflowY: "auto",
            boxShadow: "0 14px 32px rgba(0,0,0,0.5)",
          }}
        >
          {options.map((o) => (
            <button
              type="button"
              role="option"
              aria-selected={o.value === value}
              key={String(o.value)}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
              style={{
                display: "block",
                width: "100%",
                textAlign: "left",
                padding: "9px 12px",
                cursor: "pointer",
                fontSize: 12,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                fontFamily: "var(--font-plex-mono)",
                color: o.value === value ? "var(--color-paper)" : "var(--color-mute)",
                background: o.value === value ? "var(--color-carbon)" : "transparent",
                borderLeft: o.value === value ? "2px solid var(--color-red)" : "2px solid transparent",
              }}
              onMouseEnter={(e) => {
                if (o.value !== value) (e.currentTarget as HTMLElement).style.background = "var(--color-carbon)";
              }}
              onMouseLeave={(e) => {
                if (o.value !== value) (e.currentTarget as HTMLElement).style.background = "transparent";
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
