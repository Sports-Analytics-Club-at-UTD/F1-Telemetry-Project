"use client";

import { getLogoUrl } from "@/components/constructors/shared/assets";
import { TEAM_DETAILS } from "@/data/constructors/standings";
import { SvgFallback } from "@/components/constructors/shared/SvgFallback";

/* ==================== Team Logo ==================== */
export function TeamLogo({
  name,
  color,
  size = 28,
  invert = true,
}: {
  name: string;
  color: string;
  size?: number;
  invert?: boolean;
}) {
  const teamId = TEAM_DETAILS[name]?.teamId ?? "";
  const url = teamId ? getLogoUrl(teamId) : null;
  if (url) {
    return (
      <img
        src={url}
        alt={name}
        style={{
          width: size,
          height: size,
          objectFit: "contain",
          ...(invert ? { filter: "brightness(0) invert(1)", opacity: 0.9 } : {}),
        }}
        onError={(e) => (e.currentTarget.style.display = "none")}
      />
    );
  }
  return <SvgFallback name={name} color={color} size={size} />;
}
