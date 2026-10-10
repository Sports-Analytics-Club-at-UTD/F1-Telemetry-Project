export type WhatIfWeather = "dry" | "light_rain" | "heavy_rain";
export type WhatIfStrategy = "aggressive" | "balanced" | "conservative";
export type WhatIfTyre = "soft_two_stop" | "medium_two_stop" | "hard_one_stop";
export type WhatIfSafetyCar = "none" | "single" | "multiple";

export type LeaderboardFinishRow = {
  code: string;
  pos: number;
  name: string;
  team?: string;
  color?: string;
  carNo?: string | number;
  laps?: number;
  finish_time_seconds?: number | null;
  timeDisplay?: string | null;
  slotPct?: number;
};

export type WhatIfOutcome = {
  actualPodium: Array<{ code: string; place: number; name: string }>;
  actualLeaderboard?: LeaderboardFinishRow[];
  scenarioLeaderboard: LeaderboardFinishRow[];
  predictedWinPct: Array<{ code: string; name: string; winPct: number }>;
  predictedPodium: Array<{ code: string; name: string; probability: number }>;
  scenarioLocked?: boolean;
  blurb: string;
  paceNote: string;
};

export const WHAT_IF_WEATHER_OPTIONS: Array<{ value: WhatIfWeather; label: string }> = [
  { value: "dry", label: "Dry" },
  { value: "light_rain", label: "Light rain" },
  { value: "heavy_rain", label: "Heavy rain" },
];

export const WHAT_IF_STRATEGY_OPTIONS: Array<{ value: WhatIfStrategy; label: string }> = [
  { value: "aggressive", label: "Aggressive" },
  { value: "balanced", label: "Balanced" },
  { value: "conservative", label: "Conservative" },
];

export const WHAT_IF_TYRE_OPTIONS: Array<{ value: WhatIfTyre; label: string }> = [
  { value: "soft_two_stop", label: "Soft · two stop" },
  { value: "medium_two_stop", label: "Medium · two stop" },
  { value: "hard_one_stop", label: "Hard · one stop" },
];

export const WHAT_IF_SC_OPTIONS: Array<{ value: WhatIfSafetyCar; label: string }> = [
  { value: "none", label: "No safety car" },
  { value: "single", label: "One safety car" },
  { value: "multiple", label: "Multiple safety cars" },
];

export const DRIVER_NAME: Record<string, string> = {
  ALB: "Alexander Albon",
  ALO: "Fernando Alonso",
  ANT: "Andrea Kimi Antonelli",
  BEA: "Oliver Bearman",
  BOR: "Gabriel Bortoleto",
  BOT: "Valtteri Bottas",
  COL: "Franco Colapinto",
  DOO: "Jack Doohan",
  GAS: "Pierre Gasly",
  HAD: "Isack Hadjar",
  HAM: "Lewis Hamilton",
  HUL: "Nico Hulkenberg",
  LAW: "Liam Lawson",
  LEC: "Charles Leclerc",
  LIN: "Arvid Lindblad",
  NOR: "Lando Norris",
  OCO: "Esteban Ocon",
  PER: "Sergio Perez",
  PIA: "Oscar Piastri",
  RIC: "Daniel Ricciardo",
  RUS: "George Russell",
  SAI: "Carlos Sainz",
  SAR: "Logan Sargeant",
  STR: "Lance Stroll",
  TSU: "Yuki Tsunoda",
  VER: "Max Verstappen",
};
