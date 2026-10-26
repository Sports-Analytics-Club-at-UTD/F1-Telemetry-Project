import { simulationYearsDescending } from "@/lib/simulationSchedule";
import type { DropdownOption } from "@/components/simulation/shared/types";

export const YEARS = simulationYearsDescending();

export const SESSION_TYPE_OPTIONS: DropdownOption<string>[] = [
  { value: "R", label: "Race" },
  { value: "Q", label: "Qualifying" },
  { value: "S", label: "Sprint" },
];

export const SESSION_SELECT_CLS = "w-full bg-transparent p-0 text-paper text-[14px] font-plex-mono uppercase tracking-[0.06em] outline-none cursor-pointer transition-colors duration-300 hover:text-red";


export const WHAT_IF_TAB_SESSION_YEAR = 2024;
export const WHAT_IF_TAB_SESSION_ROUND = 4;

