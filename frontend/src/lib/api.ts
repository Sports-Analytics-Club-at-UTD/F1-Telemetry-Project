import type { QualifyingSummary, SessionInfo, TelemetryFrame, TrackBoundaries, TrackCorner } from "./telemetry";

export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000").replace(/\/$/, "");

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = typeof body?.detail === "string" ? body.detail : response.statusText;
    throw new Error(detail || `API request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export type LoadedSession = {
  status: string;
  mode?: string;
  total_frames: number;
  total_laps?: number;
  session_info?: SessionInfo;
  track_boundaries?: {
    inner?: { x: number[]; y: number[] };
    outer?: { x: number[]; y: number[] };
    center?: { x: number[]; y: number[] };
    corridor_width_m?: number;
    sector_splits?: number[];
    drs_zones?: TrackBoundaries["drsZones"];
    finish_line?: { x: number[]; y: number[] };
    pit_lane?: { x: number[]; y: number[] };
    rotation?: number | null;
    corners?: TrackBoundaries["corners"];
  };
  detail?: unknown;
  [key: string]: unknown;
};

export type CurrentFrame = {
  frame: TelemetryFrame | null;
  frame_index: number;
  total_frames: number;
  is_playing: boolean;
  playback_speed: number;
};

/* ==================== Load Session ==================== */
export function loadSession(year: number, round: number, sessionType = "R", refresh = false) {
  return request<LoadedSession>("/api/simulation/load-session", {
    method: "POST",
    body: JSON.stringify({ year, round_number: round, session_type: sessionType, refresh }),
  });
}

export type WeekendSession = { key: string; name: string; start_utc: string };

export type Weekend = {
  year: number;
  round_number: number;
  event_name: string;
  official_name: string;
  location: string;
  country: string;
  format: string;
  total_rounds: number;
  sessions: WeekendSession[];
};

/* ==================== Fetch Weekend ==================== */
export function fetchWeekend(year: number, round?: number) {
  const query = new URLSearchParams({ year: String(year) });
  if (round != null) query.set("round_number", String(round));
  return request<Weekend>(`/api/simulation/weekend?${query}`);
}

export type LiveSession = { session_key: number; session_name: string; date_start: string; date_end: string };

export type LiveTrack = {
  complete: boolean;
  center: { x: number[]; y: number[] };
  inner: { x: number[]; y: number[] };
  outer: { x: number[]; y: number[] };
  corridor_width_m: number;
  finish_line: { x: number[]; y: number[] };
  pit_lane: { x: number[]; y: number[] };
  rotation?: number | null;
  corners: TrackCorner[];
};

export type LiveDriver = {
  driver_number: number;
  abbrev: string;
  team?: string;
  color: string;
  position?: number | null;
  lap: number;
  samples: [number, number, number][];
  // Time ms, speed, throttle, brake, gear, rpm and drs over the last few seconds
  car_samples?: number[][];
  // Lap the car is on, its start time in epoch ms and what it has completed
  lap_start?: number | null;
  current_sectors_s?: (number | null)[];
  current_minisectors?: (number | null)[][];
  speed: number;
  gear: number;
  drs: number;
  throttle: number;
  brake: number;
  gap_to_leader_s?: number | null;
  interval_s?: number | null;
  compound?: string | null;
  tyre?: number | null;
  rpm: number;
  last_lap_s?: number | null;
  best_lap_s?: number | null;
  best_lap_n?: number | null;
  sectors_s: (number | null)[];
  minisectors: (number | null)[][];
  pit_out: boolean;
  best_sectors_s?: (number | null)[];
  laps_done?: number;
  in_pit?: boolean;
  pit_count?: number;
  stints?: LiveStint[];
};

export type LiveStint = { compound: string | null; lap_start: number; lap_end: number; age_start: number };

export type RaceControlMessage = {
  date: string;
  category: string | null;
  flag: string | null;
  scope: string | null;
  sector: number | null;
  lap: number | null;
  driver: string | null;
  message: string;
};

export type PitStop = {
  date: string;
  driver: string;
  color: string;
  team: string | null;
  lap: number | null;
  lane_s: number | null;
  stop_s: number | null;
};

export type RadioClip = {
  date: string;
  driver: string;
  name: string | null;
  team: string | null;
  color: string;
  url: string;
};

export type LiveFrame = {
  t: number;
  lap: number;
  drivers: Record<string, LiveDriver>;
  weather?: TelemetryFrame["weather"];
  track_status?: TelemetryFrame["track_status"];
  race_control?: RaceControlMessage[];
  pits?: PitStop[];
};

/* ==================== Live (OpenF1) ==================== */
export const fetchLiveStatus = () => request<{ configured: boolean }>("/api/live/status");

export function fetchLiveSession(year: number, location: string, sessionName: string) {
  const query = new URLSearchParams({ year: String(year), location, session_name: sessionName });
  return request<LiveSession>(`/api/live/session?${query}`);
}

export const fetchLiveTrack = (sessionKey: number) => request<LiveTrack>(`/api/live/track?session_key=${sessionKey}`);

export function fetchLiveFrame(sessionKey: number, atIso: string) {
  const query = new URLSearchParams({ session_key: String(sessionKey), at: atIso });
  return request<LiveFrame>(`/api/live/frame?${query}`);
}

export function fetchLiveRadio(sessionKey: number, atIso: string, driver?: string) {
  const query = new URLSearchParams({ session_key: String(sessionKey), at: atIso });
  if (driver) query.set("driver", driver);
  return request<RadioClip[]>(`/api/live/radio?${query}`);
}

export type LiveLap = {
  lap: number;
  time_s: number;
  sectors_s: (number | null)[];
  segments: (number | null)[][];
  pit_out: boolean;
  pit_in: boolean;
  compound: string | null;
};

export type LiveTrace = {
  driver: string;
  lap: number;
  time_s: number;
  distance: number[];
  speed: number[];
  throttle: number[];
  brake: number[];
  gear: number[];
};

export function fetchLiveLaps(sessionKey: number, driver: string, atIso: string) {
  const query = new URLSearchParams({ session_key: String(sessionKey), driver, at: atIso });
  return request<{ driver: string; laps: LiveLap[] }>(`/api/live/laps?${query}`);
}

export function fetchLiveCar(sessionKey: number, driver: string, sinceIso: string, untilIso: string) {
  const query = new URLSearchParams({ session_key: String(sessionKey), driver, since: sinceIso, until: untilIso });
  return request<number[][]>(`/api/live/car?${query}`);
}

export function fetchLiveTrace(sessionKey: number, driver: string, lap: number) {
  const query = new URLSearchParams({ session_key: String(sessionKey), driver, lap: String(lap) });
  return request<LiveTrace>(`/api/live/trace?${query}`);
}

export type LiveDriverSeason = {
  driver_id: string;
  number: number | null;
  standing: number | null;
  points: number;
  wins: number;
  born: string;
  starts: number;
  results: (number | null)[];
  career: { wdc: number; wins: number; podiums: number; poles: number } | null;
};

export type LiveSeason = {
  year: number;
  round: number;
  updated_at: string;
  rounds: { round: number; code: string; name: string; sprint: boolean }[];
  drivers: Record<string, LiveDriverSeason>;
  career_ready: boolean;
};

/* ==================== Fetch Driver Standings ==================== */
export const fetchDriverStandings = (year?: number) =>
  request<LiveSeason>(`/api/standings/drivers${year ? `?year=${year}` : ""}`);

/* ==================== Get Current Frame ==================== */
export function getCurrentFrame() {
  return request<CurrentFrame>("/api/simulation/current-frame");
}

/* ==================== Get Qualifying Summary ==================== */
export function getQualifyingSummary() {
  return request<QualifyingSummary>("/api/qualifying/summary");
}

/* ==================== Control Playback ==================== */
export function controlPlayback(action: "play" | "pause" | "restart") {
  return request<{ status: string }>(`/api/simulation/control/${action}`, { method: "POST" });
}

/* ==================== Seek Frame ==================== */
export function seekFrame(frame: number) {
  return request<{ status: string; frame: number }>(`/api/simulation/control/seek?frame=${encodeURIComponent(frame)}`, {
    method: "POST",
  });
}

/* ==================== Set Playback Speed ==================== */
export function setPlaybackSpeed(speed: number) {
  return request<{ status: string; speed: number }>(
    `/api/simulation/control/speed?speed=${encodeURIComponent(speed)}`,
    { method: "POST" },
  );
}

export type PredictiveRaceEntry = {
  driver: string;
  constructor: string;
  grid: number;
  total_ms: number;
  total_fmt?: string;
  predicted_finish: number;
  laps: Array<{ lap: number; predicted_ms: number; predicted_fmt?: string; model?: string }>;
};

/* ==================== Fetch Predict Race ==================== */
export function fetchPredictRace(params: { circuit_ref: string; total_laps?: number }) {
  const query = new URLSearchParams({ circuit_ref: params.circuit_ref });
  if (params.total_laps != null) query.set("total_laps", String(params.total_laps));
  return request<PredictiveRaceEntry[]>(`/api/predict/race?${query}`);
}

/* ==================== Fetch Ref Lap Profile ==================== */
export function fetchRefLapProfile(year: number, round: number, sessionType = "R") {
  const query = new URLSearchParams({
    year: String(year),
    round_number: String(round),
    session_type: sessionType,
  });
  return request<{
    status?: string;
    samples?: Array<Record<string, number>>;
    reference_lap_seconds?: number | null;
    driver_abbrev?: string | null;
  }>(`/api/simulation/ref-lap-profile?${query}`);
}

/* ==================== Build Replay Web Socket ==================== */
export function buildReplayWebSocket() {
  const base = (process.env.NEXT_PUBLIC_WS_BASE_URL ?? API_BASE_URL)
    .replace(/^http/, "ws")
    .replace(/\/$/, "");
  return new WebSocket(`${base}/ws/replay`);
}

/* ==================== Replay: Live Lap Analysis ==================== */
export type LapTrace = {
  lap: number;
  start_t: number;
  end_t: number;
  time_s: number;
  pit: boolean;
  minis: number[];
  at: number[];
  speed: number[];
  throttle: number[];
  brake: number[];
  gear: number[];
};

export type LapAnalysis = {
  code: string;
  abbrev?: string;
  lap_length_m?: number;
  grid: number[];
  edges: number[];
  laps: LapTrace[];
  field: Record<string, { lap: number; end_t: number; minis: number[]; pit: boolean }[]>;
};

export function fetchLapAnalysis(code: string) {
  return request<LapAnalysis>(`/api/simulation/lap-analysis?code=${encodeURIComponent(code)}`);
}
