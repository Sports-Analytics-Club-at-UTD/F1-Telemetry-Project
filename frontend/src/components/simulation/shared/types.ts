"use client";

export type DropdownOption<T extends string | number> = { value: T; label: string };

export interface DriverPosition {
  pos: number;
  code: string;
  team: string;
  color: string;
  x: number;
  y: number;
  speed: number;
  gear: number;
  lap: number;
  gap: string;
}

export interface SimFrame {
  frame: number;
  t: number;
  progress: number;
  lap: number;
  total_laps: number;
  positions: DriverPosition[];
}

export interface TrackMap {
  x: number[];
  y: number[];
  rotation: number;
}

export interface SessionInfo {
  event_name: string;
  total_laps: number;
  duration_s: number;
  driver_count: number;
}
