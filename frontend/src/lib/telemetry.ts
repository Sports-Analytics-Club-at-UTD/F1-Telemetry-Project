export type PointSeries = { x: number[]; y: number[] };

export type TrackBoundaries = {
  inner: PointSeries;
  outer: PointSeries;
  center: PointSeries;
  corridorWidthM?: number;
  sectorSplits?: number[];
  drsZones?: Array<{ start: number; end: number; [key: string]: unknown }>;
  finishLine?: PointSeries;
  pitLane?: PointSeries;
  rotation?: number | null;
  corners?: TrackCorner[];
};

export type TrackCorner = { number: number; letter: string; x: number; y: number; angle: number };

export type DriverTelemetry = {
  abbrev?: string;
  position?: number;
  grid_position?: number;
  lap?: number;
  speed: number;
  gear: number;
  drs: number;
  throttle: number;
  brake: number;
  x: number;
  y: number;
  dist?: number;
  gap_to_leader_m?: number;
  team?: string;
  color: string;
  compound?: string;
  tyre?: number | null;
  finish_time_seconds?: number | null;
  pit_stops?: number;
  finished?: boolean;
  out?: boolean;
  pitting?: boolean;
  [key: string]: unknown;
};

export type FastestLap = {
  abbrev?: string;
  lap?: number;
  time_seconds?: number;
} | null;

export type SessionInfo = {
  event_name?: string;
  round?: number;
  country?: string;
  location?: string;
  date?: string;
  total_laps?: number;
  duration_s?: number;
  driver_count?: number;
  fastest_lap?: FastestLap;
  [key: string]: unknown;
};

export type TelemetryFrame = {
  time?: number;
  t?: number;
  lap?: number;
  drivers: Record<string, DriverTelemetry>;
  fastest_lap?: FastestLap;
  predictive_gap_model?: boolean;
  weather?: {
    air_temp?: number;
    track_temp?: number;
    humidity?: number;
    pressure?: number;
    wind_speed?: number;
    wind_direction?: number;
    rainfall?: number;
    rain_state?: string;
    [key: string]: unknown;
  };
  track_status?: { status: string; message: string; [key: string]: unknown };
  safety_car?: { x: number; y: number; [key: string]: unknown } | null;
  [key: string]: unknown;
};

export type QualifyingSegmentFrame = {
  t: number;
  telemetry: { speed: number; gear: number; drs: number; [key: string]: unknown };
};

export type QualifyingSummary = {
  results: Array<{
    code: string;
    full_name: string;
    position: number;
    Q1?: string | null;
    Q2?: string | null;
    Q3?: string | null;
  }>;
  telemetry: Record<
    string,
    { full_name?: string; segments?: Record<string, QualifyingSegmentFrame[]> }
  >;
  session_info?: SessionInfo;
  summary?: { max_frames?: number };
};
