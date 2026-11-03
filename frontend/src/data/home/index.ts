import { Activity, CalendarDays, Crosshair, Database, Dices, Gauge, Map, Play, Radio, Signal, Target, TrendingUp, Trophy, type LucideIcon } from "lucide-react";

export type HomeFeature = {
  icon: LucideIcon;
  title: string;
  desc: string;
};

export type KeyFeature = {
  title: string;
  desc: string;
  icon: LucideIcon;
};

export type QuickLink = {
  label: string;
  desc: string;
  icon: LucideIcon;
  path: string;
};

export const FEATURES: HomeFeature[] = [
  {
    icon: Target,
    title: "Precision Analytics",
    desc: "ML algorithms predict race outcomes with industry-leading accuracy.",
  },
  {
    icon: Activity,
    title: "Real-Time Telemetry",
    desc: "Live data integration with instant updates from every race session worldwide.",
  },
  {
    icon: Database,
    title: "Historical Depth",
    desc: "Comprehensive database spanning the entire modern Formula 1 era.",
  },
];

export const KEY_FEATURES: KeyFeature[] = [
  {
    title: "Custom ELO Rating System",
    desc: "Adapted for F1's unique grid dynamics and teammate comparisons",
    icon: TrendingUp,
  },
  {
    title: "Race Simulation Engine",
    desc: "10,000 runs per race weekend",
    icon: Dices,
  },
  {
    title: "Telemetry Analysis",
    desc: "Sector-by-sector car performance breakdown",
    icon: Signal,
  },
  {
    title: "Circuit Database",
    desc: "Detailed maps, sector profiles and apex speeds for 24 circuits",
    icon: Map,
  },
  {
    title: "Driver & Team Profiles",
    desc: "Career stats, error analysis and wet-weather skill ratings",
    icon: Gauge,
  },
  {
    title: "Prediction Error Margins",
    desc: "Confidence intervals for every lap time and race outcome",
    icon: Crosshair,
  },
];

export const QUICKLINKS: QuickLink[] = [
  { label: "Live", desc: "Follow the race weekend", icon: Radio, path: "/live" },
  { label: "2026 Schedule", desc: "Full calendar", icon: CalendarDays, path: "/circuits" },
  { label: "Standings", desc: "Drivers' championship", icon: Trophy, path: "/drivers" },
  { label: "Race Simulation", desc: "Replay and what-if", icon: Play, path: "/simulation" },
  { label: "Latest ELO", desc: "Career ratings", icon: TrendingUp, path: "/elo" },
];
