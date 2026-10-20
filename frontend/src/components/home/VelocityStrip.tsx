"use client";

import ScrollVelocity from "@/components/shared/ScrollVelocity";

/* ==================== Velocity Strip ==================== */
export function VelocityStrip() {
  return (
    <ScrollVelocity
      baseSpeed={0.18}
      scrollStrength={3}
      style={{
        borderTop: "2px solid var(--color-red)",
        borderBottom: "1px solid var(--color-steel-20)",
        background: "var(--color-base)",
      }}
      textStyle={{ color: "var(--color-egg-25)" }}
    />
  );
}
