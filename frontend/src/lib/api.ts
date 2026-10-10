import type { QualifyingSummary, SessionInfo, TelemetryFrame, TrackBoundaries } from "./telemetry";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000"
).replace(/\/$/, "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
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
  return request<{ status: string; frame: number }>(
    `/api/simulation/control/seek?frame=${encodeURIComponent(frame)}`,
    { method: "POST" },
  );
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
  const configured = process.env.NEXT_PUBLIC_WS_BASE_URL;
  const base = configured
    ? configured.replace(/^http/, "ws").replace(/\/$/, "")
    : `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.hostname}:8000`;
  return new WebSocket(`${base}/ws/replay`);
}
