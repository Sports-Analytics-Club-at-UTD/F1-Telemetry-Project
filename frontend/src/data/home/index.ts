
export type HomeFeature = {
  icon: string;
  title: string;
  desc: string;
  accent: string;
  bg: string;
  border: string;
};

export type KeyFeature = {
  title: string;
  desc: string;
  icon: string;
};

export type QuickLink = {
  label: string;
  icon: string;
  path: string;
};

export const FEATURES: HomeFeature[] = [
  {
    icon: "⊙",
    title: "Precision Analytics",
    desc: "ML algorithms predict race outcomes with industry-leading accuracy.",
    accent: "var(--color-f1-red)",
    bg: "var(--color-f1-red-10)",
    border: "var(--color-f1-red-25)",
  },
  {
    icon: "◈",
    title: "Real-Time Telemetry",
    desc: "Live data integration with instant updates from every race session worldwide.",
    accent: "var(--color-f1-steel)",
    bg: "var(--color-f1-steel-12)",
    border: "var(--color-f1-steel-25)",
  },
  {
    icon: "◫",
    title: "Historical Depth",
    desc: "Comprehensive database spanning the entire modern Formula 1 era.",
    accent: "var(--color-f1-lav)",
    bg: "var(--color-f1-lav-08)",
    border: "var(--color-f1-lav-20)",
  },
];

export const KEY_FEATURES: KeyFeature[] = [
  {
    title: "Custom ELO Rating System",
    desc: "Adapted for F1's unique grid dynamics and teammate comparisons",
    icon: "fa-solid fa-chart-column",
  },
  {
    title: "Race Simulation Engine",
    desc: "10,000 runs per race weekend",
    icon: "fa-solid fa-dice",
  },
  {
    title: "Telemetry Analysis",
    desc: "Sector-by-sector car performance breakdown",
    icon: "fa-solid fa-signal-bars",
  },
  {
    title: "Circuit Database",
    desc: "Detailed maps, sector profiles and apex speeds for 24 circuits",
    icon: "fa-solid fa-map",
  },
  {
    title: "Driver & Team Profiles",
    desc: "Career stats, error analysis and wet-weather skill ratings",
    icon: "fa-solid fa-gauge-max",
  },
  {
    title: "Prediction Error Margins",
    desc: "Confidence intervals for every lap time and race outcome",
    icon: "fa-solid fa-bullseye-arrow",
  },
];

export const QUICKLINKS: QuickLink[] = [
  { label: "2026 SCHEDULE", icon: "fa-sharp fa-solid fa-calendar", path: "/circuits" },
  { label: "STANDINGS", icon: "fa-sharp fa-solid fa-trophy", path: "/elo" },
  { label: "RACE SIMULATION", icon: "fa-sharp fa-solid fa-play", path: "/simulation" },
  { label: "LATEST ELO", icon: "fa-sharp fa-solid fa-chart-column", path: "/elo" },
];
