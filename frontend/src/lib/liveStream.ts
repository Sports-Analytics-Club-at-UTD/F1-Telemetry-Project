import {
  API_BASE_URL,
  type LapAnalysis,
  type LapTrace,
  type LiveDriver,
  type PitStop,
  type RaceControlMessage,
} from "./api";
import type { DriverTelemetry, FastestLap, TelemetryFrame } from "./telemetry";

export type LiveCar = DriverTelemetry & Omit<LiveDriver, "samples">;

// Timing, tyres and session state, sent once a second
export type LiveMeta = {
  lap?: number;
  racing: boolean;
  drivers: Record<string, LiveCar>;
  weather?: TelemetryFrame["weather"];
  track_status?: TelemetryFrame["track_status"];
  fastest_lap?: FastestLap;
  race_control: RaceControlMessage[];
  pits: PitStop[];
};

type Kinematics = { t: number; drivers: Record<string, Partial<DriverTelemetry>> };
type Message =
  | ({ type: "meta" } & LiveMeta)
  | ({ type: "frame" } & Kinematics)
  | { type: "track"; lap_length_m: number }
  | ({ type: "laps" } & LapAnalysis)
  | { type: "lap_now"; code: string; lap: LapTrace | null }
  | { type: "error"; message: string }
  | { type: "wait"; message: string };

/* ==================== Live Socket Url ==================== */
export function liveSocketUrl(sessionKey: number, delayS: number, replay?: string | null, speed = 1): string {
  const query = new URLSearchParams({ session_key: String(sessionKey), delay: String(delayS), speed: String(speed) });
  if (replay) query.set("replay", replay);
  return `${API_BASE_URL.replace(/^http/, "ws")}/api/live/ws?${query}`;
}

/* ==================== Live Stream ==================== */
// The live session as Simulation frames
export class LiveStream {
  meta: LiveMeta | null = null;
  private kin: Kinematics | null = null;
  private socket: WebSocket;
  private frameListeners = new Set<(frame: TelemetryFrame) => void>();
  private metaListeners = new Set<(meta: LiveMeta) => void>();
  private errorListeners = new Set<(message: string) => void>();
  private waitListeners = new Set<(message: string) => void>();
  // The driver whose panel is open, the engine sends their laps here
  private followed: { code: string; fn: (data: LapAnalysis) => void } | null = null;
  private laps: LapAnalysis | null = null;
  private lapNow: LapTrace | null = null;

  constructor(url: string) {
    this.socket = new WebSocket(url);
    this.socket.onmessage = (e) => {
      const msg = JSON.parse(e.data as string) as Message;
      if (msg.type === "meta") {
        this.meta = msg;
        this.metaListeners.forEach((fn) => fn(msg));
      } else if (msg.type === "frame") {
        this.kin = msg;
        const frame = this.frame();
        if (frame) this.frameListeners.forEach((fn) => fn(frame));
      } else if (msg.type === "laps" || msg.type === "lap_now") {
        if (msg.type === "laps") this.laps = msg;
        else if (msg.code === this.laps?.code) this.lapNow = msg.lap;
        this.emitLaps();
      } else if (msg.type === "wait") {
        this.waitListeners.forEach((fn) => fn(msg.message));
      } else if (msg.type === "error") {
        this.errorListeners.forEach((fn) => fn(msg.message));
      }
    };
    this.socket.onerror = () => this.errorListeners.forEach((fn) => fn("Lost the connection to the live feed"));
    this.socket.onopen = () => this.followed && this.send({ type: "follow", code: this.followed.code });
  }

  private send(msg: object) {
    if (this.socket.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(msg));
  }

  // Completed laps arrive as each finishes and the lap in progress each second
  private emitLaps() {
    const f = this.followed;
    if (!f || !this.laps || this.laps.code !== f.code) return;
    const now = this.lapNow;
    const done = now ? this.laps.laps.filter((l) => l.lap !== now.lap) : this.laps.laps;
    f.fn({ ...this.laps, laps: now ? [...done, now] : done });
  }

  // Follow one driver's laps for the lap panel
  watchLaps(code: string, fn: (data: LapAnalysis) => void) {
    const entry = { code, fn };
    this.followed = entry;
    this.laps = null;
    this.lapNow = null;
    this.send({ type: "follow", code });
    return () => {
      if (this.followed !== entry) return;
      this.followed = null;
      this.send({ type: "follow", code: null });
    };
  }

  // Current frame, positions at the viewer's time over the latest timing
  frame(): TelemetryFrame | null {
    if (!this.kin || !this.meta) return null;
    const drivers: Record<string, DriverTelemetry> = {};
    for (const [code, kin] of Object.entries(this.kin.drivers)) {
      const meta = this.meta.drivers[code];
      if (!meta) continue;
      drivers[code] = { ...meta, ...kin, abbrev: code } as DriverTelemetry;
    }
    // Gap to the leader in metres, as the Simulation frames carry it
    const leader = Object.values(drivers).find((d) => d.position === 1);
    for (const d of Object.values(drivers)) {
      d.gap_to_leader_m =
        leader && d.lap === leader.lap ? Math.max(0, Number(leader.dist ?? 0) - Number(d.dist ?? 0)) : undefined;
    }
    return {
      t: this.kin.t,
      lap: this.meta.lap,
      drivers,
      weather: this.meta.weather,
      track_status: this.meta.track_status,
      fastest_lap: this.meta.fastest_lap,
    };
  }

  onFrame(fn: (frame: TelemetryFrame) => void) {
    this.frameListeners.add(fn);
    return () => void this.frameListeners.delete(fn);
  }

  onMeta(fn: (meta: LiveMeta) => void) {
    this.metaListeners.add(fn);
    return () => void this.metaListeners.delete(fn);
  }

  // Backend is waiting out the OpenF1 request limit
  onWait(fn: (message: string) => void) {
    this.waitListeners.add(fn);
    return () => void this.waitListeners.delete(fn);
  }

  onError(fn: (message: string) => void) {
    this.errorListeners.add(fn);
    return () => void this.errorListeners.delete(fn);
  }

  close() {
    this.socket.onmessage = null;
    this.socket.onerror = null;
    this.socket.onopen = null;
    this.socket.close();
  }
}
