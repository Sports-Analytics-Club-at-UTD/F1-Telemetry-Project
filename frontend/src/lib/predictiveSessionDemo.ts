import type { PredictiveRaceEntry } from "./api";
import type { SessionInfo, TelemetryFrame, TrackBoundaries } from "./telemetry";

export const austriaRef = { year: 2024, round: 11 };
export const predictiveAustriaCircuitRef = "red_bull_ring";
export const demoSession: SessionInfo = {
  event_name: "Austrian Grand Prix",
  round: 11,
  country: "Austria",
  location: "Spielberg",
  total_laps: 71,
  driver_count: 22,
};

const pointCount = 160;
const angles = Array.from({ length: pointCount }, (_, index) => (index / pointCount) * Math.PI * 2);
/* ==================== Series ==================== */
const series = (radius: number) => ({
  x: angles.map((angle) => Math.cos(angle) * radius),
  y: angles.map((angle) => Math.sin(angle) * radius * 0.62),
});

export const ellipseTrack: TrackBoundaries = {
  inner: series(760),
  outer: series(1240),
  center: series(1000),
  corridorWidthM: 240,
  sectorSplits: [0.31, 0.68],
  drsZones: [
    { start: 0.06, end: 0.2 },
    { start: 0.58, end: 0.7 },
  ],
  finishLine: { x: [-30, 30], y: [-10, 10] },
};

type GridDriver = {
  driver: string;
  constructor: string;
  grid: number;
  predicted_finish: number;
  laps: Array<{ lap: number; predicted_ms: number }>;
  total_ms: number;
};

const DRIVER_META: Record<string, { code: string; team: string; color: string }> = {
  antonelli: { code: "ANT", team: "Mercedes", color: "#27F4D2" },
  hamilton: { code: "HAM", team: "Ferrari", color: "#E8002D" },
  russell: { code: "RUS", team: "Mercedes", color: "#27F4D2" },
  leclerc: { code: "LEC", team: "Ferrari", color: "#E8002D" },
  norris: { code: "NOR", team: "McLaren", color: "#FF8000" },
  piastri: { code: "PIA", team: "McLaren", color: "#FF8000" },
  max_verstappen: { code: "VER", team: "Red Bull Racing", color: "#3671C6" },
  gasly: { code: "GAS", team: "Alpine", color: "#0093CC" },
  hadjar: { code: "HAD", team: "Red Bull Racing", color: "#3671C6" },
  lawson: { code: "LAW", team: "Racing Bulls", color: "#6692FF" },
  bearman: { code: "BEA", team: "Haas", color: "#B6BABD" },
  colapinto: { code: "COL", team: "Alpine", color: "#0093CC" },
  lindblad: { code: "LIN", team: "Racing Bulls", color: "#6692FF" },
  sainz: { code: "SAI", team: "Williams", color: "#64C4FF" },
  albon: { code: "ALB", team: "Williams", color: "#64C4FF" },
  ocon: { code: "OCO", team: "Haas", color: "#B6BABD" },
  bortoleto: { code: "BOR", team: "Audi", color: "#BB0A21" },
  alonso: { code: "ALO", team: "Aston Martin", color: "#229971" },
  stroll: { code: "STR", team: "Aston Martin", color: "#229971" },
  hulkenberg: { code: "HUL", team: "Audi", color: "#BB0A21" },
  perez: { code: "PER", team: "Cadillac", color: "#58585B" },
  bottas: { code: "BOT", team: "Cadillac", color: "#58585B" },
};

/* ==================== Bundled Grid ==================== */
function bundledGrid(): GridDriver[] {
  const drivers = Object.keys(DRIVER_META);
  return drivers.map((driver, index) => {
    const grid = index + 1;
    const laps = Array.from({ length: 71 }, (_, lapIndex) => ({
      lap: lapIndex + 1,
      predicted_ms: Math.round(78_000 + grid * 24 + ((lapIndex + grid) % 7) * 38),
    }));
    return {
      driver,
      constructor: DRIVER_META[driver].team,
      grid,
      predicted_finish: grid,
      laps,
      total_ms: laps.reduce((sum, lap) => sum + lap.predicted_ms, 0),
    };
  });
}

let raceGrid = bundledGrid();
let referenceProfile: {
  samples: Array<Record<string, number>>;
  reference_lap_seconds: number | null;
  driver_abbrev: string | null;
} | null = null;

/* ==================== Reset Predictive Race Grid To Bundled ==================== */
export function resetPredictiveRaceGridToBundled() {
  raceGrid = bundledGrid();
}

/* ==================== Set Predictive Race Grid From Payload ==================== */
export function setPredictiveRaceGridFromPayload(payload: PredictiveRaceEntry[]): boolean {
  if (!Array.isArray(payload) || payload.length < 3) return false;
  const parsed = payload.filter(
    (row) =>
      typeof row.driver === "string" &&
      Array.isArray(row.laps) &&
      row.laps.length > 0 &&
      row.laps.every((lap) => Number.isFinite(lap.predicted_ms)),
  ) as GridDriver[];
  if (parsed.length < 3) return false;
  raceGrid = parsed.sort((a, b) => a.predicted_finish - b.predicted_finish);
  return true;
}

/* ==================== Refresh Predictive Winner Cache ==================== */
export function refreshPredictiveWinnerCache() {
  raceGrid = [...raceGrid].sort((a, b) => a.total_ms - b.total_ms);
}

/* ==================== Get Demo Laps ==================== */
export function getDemoLaps(): number {
  return Math.max(1, ...raceGrid.map((driver) => driver.laps.length));
}

/* ==================== Get Predictive Frame Count ==================== */
export function getPredictiveFrameCount(): number {
  return getDemoLaps() * 12 + 1;
}

/* ==================== Get Winner Race S ==================== */
export function getWinnerRaceS(): number {
  const winner = raceGrid[0];
  return winner ? winner.laps.reduce((sum, lap) => sum + lap.predicted_ms / 1000, 0) : 71 * 78;
}

/* ==================== Is Demo Race ==================== */
export function isDemoRace(year: number, round: number, sessionType: string): boolean {
  return year === 2026 && round === 11 && sessionType === "R";
}

/* ==================== Set Ref Profile ==================== */
export function setRefProfile(
  profile: {
    samples: Array<Record<string, number>>;
    reference_lap_seconds: number | null;
    driver_abbrev: string | null;
  } | null,
) {
  referenceProfile = profile;
}

/* ==================== Track From Load ==================== */
export function trackFromLoad(payload: unknown): TrackBoundaries | null {
  if (!payload || typeof payload !== "object") return null;
  const raw = (payload as { track_boundaries?: Record<string, unknown> }).track_boundaries;
  if (!raw) return null;
  const points = (value: unknown) =>
    value && typeof value === "object" ? (value as { x: number[]; y: number[] }) : { x: [], y: [] };
  const center = points(raw.center);
  if (center.x.length < 2 || center.y.length < 2) return null;
  return {
    inner: points(raw.inner),
    outer: points(raw.outer),
    center,
    corridorWidthM: typeof raw.corridor_width_m === "number" ? raw.corridor_width_m : 220,
    sectorSplits: Array.isArray(raw.sector_splits) ? (raw.sector_splits as number[]) : [],
    drsZones: Array.isArray(raw.drs_zones) ? (raw.drs_zones as TrackBoundaries["drsZones"]) : [],
    finishLine: points(raw.finish_line),
    pitLane: points(raw.pit_lane),
  };
}

/* ==================== Interpolate Series ==================== */
function interpolateSeries(points: { x: number[]; y: number[] }, progress: number) {
  const count = Math.min(points.x.length, points.y.length);
  if (count < 2)
    return {
      x: Math.cos(progress * Math.PI * 2) * 1000,
      y: Math.sin(progress * Math.PI * 2) * 620,
    };
  const scaled = (((progress % 1) + 1) % 1) * count;
  const index = Math.floor(scaled) % count;
  const next = (index + 1) % count;
  const blend = scaled - Math.floor(scaled);
  return {
    x: points.x[index] + (points.x[next] - points.x[index]) * blend,
    y: points.y[index] + (points.y[next] - points.y[index]) * blend,
  };
}

/* ==================== Elapsed At ==================== */
function elapsedAt(driver: GridDriver, timeSeconds: number) {
  let remaining = timeSeconds;
  let lap = 0;
  let lapProgress = 0;
  for (const entry of driver.laps) {
    const duration = entry.predicted_ms / 1000;
    if (remaining < duration) {
      lapProgress = duration > 0 ? remaining / duration : 0;
      break;
    }
    remaining -= duration;
    lap += 1;
  }
  return { completedLaps: lap, lapProgress };
}

/* ==================== Build Demo Frame ==================== */
export function buildDemoFrame(track: TrackBoundaries, frameIndex: number): TelemetryFrame {
  const frameCount = getPredictiveFrameCount();
  const fraction = Math.max(0, Math.min(1, frameIndex / Math.max(1, frameCount - 1)));
  const raceTime = getWinnerRaceS() * fraction;
  const center = track.center.x.length > 1 ? track.center : ellipseTrack.center;
  const circuitLength =
    center.x.reduce((sum, x, index) => {
      if (index === 0) return sum;
      return sum + Math.hypot(x - center.x[index - 1], center.y[index] - center.y[index - 1]);
    }, 0) || 5000;
  const progressRows = raceGrid
    .map((row) => {
      const elapsed = elapsedAt(row, raceTime);
      const progress = Math.min(row.laps.length, elapsed.completedLaps + elapsed.lapProgress);
      return { row, progress, elapsed };
    })
    .sort((a, b) => b.progress - a.progress || a.row.grid - b.row.grid);
  const leaderProgress = progressRows[0]?.progress ?? 0;
  const drivers = Object.fromEntries(
    progressRows.map(({ row, progress, elapsed }, index) => {
      const meta = DRIVER_META[row.driver] ?? {
        code: row.driver.slice(0, 3).toUpperCase(),
        team: row.constructor,
        color: "#9ca3af",
      };
      const point = interpolateSeries(center, progress);
      const lapNumber = Math.min(row.laps.length, elapsed.completedLaps + 1);
      const gap = Math.max(0, leaderProgress - progress) * circuitLength;
      const completed = progress >= row.laps.length;
      return [
        String(row.grid),
        {
          abbrev: meta.code,
          position: index + 1,
          grid_position: row.grid,
          lap: lapNumber,
          speed: 245 + Math.sin(progress * Math.PI * 12) * 65,
          gear: 5 + Math.round(Math.sin(progress * Math.PI * 8) * 3),
          drs: Math.sin(progress * Math.PI * 12) > 0.65 ? 10 : 0,
          throttle: Math.max(0, Math.min(100, 72 + Math.sin(progress * Math.PI * 10) * 28)),
          brake: Math.max(0, Math.min(1, Math.max(0, -Math.sin(progress * Math.PI * 10)) * 0.85)),
          dist: (progress % 1) * circuitLength,
          gap_to_leader_m: gap,
          team: meta.team,
          color: meta.color,
          compound: "MEDIUM",
          tyre: 1,
          finish_time_seconds: completed ? row.total_ms / 1000 : null,
          x: point.x,
          y: point.y,
        },
      ];
    }),
  );
  const leaderLaps = progressRows[0]?.elapsed.completedLaps ?? 0;
  return {
    time: raceTime,
    t: raceTime,
    lap: Math.min(getDemoLaps(), leaderLaps + 1),
    drivers,
    predictive_gap_model: true,
    weather: { air_temp: 21, track_temp: 32, humidity: 48, wind_speed: 2.4, rain_state: "Dry" },
    track_status: { status: "1", message: "AllClear" },
  };
}
