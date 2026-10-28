import type { LiveDriver, LiveFrame } from "./api";
import type { DriverTelemetry, TelemetryFrame } from "./telemetry";

const RENDER_LAG_MS = 3500;
const KEEP_MS = 20_000;

export type LiveCar = DriverTelemetry & Omit<LiveDriver, "samples">;

/* ==================== Live Buffer ==================== */
export class LiveBuffer {
  private samples = new Map<string, [number, number, number][]>();
  private meta: Record<string, Omit<LiveDriver, "samples">> = {};
  private extra: Pick<TelemetryFrame, "weather" | "track_status" | "lap"> = {};

  /** `clock` returns the session time (epoch ms) currently being followed */
  constructor(readonly clock: () => number) {}

  push(frame: LiveFrame) {
    const horizon = this.clock() - KEEP_MS;
    for (const [code, { samples, ...rest }] of Object.entries(frame.drivers)) {
      const buffer = this.samples.get(code) ?? [];
      const newest = buffer[buffer.length - 1]?.[0] ?? -Infinity;
      for (const s of samples) if (s[0] > newest) buffer.push(s);
      while (buffer.length > 2 && buffer[0][0] < horizon) buffer.shift();
      this.samples.set(code, buffer);
      this.meta[code] = rest;
    }
    this.extra = { weather: frame.weather, track_status: frame.track_status, lap: frame.lap };
  }

  drivers(): Record<string, Omit<LiveDriver, "samples">> {
    return this.meta;
  }

  frame(): TelemetryFrame {
    const at = this.clock() - RENDER_LAG_MS;
    const drivers: Record<string, DriverTelemetry> = {};
    for (const [code, meta] of Object.entries(this.meta)) {
      const point = interpolate(this.samples.get(code) ?? [], at);
      if (!point) continue;
      drivers[code] = {
        ...meta,
        x: point[0],
        y: point[1],
        position: meta.position ?? 99,
        color: meta.color,
        compound: meta.compound ?? undefined,
        tyre: meta.tyre ?? null,
        interval_s: meta.interval_s ?? undefined,
      };
    }
    return { t: at / 1000, ...this.extra, drivers };
  }
}

/* ==================== Interpolate ==================== */
function interpolate(samples: [number, number, number][], at: number): [number, number] | null {
  if (!samples.length) return null;
  if (at <= samples[0][0]) return [samples[0][1], samples[0][2]];
  for (let i = 1; i < samples.length; i++) {
    const [t1, x1, y1] = samples[i];
    if (at <= t1) {
      const [t0, x0, y0] = samples[i - 1];
      const k = (at - t0) / Math.max(1, t1 - t0);
      return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
    }
  }
  const last = samples[samples.length - 1];
  return [last[1], last[2]];
}
