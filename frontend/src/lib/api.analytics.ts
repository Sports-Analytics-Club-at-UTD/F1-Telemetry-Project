
import type {
  Constructor,
  EloDriver,
  EloHistoryPoint,
  Circuit,
  PerformanceSummary,
  LapBucket,
  TelemetryCard,
  TeamTrackPerf,
  WeatherDriver,
  ReliabilityTeam,
  TrackMap,
} from "./index";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/* ==================== Helpers ==================== */

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.detail ?? `HTTP ${res.status}: ${path}`);
  }
  return res.json() as Promise<T>;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.detail ?? `HTTP ${res.status}: ${path}`);
  }
  return res.json() as Promise<T>;
}

/* ==================== Fetch Home Summary ==================== */

export const fetchHomeSummary = () =>
  get<{
    modelAccuracy: number;
    dataPoints: string;
    simulationsPerRace: string;
    circuitsTracked: number;
  }>("/api/stats/summary");

/* ==================== Fetch ELO Drivers ==================== */

export const fetchEloDrivers = () => get<EloDriver[]>("/api/elo/rankings?type=drivers");
/* ==================== Fetch ELO Constructors ==================== */
export const fetchEloConstructors = () => get<Constructor[]>("/api/elo/rankings?type=constructors");
/* ==================== Fetch ELO History ==================== */
export const fetchEloHistory = (id: string) => get<EloHistoryPoint[]>(`/api/elo/history/${id}`);

/* ==================== Fetch Head To Head ==================== */
export const fetchHeadToHead = (d1: string, d2: string) =>
  post<{ d1WinProb: number; d2WinProb: number; ratingDelta: number }>("/api/elo/head-to-head", {
    d1,
    d2,
  });

/* ==================== Fetch Constructor Standings ==================== */

export const fetchConstructorStandings = () => get<Constructor[]>("/api/constructors/standings");
/* ==================== Fetch Constructor Technical ==================== */
export const fetchConstructorTechnical = (id: string) =>
  get<unknown>(`/api/constructors/${id}/technical`);
/* ==================== Fetch Constructor Developments ==================== */
export const fetchConstructorDevelopments = () => get<unknown[]>("/api/constructors/developments");

/* ==================== Fetch Circuit List ==================== */

export const fetchCircuitList = () => get<string[]>("/api/circuits");
/* ==================== Fetch Circuit ==================== */
export const fetchCircuit = (id: string) => get<Circuit>(`/api/circuits/${id}`);
/* ==================== Fetch Circuit Weather ==================== */
export const fetchCircuitWeather = (id: string) => get<unknown>(`/api/circuits/${id}/weather`);

/* ==================== Fetch Performance Summary ==================== */

export const fetchPerformanceSummary = () => get<PerformanceSummary>("/api/performance/summary");
/* ==================== Fetch Lap Distribution ==================== */
export const fetchLapDistribution = () => get<LapBucket[]>("/api/performance/lap-distribution");
/* ==================== Fetch Sector Times ==================== */
export const fetchSectorTimes = () => get<unknown[]>("/api/performance/sector-times");
/* ==================== Fetch Performance Insights ==================== */
export const fetchPerformanceInsights = () => get<unknown[]>("/api/performance/insights");
/* ==================== Fetch Lap Times ==================== */
export const fetchLapTimes = (driver: string) =>
  get<unknown[]>(`/api/performance/lap-times?driver=${driver}`);

/* ==================== Fetch Telemetry Summary ==================== */

export const fetchTelemetrySummary = () => get<TelemetryCard[]>("/api/telemetry/summary");
/* ==================== Fetch Track Performance ==================== */
export const fetchTrackPerformance = () => get<TeamTrackPerf[]>("/api/telemetry/track-performance");
/* ==================== Fetch Weather Conditions ==================== */
export const fetchWeatherConditions = () =>
  get<WeatherDriver[]>("/api/telemetry/weather-conditions");
/* ==================== Fetch Reliability ==================== */
export const fetchReliability = () => get<ReliabilityTeam[]>("/api/telemetry/reliability");
/* ==================== Fetch Prediction Model ==================== */
export const fetchPredictionModel = () => get<unknown>("/api/telemetry/prediction-model");

/* ==================== Load Simulation Session ==================== */

export const loadSimulationSession = (year: number, round: number, sessionType: string) =>
  post<{
    session_id: string;
    event_name: string;
    total_laps: number;
    duration_s: number;
    driver_count: number;
  }>("/api/simulation/load-session", { year, round, session_type: sessionType });

/* ==================== Fetch Track Map ==================== */
export const fetchTrackMap = (sessionId: string) =>
  get<TrackMap>(`/api/simulation/${sessionId}/track`);

// WebSocket factory — call this after loadSimulationSession
/* ==================== Create Simulation Web Socket ==================== */
export function createSimulationWebSocket(sessionId: string): WebSocket {
  const wsBase = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(
    /^http/,
    "ws",
  );
  return new WebSocket(`${wsBase}/ws/simulation/${sessionId}`);
}

/* ==================== Fetch Drivers ==================== */

export const fetchDrivers = () => get<unknown[]>("/api/drivers");
/* ==================== Fetch Driver ==================== */
export const fetchDriver = (id: string) => get<unknown>(`/api/drivers/${id}`);
/* ==================== Fetch Season Standings ==================== */
export const fetchSeasonStandings = () => get<unknown[]>("/api/drivers/season-standings");
