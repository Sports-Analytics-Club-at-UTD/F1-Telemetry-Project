
export const ACCURACY_OVERALL = [
  { label: "Race Winner", pct: 91.8, delta: "+2.1% vs last season", color: "var(--color-f1-red)" },
  {
    label: "Podium (Top 3)",
    pct: 87.3,
    delta: "+1.8% vs last season",
    color: "var(--color-f1-steel)",
  },
  {
    label: "Points Finish",
    pct: 93.4,
    delta: "+0.9% vs last season",
    color: "var(--color-f1-lav)",
  },
  {
    label: "DNF Prediction",
    pct: 76.4,
    delta: "−0.4% vs last season",
    color: "var(--color-f1-egg)",
  },
  {
    label: "Qualifying P1",
    pct: 89.1,
    delta: "+3.2% vs last season",
    color: "var(--color-f1-green)",
  },
  {
    label: "Fastest Lap",
    pct: 72.6,
    delta: "+1.1% vs last season",
    color: "var(--color-f1-amber)",
  },
];

export const FEATURE_IMPORTANCE = [
  { feature: "Qualifying Pace (sector composite)", importance: 94, category: "pace" },
  { feature: "ELO Rating (current season)", importance: 88, category: "elo" },
  { feature: "Tyre Degradation Rate", importance: 81, category: "tyre" },
  { feature: "Wet Weather Skill Index", importance: 76, category: "conditions" },
  { feature: "Teammate Delta (season avg)", importance: 74, category: "elo" },
  { feature: "Start Reaction Time", importance: 68, category: "pace" },
  { feature: "Safety Car Probability", importance: 61, category: "conditions" },
  { feature: "Grid Penalty History", importance: 55, category: "elo" },
  { feature: "Circuit Type Preference", importance: 52, category: "pace" },
  { feature: "DNF Rate (trailing 3 seasons)", importance: 48, category: "reliability" },
];

export const CIRCUIT_BREAKDOWN = [
  { circuit: "Monaco", accuracy: 88.4, error: "+0.34s", difficulty: "Hard" },
  { circuit: "Silverstone", accuracy: 93.1, error: "+0.18s", difficulty: "Medium" },
  { circuit: "Monza", accuracy: 91.7, error: "+0.22s", difficulty: "Medium" },
  { circuit: "Spa", accuracy: 82.3, error: "+0.51s", difficulty: "Hard" },
  { circuit: "Suzuka", accuracy: 94.2, error: "+0.14s", difficulty: "Low" },
  { circuit: "Singapore", accuracy: 85.6, error: "+0.43s", difficulty: "Hard" },
  { circuit: "Abu Dhabi", accuracy: 95.1, error: "+0.11s", difficulty: "Low" },
  { circuit: "Austin", accuracy: 90.8, error: "+0.25s", difficulty: "Medium" },
];

export const ELO_WEIGHTS = [
  { factor: "Race Finish Position", weight: 0.35, desc: "Strongest single signal" },
  { factor: "Qualifying vs Expected", weight: 0.22, desc: "Pure pace indicator" },
  { factor: "Teammate Differential", weight: 0.18, desc: "Normalises car advantage" },
  { factor: "DNF Penalty", weight: 0.12, desc: "Partial credit for non-fault DNFs" },
  { factor: "Wet Race Multiplier", weight: 0.08, desc: "1.4× sensitivity in wet conditions" },
  { factor: "Grid Penalty Adjustment", weight: 0.05, desc: "Compensates for penalties applied" },
];

export const CATEGORY_COLORS: Record<string, string> = {
  pace: "var(--color-f1-red)",
  elo: "var(--color-f1-steel)",
  tyre: "var(--color-f1-amber)",
  conditions: "var(--color-f1-lav)",
  reliability: "var(--color-f1-danger)",
};

export const DIFFICULTY_COLORS: Record<string, string> = {
  Hard: "var(--color-f1-danger)",
  Medium: "var(--color-f1-amber)",
  Low: "var(--color-f1-green)",
};

export const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    icon: "fa-solid fa-database",
    label: "Data Ingestion",
    desc: "FastF1 telemetry, lap times, sector data, tyre info ingested per session",
  },
  {
    step: "02",
    icon: "fa-solid fa-sliders",
    label: "Feature Engineering",
    desc: "120+ computed features: ELO scores, rolling averages, circuit fingerprints",
  },
  {
    step: "03",
    icon: "fa-solid fa-brain",
    label: "Gradient Boost",
    desc: "XGBoost ensemble trained on 5 seasons — 480 races, 9,600 driver sessions",
  },
  {
    step: "04",
    icon: "fa-solid fa-dice",
    label: "Race Simulation",
    desc: "10,000 stochastic simulations per race weekend produce probability distributions",
  },
];

export const TRAINING_SUMMARY_STATS = [
  { value: "5", label: "Seasons", sub: "2019–2024", color: "var(--color-f1-red)" },
  { value: "480", label: "Races", sub: "training + holdout", color: "var(--color-f1-steel)" },
  {
    value: "9,600",
    label: "Driver Sessions",
    sub: "per-race observations",
    color: "var(--color-f1-lav)",
  },
  { value: "120+", label: "Features", sub: "engineered inputs", color: "var(--color-f1-egg)" },
  {
    value: "1.2M",
    label: "Telemetry Points",
    sub: "FastF1 ingested",
    color: "var(--color-f1-green)",
  },
  {
    value: "80/20",
    label: "Train/Test Split",
    sub: "stratified by season",
    color: "var(--color-f1-amber)",
  },
];
