"use client";

import type { ReactNode } from "react";

/* ==================== SVG Fallback ==================== */
export function SvgFallback({ name, color, size }: { name: string; color: string; size: number }) {
  const s = size;
  const map: Record<string, ReactNode> = {
    "Red Bull Racing": (
      <svg width={s} height={s} viewBox="0 0 36 36" fill="none">
        <path
          d="M18 27 C12 27 8 23 8 18 C8 13 11 10 15 9 L13 5 C11 3 9 4 8 6"
          stroke={color}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M18 27 C24 27 28 23 28 18 C28 13 25 10 21 9 L23 5 C25 3 27 4 28 6"
          stroke={color}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
        />
        <ellipse
          cx="18"
          cy="19"
          rx="7"
          ry="7.5"
          fill={`${color}22`}
          stroke={color}
          strokeWidth="1.4"
        />
        <circle cx="15" cy="17" r="1.4" fill={color} />
        <circle cx="21" cy="17" r="1.4" fill={color} />
      </svg>
    ),
    McLaren: (
      <svg width={s} height={s} viewBox="0 0 36 36" fill="none">
        <path
          d="M4 22 C6 16 12 12 18 12 C24 12 30 16 32 22"
          stroke={color}
          strokeWidth="2.5"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="18" cy="13" r="3" fill={color} opacity="0.9" />
      </svg>
    ),
    Ferrari: (
      <svg width={s} height={s} viewBox="0 0 36 36" fill="none">
        <path
          d="M16 29 L16 21 C13 20 11 17 12 14 C13 11 15 10 16 11 L17 7 C16 5 14 4 13 5 C15 2 18 3 19 6 L20 10 C22 9 24 10 25 13 C26 16 24 19 22 20 L22 29 Z"
          fill={`${color}30`}
          stroke={color}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M8 9 L18 5 L28 9 L28 20 C28 26 18 32 18 32 C18 32 8 26 8 20 Z"
          stroke={color}
          strokeWidth="1.1"
          fill="none"
          opacity="0.3"
        />
      </svg>
    ),
    Mercedes: (
      <svg width={s} height={s} viewBox="0 0 36 36" fill="none">
        <circle cx="18" cy="18" r="13" stroke={color} strokeWidth="1.5" fill={`${color}10`} />
        <circle cx="18" cy="18" r="3.5" fill={color} />
        <line
          x1="18"
          y1="5"
          x2="18"
          y2="14.5"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="18"
          y1="14.5"
          x2="27"
          y2="27.5"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="18"
          y1="14.5"
          x2="9"
          y2="27.5"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    ),
    "Aston Martin": (
      <svg width={s} height={s} viewBox="0 0 36 36" fill="none">
        <path
          d="M18 18 C13 15 7 13 3 15 C5 12 9 11 13 13 C15.5 14 17 16 18 18 Z"
          fill={color}
          opacity="0.9"
        />
        <path
          d="M18 18 C23 15 29 13 33 15 C31 12 27 11 23 13 C20.5 14 19 16 18 18 Z"
          fill={color}
          opacity="0.9"
        />
        <ellipse cx="18" cy="19.5" rx="4" ry="3" fill={color} />
      </svg>
    ),
    Alpine: (
      <svg width={s} height={s} viewBox="0 0 36 36" fill="none">
        <path
          d="M18 6 L30 28 L6 28 Z"
          stroke={color}
          strokeWidth="1.8"
          fill={`${color}15`}
          strokeLinejoin="round"
        />
        <path
          d="M12 28 L18 14 L24 28"
          stroke={color}
          strokeWidth="1.4"
          fill={`${color}22`}
          strokeLinejoin="round"
        />
        <line
          x1="14"
          y1="22"
          x2="22"
          y2="22"
          stroke={color}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
    Williams: (
      <svg width={s} height={s} viewBox="0 0 36 36" fill="none">
        <rect
          x="4"
          y="8"
          width="28"
          height="20"
          rx="4"
          stroke={color}
          strokeWidth="1.4"
          fill={`${color}0e`}
        />
        <path
          d="M8 12 L11 24 L14 16 L17 24 L20 12"
          stroke={color}
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M22 12 L22 24 M22 12 L27 12 C28.5 12 29 13 29 14.5 C29 16 28.5 17 27 17 L22 17 M22 17 L28 24"
          stroke={color}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    "Racing Bulls": (
      <svg width={s} height={s} viewBox="0 0 36 36" fill="none">
        <path
          d="M18 26 C13 26 9 22 9 17 C9 12 12 9 16 9 L14 5 C12 3 10 4 9 6"
          stroke={color}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M18 26 C23 26 27 22 27 17 C27 12 24 9 20 9 L22 5 C24 3 26 4 27 6"
          stroke={color}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
        />
        <ellipse
          cx="18"
          cy="18"
          rx="6"
          ry="7"
          fill={`${color}20`}
          stroke={color}
          strokeWidth="1.2"
        />
      </svg>
    ),
    "Haas F1 Team": (
      <svg width={s} height={s} viewBox="0 0 36 36" fill="none">
        <rect
          x="5"
          y="5"
          width="26"
          height="26"
          rx="5"
          stroke={color}
          strokeWidth="1.2"
          fill={`${color}0c`}
        />
        <line
          x1="11"
          y1="10"
          x2="11"
          y2="26"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <line
          x1="25"
          y1="10"
          x2="25"
          y2="26"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <line
          x1="11"
          y1="18"
          x2="25"
          y2="18"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    ),
    Audi: (
      <svg width={s} height={s} viewBox="0 0 36 36" fill="none">
        <circle cx="10" cy="18" r="6.5" stroke={color} strokeWidth="1.6" fill="none" />
        <circle cx="18" cy="18" r="6.5" stroke={color} strokeWidth="1.6" fill="none" />
        <circle cx="26" cy="18" r="6.5" stroke={color} strokeWidth="1.6" fill="none" />
      </svg>
    ),
    Cadillac: (
      <svg width={s} height={s} viewBox="0 0 36 36" fill="none">
        <rect
          x="6"
          y="10"
          width="24"
          height="16"
          rx="2"
          stroke={color}
          strokeWidth="1.4"
          fill={`${color}10`}
        />
        <path d="M6 16 L30 16" stroke={color} strokeWidth="1" opacity="0.5" />
        <path d="M6 20 L30 20" stroke={color} strokeWidth="1" opacity="0.5" />
        <path d="M12 10 L12 26" stroke={color} strokeWidth="1" opacity="0.5" />
        <path d="M24 10 L24 26" stroke={color} strokeWidth="1" opacity="0.5" />
        <rect x="14" y="12" width="8" height="12" fill={`${color}30`} />
      </svg>
    ),
  };
  return (
    <>
      {map[name] ?? (
        <span className="font-plex-mono text-[9px] font-semibold" style={{ color }}>
          {name.slice(0, 3).toUpperCase()}
        </span>
      )}
    </>
  );
}
