import type { TrackCorner } from "@/lib/telemetry";
import { KERB_TURN_RAD, KERB_WINDOW_DM } from "@/data/simulation/track";

export type Pt = { x: number; y: number };

type Series = { x: number[]; y: number[] };

export type TrackInput = {
  inner: Series;
  outer: Series;
  center?: Series;
  pitLane?: Series;
  sectorSplits?: number[];
  rotation?: number | null;
  corners?: TrackCorner[];
};

export type TrackGeometry = {
  centre: Pt[];
  // Unit normals to the left of the direction of travel, one per centre point
  normals: Pt[];
  // How far each side of the road reaches before folding over in a bend, left then right
  room: [number, number][];
  pit: Pt[];
  pitNormals: Pt[];
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
  sectors: [number, number][];
  kerbs: [number, number][];
  // Which way each kerbed corner turns, 1 to the left normal and minus 1 to the right
  kerbSides: number[];
  corners: { label: string; at: Pt; dir: Pt }[];
  toMap: (x: number, y: number) => Pt;
};

const toPts = (s: Series | undefined): Pt[] => {
  if (!s) return [];
  const n = Math.min(s.x.length, s.y.length);
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) out.push({ x: s.x[i], y: s.y[i] });
  return out;
};

/* ==================== Build Track Geometry ==================== */
export function buildTrackGeometry(tb: TrackInput | undefined): TrackGeometry | null {
  if (!tb) return null;
  let world = toPts(tb.center);
  if (world.length < 3) {
    const inner = toPts(tb.inner);
    const outer = toPts(tb.outer);
    world = inner.slice(0, outer.length).map((p, i) => ({ x: (p.x + outer[i].x) / 2, y: (p.y + outer[i].y) / 2 }));
  }
  if (world.length < 3) return null;

  const rot = ((typeof tb.rotation === "number" ? tb.rotation : 90) * Math.PI) / 180;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const toMap = (x: number, y: number): Pt => ({ x: x * c - y * s, y: -(x * s + y * c) });

  const centre = world.map((p) => toMap(p.x, p.y));
  const pit = toPts(tb.pitLane).map((p) => toMap(p.x, p.y));
  const n = centre.length;

  const bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  for (const p of [...centre, ...pit]) {
    bounds.minX = Math.min(bounds.minX, p.x);
    bounds.maxX = Math.max(bounds.maxX, p.x);
    bounds.minY = Math.min(bounds.minY, p.y);
    bounds.maxY = Math.max(bounds.maxY, p.y);
  }

  const splits = (tb.sectorSplits ?? []).filter((f) => f > 0 && f < 1).sort((a, b) => a - b);
  const iA = Math.max(1, Math.round((splits[0] ?? 1 / 3) * (n - 1)));
  const iB = Math.max(iA + 1, Math.round((splits[1] ?? 2 / 3) * (n - 1)));
  const sectors: [number, number][] = [
    [0, iA],
    [iA, iB],
    [iB, n - 1],
  ];

  let lap = 0;
  for (let i = 1; i < n; i++) lap += Math.hypot(centre[i].x - centre[i - 1].x, centre[i].y - centre[i - 1].y);
  const spacing = lap / n || 1;
  const w = Math.max(2, Math.round(KERB_WINDOW_DM / spacing));
  const at = (i: number) => centre[((i % n) + n) % n];
  const kerbs: [number, number][] = [];
  let runStart = -1;
  for (let i = 0; i <= n; i++) {
    let corner = false;
    if (i < n) {
      const a = at(i - w);
      const b = at(i);
      const d = at(i + w);
      let turn = Math.atan2(d.y - b.y, d.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
      if (turn > Math.PI) turn -= Math.PI * 2;
      if (turn < -Math.PI) turn += Math.PI * 2;
      corner = Math.abs(turn) > KERB_TURN_RAD;
    }
    if (corner && runStart < 0) runStart = i;
    if (!corner && runStart >= 0) {
      if (i - runStart > w / 2) kerbs.push([runStart, i - 1]);
      runStart = -1;
    }
  }

  const normals = centre.map((_, i) => {
    const a = at(i - 1);
    const b = at(i + 1);
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
  });
  // Bend radius over a short window, inside offsets beyond it cross over themselves
  const room = centre.map((_, i): [number, number] => {
    const a = at(i - w);
    const b = at(i);
    const d = at(i + w);
    const turn = Math.atan2(
      (b.x - a.x) * (d.y - b.y) - (b.y - a.y) * (d.x - b.x),
      (b.x - a.x) * (d.x - b.x) + (b.y - a.y) * (d.y - b.y),
    );
    const radius = Math.abs(turn) > 1e-3 ? (spacing * 2 * w) / Math.abs(turn) : Infinity;
    return turn > 0 ? [radius * 0.6, Infinity] : [Infinity, radius * 0.6];
  });
  const kerbSides = kerbs.map(([from, to]) => {
    let turn = 0;
    for (let i = from; i <= to; i++) {
      const a = at(i - w);
      const b = at(i);
      const d = at(i + w);
      turn += (b.x - a.x) * (d.y - b.y) - (b.y - a.y) * (d.x - b.x);
    }
    return turn >= 0 ? 1 : -1;
  });

  const corners = (tb.corners ?? []).map((k) => {
    const p = toMap(k.x, k.y);
    const a = (k.angle * Math.PI) / 180;
    const q = toMap(k.x + Math.cos(a), k.y + Math.sin(a));
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    return { label: `${k.number}${k.letter ?? ""}`, at: p, dir: { x: (q.x - p.x) / len, y: (q.y - p.y) / len } };
  });

  return {
    centre,
    normals,
    room,
    pit,
    pitNormals: garageNormals(pit, centre),
    bounds,
    sectors,
    kerbs,
    kerbSides,
    corners,
    toMap,
  };
}

/* ==================== Garage Normals ==================== */
function garageNormals(pit: Pt[], centre: Pt[]): Pt[] {
  if (pit.length < 3) return [];
  const normals = pit.map((p, i) => {
    const a = pit[Math.max(0, i - 1)];
    const b = pit[Math.min(pit.length - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
  });
  const sample = centre.filter((_, i) => i % 8 === 0);
  const near = (x: number, y: number) => sample.reduce((m, c) => Math.min(m, Math.hypot(c.x - x, c.y - y)), Infinity);
  let vote = 0;
  for (let i = Math.floor(pit.length * 0.25); i < pit.length * 0.75; i += 3) {
    const p = pit[i];
    const n = normals[i];
    vote += near(p.x + n.x * 80, p.y + n.y * 80) > near(p.x - n.x * 80, p.y - n.y * 80) ? 1 : -1;
  }
  const side = vote >= 0 ? 1 : -1;
  return normals.map((n) => ({ x: n.x * side, y: n.y * side }));
}

/* ==================== Snap To Line ==================== */
export function snapToLine(p: Pt, line: Pt[], closed: boolean): Pt & { hx: number; hy: number } {
  let best = { x: line[0]?.x ?? p.x, y: line[0]?.y ?? p.y, hx: 1, hy: 0 };
  let bestD = Infinity;
  const segs = closed ? line.length : line.length - 1;
  for (let i = 0; i < segs; i++) {
    const a = line[i];
    const b = line[(i + 1) % line.length];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const ab2 = abx * abx + aby * aby;
    let t = ab2 > 0 ? ((p.x - a.x) * abx + (p.y - a.y) * aby) / ab2 : 0;
    t = Math.max(0, Math.min(1, t));
    const qx = a.x + t * abx;
    const qy = a.y + t * aby;
    const d = (p.x - qx) ** 2 + (p.y - qy) ** 2;
    if (d < bestD) {
      bestD = d;
      const len = Math.sqrt(ab2) || 1;
      best = { x: qx, y: qy, hx: abx / len, hy: aby / len };
    }
  }
  return best;
}

/* ==================== Path Helpers ==================== */
// A line beside the centre line, negative off is right, wraps on closed lines
export function offsetPath(
  pts: Pt[],
  normals: Pt[],
  off: number | ((i: number) => number),
  from = 0,
  to = pts.length - 1,
  closed = false,
): Path2D {
  const p = new Path2D();
  const n = pts.length;
  if (n < 2) return p;
  for (let k = from; k <= to; k++) {
    const i = ((k % n) + n) % n;
    const d = typeof off === "number" ? off : off(i);
    const x = pts[i].x + normals[i].x * d;
    const y = pts[i].y + normals[i].y * d;
    if (k === from) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  if (closed) p.closePath();
  return p;
}

export function pathOf(pts: Pt[], from = 0, to = pts.length - 1, closed = false): Path2D {
  const p = new Path2D();
  if (pts.length < 2) return p;
  p.moveTo(pts[from].x, pts[from].y);
  for (let i = from + 1; i <= to; i++) p.lineTo(pts[i].x, pts[i].y);
  if (closed) p.closePath();
  return p;
}

/* ==================== Lines By Distance ==================== */
export type Line = { pts: Pt[]; cum: number[]; total: number; closed: boolean };

export function makeLine(pts: Pt[], closed: boolean): Line {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  const close = closed && pts.length > 1 ? Math.hypot(pts[0].x - pts.at(-1)!.x, pts[0].y - pts.at(-1)!.y) : 0;
  return { pts, cum, total: (cum.at(-1) ?? 0) + close, closed };
}

export function alongDiff(line: Line, a: number, b: number): number {
  let d = b - a;
  if (line.closed && line.total > 0) {
    d = ((((d + line.total / 2) % line.total) + line.total) % line.total) - line.total / 2;
  }
  return d;
}

export function locate(line: Line, p: Pt, hint?: number, window = 400): { s: number; i: number; d: number } {
  const n = line.pts.length;
  const segs = line.closed ? n : n - 1;
  const scan = (from: number, count: number) => {
    let best = { s: 0, i: 0, d: Infinity };
    for (let k = 0; k < count; k++) {
      const i = line.closed ? (((from + k) % segs) + segs) % segs : Math.max(0, Math.min(segs - 1, from + k));
      const a = line.pts[i];
      const b = line.pts[(i + 1) % n];
      const abx = b.x - a.x;
      const aby = b.y - a.y;
      const ab2 = abx * abx + aby * aby;
      const t = ab2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / ab2)) : 0;
      const d = Math.hypot(p.x - (a.x + t * abx), p.y - (a.y + t * aby));
      if (d < best.d) best = { s: line.cum[i] + t * Math.sqrt(ab2), i, d };
    }
    return best;
  };
  if (hint != null) {
    const local = scan(hint - window, window * 2);
    if (local.d < 300) return local;
  }
  return scan(0, segs);
}

export function pointAt(line: Line, s: number): Pt & { hx: number; hy: number } {
  const n = line.pts.length;
  if (n < 2) return { x: line.pts[0]?.x ?? 0, y: line.pts[0]?.y ?? 0, hx: 1, hy: 0 };
  let v = line.closed ? ((s % line.total) + line.total) % line.total : Math.max(0, Math.min(line.cum[n - 1], s));
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (line.cum[mid] <= v) lo = mid;
    else hi = mid - 1;
  }
  const i = lo;
  const a = line.pts[i];
  const b = line.pts[(i + 1) % n];
  const segLen = (i + 1 < n ? line.cum[i + 1] : line.total) - line.cum[i] || 1;
  v = Math.min(segLen, v - line.cum[i]);
  const t = v / segLen;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, hx: (b.x - a.x) / segLen, hy: (b.y - a.y) / segLen };
}
