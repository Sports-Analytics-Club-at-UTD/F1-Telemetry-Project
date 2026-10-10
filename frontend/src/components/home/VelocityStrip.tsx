"use client";

import ScrollVelocity from "@/components/shared/ScrollVelocity";

/* ==================== Velocity Strip ==================== */
export function VelocityStrip() {
  return (
    <ScrollVelocity
      baseSpeed={0.18}
      scrollStrength={3}
      style={{
        borderTop: "2px solid var(--color-f1-red)",
        borderBottom: "1px solid var(--color-f1-steel-20)",
        background: "var(--color-f1-base)",
      }}
      textStyle={{ color: "var(--color-f1-egg-25)" }}
    />
  );
}
