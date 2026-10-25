"use client";

import { useState } from "react";
import { getPersonaAsset } from "@/components/drivers/shared/assets";
import type { Driver, Series } from "@/data/drivers/types";

/* ==================== Driver Portrait ==================== */
export function DriverPortrait({ driver, series, className, style }: { driver: Driver; series: Series; className?: string; style?: React.CSSProperties }) {
  const [missing, setMissing] = useState(false);

  if (missing) {
    return (
      <div className={`flex items-center justify-center ${className ?? ""}`} style={style}>
        <span className="font-chakra-petch font-bold italic text-[40px] text-paper/30">
          {driver.short}
        </span>
      </div>
    );
  }

  return (
    <img
      src={getPersonaAsset(series, driver.photoId)}
      alt={driver.name}
      loading="lazy"
      className={`object-cover ${className ?? ""}`}
      style={{ objectPosition: "center 18%", ...style }}
      onError={() => setMissing(true)}
    />
  );
}
