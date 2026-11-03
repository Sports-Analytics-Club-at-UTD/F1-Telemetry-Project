"use client";

import ScrollVelocity from "@/components/shared/ScrollVelocity";

const SEP = { text: "\u00a0\u00a0/\u00a0\u00a0", color: "var(--color-red)" };

/* ==================== Velocity Strip ==================== */
export function VelocityStrip() {
  return (
    <ScrollVelocity
      baseSpeed={0.18}
      scrollStrength={3}
      segments={[
        { text: "TrackSense" },
        SEP,
        { text: "ML predictive modelling" },
        SEP,
        { text: "F1 analytics" },
        SEP,
        { text: "ELO ratings" },
        SEP,
        { text: "Race simulation" },
        SEP,
        { text: "Telemetry" },
        SEP,
        { text: "Monte Carlo" },
        SEP,
        { text: "10,000 runs / race" },
        SEP,
      ]}
      style={{ borderBottom: "1px solid var(--color-line)", background: "var(--color-carbon)" }}
      textStyle={{
        color: "var(--color-mute)",
        fontFamily: "var(--font-plex-mono)",
        fontSize: 11,
        letterSpacing: "0.24em",
        paddingTop: 4,
        paddingBottom: 4,
      }}
    />
  );
}
