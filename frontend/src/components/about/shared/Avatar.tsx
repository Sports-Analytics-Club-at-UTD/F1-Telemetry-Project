"use client";

import { STEEL } from "@/components/layout";

/* ==================== Avatar ==================== */
export function Avatar({
  photo,
  initial,
  size = 72,
  border = `${STEEL}66`,
  bg = `${STEEL}1a`,
}: {
  photo: string | undefined;
  initial: string;
  size?: number;
  border?: string;
  bg?: string;
}) {
  return (
    <div
      className="relative rounded-full overflow-hidden flex items-center justify-center shrink-0"
      style={{ width: size, height: size, background: bg, border: `1.5px solid ${border}` }}
    >
      {photo && (
        <img
          src={photo}
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />
      )}
      <span
        className="font-zen-dots text-white select-none relative z-10"
        style={{ fontSize: size * 0.24 }}
      >
        {initial}
      </span>
    </div>
  );
}
