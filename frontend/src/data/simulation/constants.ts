import { SLATE } from "@/components/layout";
import { simulationYearsDescending } from "@/lib/simulationSchedule";
import type { DropdownOption } from "@/components/simulation/shared/types";

export const YEARS = simulationYearsDescending();

export const SESSION_TYPE_OPTIONS: DropdownOption<string>[] = [
  { value: "R", label: "Race" },
  { value: "Q", label: "Qualifying" },
  { value: "S", label: "Sprint" },
];

// prettier-ignore
export const SESSION_SELECT_CLS = "w-full py-[9px] px-3 rounded-lg bg-f1-card border border-[rgba(85, 65, 60, 0.4)] text-white text-[17px] font-alumni-sans outline-none";

export const LB_POS_UP = "#86efac";
export const LB_POS_DOWN = "#fca5a5";
export const LB_SCENARIO_SLOT = "#a5b4fc";
export const LB_SCENARIO_TIME_DASH = SLATE;

export const WHAT_IF_TAB_SESSION_YEAR = 2024;
export const WHAT_IF_TAB_SESSION_ROUND = 4;

export const WHAT_IF_LOAD_MS = 3000;
export const WHAT_IF_SCENARIO_HOLD_MS = 2000;
export const WHAT_IF_SCENARIO_ANIM_MS = 2800;
export const SCENARIO_ROW_FLIP_MS = 1800;
export const F1_RACE_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1] as const;
