import { useEffect, useMemo, useRef } from "react";
import type { DriverTelemetry, TelemetryFrame, SessionInfo } from "@/lib/telemetry";
import { ASPHALT, BARRIER, CAR_EASE_S, CAR_LENGTH_DM, CAR_MAX_PX, CAR_SCALE, CAR_MIN_PX, CAR_SNAP_DM, FOLLOW_ROAD_PX, FOLLOW_ZOOM, GARAGE, GRASS, GRASS_W, GRAVEL, GRAVEL_W, GRID_HOLD_M, KERB_RED, KERB_W, KERB_WHITE, LANE_EASE_S, LANE_PAIR_DM, LANE_RELEASE_DM, LANE_TURN_SCAN_DM, PIT_ASPHALT, PLAYBACK_DELAY_S, PLAYBACK_FRAMES, PIT_WALL, ROAD_MAX_PX, ROAD_MIN_PX, ROAD_WIDTH_DM, RUBBER, RUBBER_W, RUNOFF, RUNOFF_W, SCENERY_FADE_ZOOM, SCENERY_FROM_ZOOM, SECTOR_LINE_COLORS, SLAB_DEPTH_PX, TILT, TRACK_EDGE, TRACK_WALL } from "@/data/simulation/track";
import { alongDiff, buildTrackGeometry, locate, makeLine, pathOf, pointAt, snapToLine, type Line, type Pt, type TrackInput } from "./trackGeometry";
import { buildScenery, overlaps, type Scenery } from "./trackScenery";

const CHAKRA = '"Chakra Petch", system-ui, sans-serif';
const PAGE_BG = "#080a0b";
const MONO = '"IBM Plex Mono", ui-monospace, monospace';

type Inset = { left?: number; right?: number; top?: number; bottom?: number };

type Car = {
  code: string;
  x: number;
  y: number;
  hx: number;
  hy: number;
  lane: number;
  color: string;
  abbrev: string;
  position: number;
  pitting: boolean;
  out: boolean;
  finished: boolean;
};

// Blend hex into bg, f of 1 is all hex and 0 is all bg
const mix = (hex: string, bg: string, f: number) => {
  const ch = (h: string, i: number) => parseInt(h.replace("#", "").slice(i, i + 2), 16);
  const c = (i: number) => Math.round(ch(bg, i) + (ch(hex, i) - ch(bg, i)) * f);
  return `rgb(${c(0)}, ${c(2)}, ${c(4)})`;
};

const shade = (hex: string, f: number) => {
  const m = hex.replace("#", "");
  if (m.length < 6) return hex;
  const ch = (i: number) => Math.min(255, Math.round(parseInt(m.slice(i, i + 2), 16) * f));
  return `rgb(${ch(0)}, ${ch(2)}, ${ch(4)})`;
};

/* ==================== Lane Helpers ==================== */
// Positive when the next corner bends towards the car's left side
function turnSide(line: Line, s: number) {
  const a = pointAt(line, s);
  for (let ahead = 100; ahead <= LANE_TURN_SCAN_DM; ahead += 100) {
    const b = pointAt(line, s + ahead);
    const cross = a.hx * b.hy - a.hy * b.hx;
    if (Math.abs(cross) > 0.35) return cross > 0 ? 1 : -1;
  }
  return 1;
}

const onGrid = (d: DriverTelemetry) => (d.lap ?? 1) <= 1 && (d.dist ?? 0) < GRID_HOLD_M;

/* ==================== Draw Car ==================== */
function drawCar(ctx: CanvasRenderingContext2D, color: string) {
  const dark = shade(color, 0.55);
  ctx.fillStyle = "#0d0d10";
  // Tyres
  ctx.fillRect(-8.2, -5.6, 3.6, 2.4);
  ctx.fillRect(-8.2, 3.2, 3.6, 2.4);
  ctx.fillRect(3.4, -5.2, 3.0, 2.1);
  ctx.fillRect(3.4, 3.1, 3.0, 2.1);
  // Rear wing
  ctx.fillStyle = dark;
  ctx.fillRect(-10, -4.4, 1.8, 8.8);
  // Body is the engine cover, sidepods and nose
  ctx.beginPath();
  ctx.moveTo(-8.6, -1.6);
  ctx.lineTo(-3.5, -3.4);
  ctx.lineTo(1.2, -3.0);
  ctx.lineTo(3.4, -1.2);
  ctx.lineTo(9.0, -0.6);
  ctx.lineTo(9.0, 0.6);
  ctx.lineTo(3.4, 1.2);
  ctx.lineTo(1.2, 3.0);
  ctx.lineTo(-3.5, 3.4);
  ctx.lineTo(-8.6, 1.6);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 0.7;
  ctx.strokeStyle = "rgba(8, 8, 10, 0.9)";
  ctx.stroke();
  // Front wing
  ctx.fillStyle = dark;
  ctx.fillRect(8.6, -4.6, 1.6, 9.2);
  // Cockpit + helmet
  ctx.beginPath();
  ctx.ellipse(-0.6, 0, 1.9, 1.15, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#0b0b0e";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-0.9, 0, 0.6, 0, Math.PI * 2);
  ctx.fillStyle = "#f5f5f3";
  ctx.fill();
}

/* ==================== Race Track ==================== */
export default function RaceTrack({ frameData, source, sessionInfo, trackBoundaries, focusCode, selectedCode, onSelectDriver, view = "tilt", follow = false, fill = false, inset, buffered = false } : { frameData: TelemetryFrame | null; source?: () => TelemetryFrame | null; sessionInfo?: SessionInfo | null; trackBoundaries?: TrackInput & { corridorWidthM?: number }; focusCode?: string | null; selectedCode?: string | null; onSelectDriver?: (code: string) => void; view?: "tilt" | "top"; follow?: boolean; fill?: boolean; inset?: Inset; buffered?: boolean }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const geom = useMemo(() => buildTrackGeometry(trackBoundaries), [trackBoundaries]);
  const paths = useMemo(() => {
    if (!geom) return null;
    return {
      centre: pathOf(geom.centre, 0, geom.centre.length - 1, true),
      pit: geom.pit.length > 2 ? pathOf(geom.pit) : null,
      sectors: geom.sectors.map(([a, b], i) => {
        const p = pathOf(geom.centre, a, b);
        if (i === 2) p.lineTo(geom.centre[0].x, geom.centre[0].y);
        return p;
      }),
    };
  }, [geom]);

  const lines = useMemo(() => {
    if (!geom) return null;
    return { track: makeLine(geom.centre, true), pit: geom.pit.length > 2 ? makeLine(geom.pit, false) : null };
  }, [geom]);

  const safetyCar = useMemo(() => {
    const sc = frameData?.safety_car;
    if (!sc || !geom || !Number.isFinite(sc.x) || !Number.isFinite(sc.y)) return null;
    return snapToLine(geom.toMap(sc.x, sc.y), geom.centre, true);
  }, [frameData, geom]);

  const snapshot = {
    geom,
    paths,
    lines,
    frame: frameData,
    // Live pages pass a source that is read every animation frame, not through React
    source,
    safetyCar,
    selected: selectedCode ?? focusCode ?? null,
    view,
    follow,
    fill,
    inset: inset ?? {},
    buffered,
    location: String(sessionInfo?.location || sessionInfo?.event_name || ""),
  };
  const live = useRef(snapshot);
  useEffect(() => {
    live.current = snapshot;
  });
  const hits = useRef<{ code: string; x: number; y: number }[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    const layer = document.createElement("canvas");
    const lctx = layer.getContext("2d");
    if (!ctx || !lctx) return;

    let raf = 0;
    let last = performance.now();
    let layerKey = "";
    const disp = new Map<string, Car>();
    const motion = new Map<string, { pit: boolean; s: number; target: number; v: number; at: number; i: number }>();
    const lanes = new Map<string, { at: number; to: number }>();
    let paired = new Set<string>();
    let lastFrame: TelemetryFrame | null = null;
    const cam = { z: 1, fx: NaN, fy: NaN, t: TILT };
    // Buffered playback for Live plays frames a moment behind the newest
    const history: { t: number; cars: Map<string, { s: number; pit: boolean }> }[] = [];
    const clock = { t: NaN, rate: 1, wall: 0 };
    // Scenery depends only on the track and road width, so it is built once per size
    let scenery: { g: unknown; road: number; s: Scenery } | null = null;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const L = live.current;
      const W = Math.max(1, wrap.clientWidth);
      const H = Math.max(1, wrap.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        layer.width = canvas.width;
        layer.height = canvas.height;
        layerKey = "";
      }

      const g = L.geom;
      const P = L.paths;
      if (!g || !P) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = PAGE_BG;
        ctx.fillRect(0, 0, W, H);
        return;
      }

      const lines = L.lines;
      const F = L.source ? L.source() : L.frame;
      if (F && lines && F !== lastFrame) {
        lastFrame = F;
        const seen = new Set<string>();
        const fresh = new Set<string>();
        for (const [code, d] of Object.entries(F.drivers)) {
          seen.add(code);
          const onPit = Boolean(d.pitting) && lines.pit != null;
          const line = onPit ? lines.pit! : lines.track;
          const m = motion.get(code);
          const hint = m && m.pit === onPit ? m.i : undefined;
          const hit = locate(line, g.toMap(d.x, d.y), hint);
          // Live pit lane positions wobble, so a car only moves forward along the lane
          const back = Boolean(L.buffered && onPit && m?.pit && hit.s < m.target);
          if (!m || m.pit !== onPit || (!back && Math.abs(alongDiff(line, m.target, hit.s)) > CAR_SNAP_DM)) {
            motion.set(code, { pit: onPit, s: hit.s, target: hit.s, v: 0, at: now, i: hit.i });
            fresh.add(code);
          } else {
            const gap = (now - m.at) / 1000;
            if (gap > 0.004) {
              const s = back ? m.target : hit.s;
              const measured = alongDiff(line, m.target, s) / gap;
              m.v = m.v * 0.5 + measured * 0.5;
              m.target = s;
              m.at = now;
              if (!back) m.i = hit.i;
            }
          }
          const prev = disp.get(code);
          disp.set(code, {
            code,
            x: prev?.x ?? 0,
            y: prev?.y ?? 0,
            hx: prev?.hx ?? 1,
            hy: prev?.hy ?? 0,
            lane: prev?.lane ?? 0,
            color: d.color || "#9b9ba4",
            abbrev: d.abbrev ?? code,
            position: d.position ?? 99,
            pitting: Boolean(d.pitting),
            out: Boolean(d.out),
            finished: Boolean(d.finished),
          });
        }
        if (L.buffered && typeof F.t === "number") {
          const prev = history.at(-1);
          if (prev && F.t > prev.t && clock.wall) {
            const rate = (F.t - prev.t) / Math.max(0.001, (now - clock.wall) / 1000);
            clock.rate = Math.min(20, Math.max(0.1, clock.rate * 0.95 + rate * 0.05));
          }
          if (!prev || F.t > prev.t) {
            const cars = new Map<string, { s: number; pit: boolean }>();
            for (const [code, m] of motion) cars.set(code, { s: m.target, pit: m.pit });
            history.push({ t: F.t, cars });
            if (history.length > PLAYBACK_FRAMES) history.shift();
            clock.wall = now;
          }
        }
        for (const code of [...motion.keys()]) if (!seen.has(code)) motion.delete(code);
        for (const code of [...disp.keys()]) if (!seen.has(code)) disp.delete(code);

        // ==================== Lanes ====================
        // Lanes come from the grid and from cars level on track
        const drivers = F.drivers;
        const target = new Map<string, number>();
        const free: string[] = [];
        const grid: string[] = [];
        for (const [code, m] of motion) {
          const d = drivers[code];
          target.set(code, 0);
          if (m.pit || d.out || d.finished) continue;
          if (onGrid(d)) grid.push(code);
          else free.push(code);
        }

        // Grid slots alternate sides row by row, with pole on the inside of the first corner
        if (grid.length) {
          const ref = motion.get(grid[0])!.target;
          const ahead = (c: string) => alongDiff(lines.track, ref, motion.get(c)!.target);
          grid.sort((a, b) => ahead(b) - ahead(a));
          const poleSide = turnSide(lines.track, motion.get(grid[0])!.target);
          grid.forEach((c, k) => target.set(c, k % 2 === 0 ? poleSide : -poleSide));
        }

        const root = new Map(free.map((code) => [code, code]));
        const find = (c: string): string => (root.get(c) === c ? c : find(root.get(c)!));
        const nextPaired = new Set<string>();
        for (let i = 0; i < free.length; i++) {
          for (let j = i + 1; j < free.length; j++) {
            const key = [free[i], free[j]].sort().join("|");
            const gap = Math.abs(alongDiff(lines.track, motion.get(free[i])!.target, motion.get(free[j])!.target));
            if (gap < (paired.has(key) ? LANE_RELEASE_DM : LANE_PAIR_DM)) {
              nextPaired.add(key);
              root.set(find(free[i]), find(free[j]));
            }
          }
        }
        paired = nextPaired;

        const groups = new Map<string, string[]>();
        for (const code of free) groups.set(find(code), [...(groups.get(find(code)) ?? []), code]);
        for (const group of groups.values()) {
          if (group.length < 2) continue;
          const front = Math.max(...group.map((c) => motion.get(c)!.target));
          const inside = turnSide(lines.track, front);
          // Cars keep their side, one arriving from behind takes the inside
          const key = (c: string) =>
            (lanes.get(c)?.at ?? 0) - 0.001 * inside * alongDiff(lines.track, front, motion.get(c)!.target);
          group.sort((a, b) => key(a) - key(b));
          group.forEach((c, k) => target.set(c, -1 + (2 * k) / (group.length - 1)));
        }

        for (const [code, to] of target) {
          const lane = lanes.get(code);
          if (!lane || fresh.has(code)) lanes.set(code, { at: to, to });
          else lane.to = to;
        }
        for (const code of [...lanes.keys()]) if (!seen.has(code)) lanes.delete(code);
      }
      // ==================== Playback Clock ====================
      // Plays at the data's own pace, drifting towards PLAYBACK_DELAY_S behind the newest frame
      let playAt: { a: (typeof history)[number]; b: (typeof history)[number]; f: number } | null = null;
      if (L.buffered && history.length) {
        const aim = history.at(-1)!.t - PLAYBACK_DELAY_S;
        if (Number.isNaN(clock.t) || Math.abs(aim - clock.t) > 1.5) clock.t = aim;
        clock.t += dt * clock.rate;
        clock.t += (aim - clock.t) * (1 - Math.exp(-dt / 2));
        clock.t = Math.min(clock.t, history.at(-1)!.t);
        let k = history.length - 1;
        while (k > 0 && history[k].t > clock.t) k--;
        const a = history[k];
        const b = history[Math.min(k + 1, history.length - 1)];
        playAt = { a, b, f: b.t > a.t ? Math.max(0, Math.min(1, (clock.t - a.t) / (b.t - a.t))) : 1 };
      }
      if (lines) {
        const pull = 1 - Math.exp(-dt / CAR_EASE_S);
        const drift = 1 - Math.exp(-dt / LANE_EASE_S);
        for (const [code, m] of motion) {
          const line = m.pit && lines.pit ? lines.pit : lines.track;
          const pa = playAt?.a.cars.get(code);
          const pb = playAt?.b.cars.get(code);
          if (playAt && pa && pb && pa.pit === m.pit && pb.pit === m.pit) {
            const step = alongDiff(line, pa.s, pb.s);
            m.s = Math.abs(step) > CAR_SNAP_DM ? pb.s : pa.s + step * playAt.f;
          } else {
            const since = (now - m.at) / 1000;
            if (since > 0.15) m.v *= Math.exp(-dt / 0.08);
            const aim = m.target + m.v * Math.min(since, 0.15);
            m.s += m.v * dt;
            m.s += alongDiff(line, m.s, aim) * pull;
          }
          const p = pointAt(line, m.s);
          const car = disp.get(code);
          const lane = lanes.get(code);
          if (lane) lane.at += (lane.to - lane.at) * drift;
          if (car) Object.assign(car, { x: p.x, y: p.y, hx: p.hx, hy: p.hy, lane: lane?.at ?? 0 });
        }
      }

      // ==================== Camera ====================
      const ins = L.inset;
      const rx = ins.left ?? 0;
      const ry = ins.top ?? 0;
      const rw = Math.max(80, W - rx - (ins.right ?? 0));
      const rh = Math.max(80, H - ry - (ins.bottom ?? 0));
      const bw = g.bounds.maxX - g.bounds.minX || 1;
      const bh = g.bounds.maxY - g.bounds.minY || 1;
      const followed = L.follow && L.selected ? disp.get(L.selected) : undefined;
      const tT = L.view === "tilt" ? TILT : 1;
      // Following zooms until the road is a set width on screen, whatever the circuit's size
      const fitT = 0.95 * Math.min(rw / bw, rh / (bh * tT));
      const zTarget = followed ? Math.max(FOLLOW_ZOOM, FOLLOW_ROAD_PX / (ROAD_WIDTH_DM * fitT)) : 1;
      const fxT = followed ? followed.x : (g.bounds.minX + g.bounds.maxX) / 2;
      const fyT = followed ? followed.y : (g.bounds.minY + g.bounds.maxY) / 2;
      const ck = Number.isNaN(cam.fx) ? 1 : 1 - Math.exp(-dt / 0.35);
      const settle = (v: number, target: number, eps: number) =>
        Math.abs(target - v) < eps ? target : v + (target - v) * ck;
      cam.z = settle(cam.z, zTarget, 0.0005);
      cam.t = settle(cam.t, tT, 0.0005);
      cam.fx = Number.isNaN(cam.fx) ? fxT : settle(cam.fx, fxT, 0.05);
      cam.fy = Number.isNaN(cam.fy) ? fyT : settle(cam.fy, fyT, 0.05);
      const tilt = cam.t;
      const fit = 0.95 * Math.min(rw / bw, rh / (bh * tilt));
      const sc = fit * cam.z;
      const cx = rx + rw / 2;
      const cy = ry + rh / 2;
      const project = (p: Pt) => ({ x: cx + (p.x - cam.fx) * sc, y: cy + (p.y - cam.fy) * sc * tilt });
      // Zoomed out the road stays readable, closer in it grows to its true size
      const roadPx = Math.max(
        ROAD_WIDTH_DM * sc,
        Math.max(ROAD_MIN_PX, Math.min(ROAD_MAX_PX, ROAD_WIDTH_DM * fit)) * Math.sqrt(cam.z),
      );
      const px = (n: number) => n / sc;
      const depth = SLAB_DEPTH_PX * Math.sqrt(cam.z) * ((1 - tilt) / (1 - TILT));

      // ==================== Static Layer ====================
      const key = `${W}x${H}@${dpr}|${sc.toFixed(5)}|${tilt.toFixed(4)}|${cam.fx.toFixed(1)}|${cam.fy.toFixed(1)}|${L.fill}|${L.location}`;
      if (key !== layerKey) {
        const moving = layerKey !== "" && (cam.z !== zTarget || cam.t !== tT || Boolean(followed));
        layerKey = key;
        const M = (dy = 0) =>
          lctx.setTransform(
            dpr * sc,
            0,
            0,
            dpr * sc * tilt,
            dpr * (cx - cam.fx * sc),
            dpr * (cy - cam.fy * sc * tilt + dy),
          );

        lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        lctx.fillStyle = PAGE_BG;
        lctx.fillRect(0, 0, W, H);

        lctx.lineJoin = "round";
        lctx.lineCap = "round";
        const pitW = roadPx * 0.6;
        const road = px(roadPx);

        // ==================== Scenery ====================
        if (lines && (!scenery || scenery.g !== g || Math.abs(scenery.road - road) > road * 0.005)) {
          const pole = turnSide(lines.track, lines.track.total - 200);
          scenery = { g, road, s: buildScenery(g, lines.track, road, pole) };
        }
        // Only pieces on screen are drawn
        const view = {
          minX: cam.fx - cx / sc,
          maxX: cam.fx + (W - cx) / sc,
          minY: cam.fy - (cy + depth + 12) / (sc * tilt),
          maxY: cam.fy + (H - cy) / (sc * tilt),
        };
        const S = scenery?.s;
        const pieces = S ? S.pieces.filter((c) => overlaps(c.box, view)) : [];
        const corners = S ? S.corners.filter((c) => overlaps(c.box, view)) : [];
        const strokeRoad = () => (S ? pieces.forEach((c) => lctx.stroke(c.road)) : lctx.stroke(P.centre));

        // Surroundings fade in as the camera closes in
        const reveal = Math.max(0, Math.min(1, (cam.z - SCENERY_FROM_ZOOM) / SCENERY_FADE_ZOOM));
        if (reveal > 0) {
          const tone = (hex: string) => mix(hex, PAGE_BG, reveal);
          M(0);
          lctx.strokeStyle = tone(GRASS);
          lctx.lineWidth = road * GRASS_W;
          strokeRoad();
          if (P.pit) {
            lctx.lineWidth = px(pitW) + road * 2.4;
            lctx.stroke(P.pit);
          }
          lctx.lineCap = "butt";
          for (const c of corners) {
            lctx.strokeStyle = tone(GRAVEL);
            lctx.lineWidth = road * GRAVEL_W;
            lctx.stroke(c.gravel);
            lctx.strokeStyle = tone(RUNOFF);
            lctx.lineWidth = road * RUNOFF_W;
            lctx.stroke(c.runoff);
          }
          lctx.strokeStyle = tone(BARRIER);
          lctx.lineWidth = Math.max(px(1), road * 0.03);
          pieces.forEach((c) => lctx.stroke(c.barrier));
          // Tyre walls and Tecpro blocks behind the gravel, in their red and white
          lctx.lineWidth = Math.max(px(2), road * 0.07);
          for (const c of corners) {
            lctx.strokeStyle = tone(KERB_WHITE);
            lctx.stroke(c.tecpro);
            lctx.strokeStyle = tone(KERB_RED);
            lctx.setLineDash([road * 0.3, road * 0.3]);
            lctx.stroke(c.tecpro);
            lctx.setLineDash([]);
          }
          lctx.lineCap = "round";
        }

        if (!moving) {
          M(depth + 6);
          lctx.shadowColor = "rgba(0, 0, 0, 0.85)";
          lctx.shadowBlur = 22 * dpr;
          lctx.strokeStyle = "rgba(0, 0, 0, 0.55)";
          lctx.lineWidth = px(roadPx + 10);
          lctx.stroke(P.centre);
          if (P.pit) {
            lctx.lineWidth = px(pitW + 8);
            lctx.stroke(P.pit);
          }
          lctx.shadowBlur = 0;
        }

        for (let d = Math.round(depth); d >= 1; d--) {
          M(d);
          lctx.strokeStyle = shade(TRACK_WALL, 1 + (1 - d / Math.max(1, depth)) * 0.9);
          lctx.lineWidth = px(roadPx + 3);
          strokeRoad();
          if (P.pit) {
            lctx.lineWidth = px(pitW + 2);
            lctx.stroke(P.pit);
          }
        }

        M(0);
        // ==================== Pit Lane ====================
        const pitLabels: { at: Pt; normal: Pt; text: string }[] = [];
        if (P.pit && g.pit.length > 6) {
          const pts = g.pit;
          const nrm = g.pitNormals;
          const n = pts.length;
          const lo = Math.floor(n * 0.14);
          const hi = Math.ceil(n * 0.86);
          const offset = (offPx: number, from: number, to: number) => {
            const path = new Path2D();
            for (let i = from; i <= to; i++) {
              const x = pts[i].x + nrm[i].x * px(offPx);
              const y = pts[i].y + nrm[i].y * px(offPx);
              if (i === from) path.moveTo(x, y);
              else path.lineTo(x, y);
            }
            return path;
          };
          const garage = pitW / 2 + 5;
          const building = Math.max(6, roadPx * 0.7);
          lctx.lineCap = "butt";
          // Garages along the working lane, with the roof line behind them
          lctx.strokeStyle = GARAGE;
          lctx.lineWidth = px(building);
          lctx.stroke(offset(garage + building / 2, lo, hi));
          lctx.strokeStyle = "rgba(245, 245, 243, 0.25)";
          lctx.lineWidth = px(1);
          lctx.stroke(offset(garage + 3, lo, hi));
          lctx.stroke(offset(garage + building, lo, hi));
          // Pit wall between the pit lane and the track
          lctx.strokeStyle = PIT_WALL;
          lctx.lineWidth = px(Math.max(1.6, roadPx * 0.06));
          lctx.stroke(offset(-(pitW / 2 + Math.max(2, roadPx * 0.08)), lo, hi));

          lctx.lineCap = "round";
          lctx.strokeStyle = "rgba(245, 245, 243, 0.6)";
          lctx.lineWidth = px(pitW + 2);
          lctx.stroke(P.pit);
          lctx.strokeStyle = PIT_ASPHALT;
          lctx.lineWidth = px(pitW);
          lctx.stroke(P.pit);

          // Fast lane | working lane
          lctx.lineCap = "butt";
          lctx.setLineDash([px(3), px(3)]);
          lctx.strokeStyle = "rgba(245, 245, 243, 0.4)";
          lctx.lineWidth = px(0.8);
          lctx.stroke(offset(pitW * 0.1, lo, hi));
          lctx.setLineDash([]);

          const boxes = new Path2D();
          let run = 0;
          for (let i = lo + 1; i < hi; i++) {
            run += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
            if (run < 140) continue;
            run = 0;
            boxes.moveTo(pts[i].x + nrm[i].x * px(pitW * 0.1), pts[i].y + nrm[i].y * px(pitW * 0.1));
            boxes.lineTo(pts[i].x + nrm[i].x * px(garage + 3), pts[i].y + nrm[i].y * px(garage + 3));
          }
          lctx.strokeStyle = "rgba(245, 245, 243, 0.3)";
          lctx.lineWidth = px(0.8);
          lctx.stroke(boxes);

          lctx.strokeStyle = KERB_WHITE;
          lctx.lineWidth = px(1.6);
          for (const i of [lo, hi]) {
            lctx.beginPath();
            lctx.moveTo(pts[i].x - nrm[i].x * px(pitW / 2 + 1), pts[i].y - nrm[i].y * px(pitW / 2 + 1));
            lctx.lineTo(pts[i].x + nrm[i].x * px(pitW / 2 + 1), pts[i].y + nrm[i].y * px(pitW / 2 + 1));
            lctx.stroke();
          }
          lctx.lineCap = "round";
          pitLabels.push(
            { at: pts[Math.floor(n * 0.07)], normal: nrm[Math.floor(n * 0.07)], text: "PIT IN" },
            { at: pts[Math.ceil(n * 0.93)], normal: nrm[Math.ceil(n * 0.93)], text: "PIT OUT" },
          );
        }
        lctx.lineCap = "round";
        lctx.strokeStyle = TRACK_EDGE;
        lctx.lineWidth = px(roadPx + 3);
        strokeRoad();
        lctx.strokeStyle = ASPHALT;
        lctx.lineWidth = px(roadPx);
        strokeRoad();
        // Rubber laid down along the middle of the road
        lctx.strokeStyle = RUBBER;
        lctx.lineWidth = road * RUBBER_W;
        strokeRoad();
        // Sector colours fade out as the camera closes in, leaving the road as it really looks
        const tint = Math.max(0, Math.min(1, (2.2 - cam.z) / 1.2));
        if (tint > 0) {
          P.sectors.forEach((path, i) => {
            lctx.globalAlpha = 0.13 * tint;
            lctx.strokeStyle = SECTOR_LINE_COLORS[i];
            lctx.lineWidth = px(roadPx * 0.9);
            lctx.stroke(path);
            lctx.globalAlpha = 0.6 * tint;
            lctx.lineWidth = px(1.4);
            lctx.stroke(path);
          });
          lctx.globalAlpha = 1;
        }
        if (S) {
          // Kerbs on both edges through each corner, then the grid boxes
          lctx.lineCap = "butt";
          lctx.lineWidth = Math.max(px(2.5), road * KERB_W);
          for (const c of corners) {
            lctx.strokeStyle = KERB_WHITE;
            lctx.stroke(c.kerbs);
            lctx.strokeStyle = KERB_RED;
            lctx.setLineDash([road * 0.22, road * 0.22]);
            lctx.stroke(c.kerbs);
            lctx.setLineDash([]);
          }
          lctx.strokeStyle = "rgba(245, 245, 243, 0.75)";
          lctx.lineWidth = Math.max(px(0.8), road * 0.018);
          lctx.stroke(S.grid);
          lctx.lineCap = "round";
        }

        const a = g.centre[0];
        const b = g.centre[Math.min(3, g.centre.length - 1)];
        const cells = 6;
        const cell = px(roadPx) / cells;
        lctx.save();
        lctx.translate(a.x, a.y);
        lctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
        for (let r = 0; r < 2; r++) {
          for (let c2 = 0; c2 < cells; c2++) {
            lctx.fillStyle = (r + c2) % 2 ? "#0c0c10" : KERB_WHITE;
            lctx.fillRect(-cell + r * cell, -px(roadPx) / 2 + c2 * cell, cell, cell);
          }
        }
        lctx.restore();

        lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        lctx.font = `600 9px ${MONO}`;
        lctx.textAlign = "center";
        lctx.textBaseline = "middle";
        for (const l of pitLabels) {
          const p = project(l.at);
          const dx = l.normal.x;
          const dy = l.normal.y * tilt;
          const len = Math.hypot(dx, dy) || 1;
          const lx = p.x + (dx / len) * (pitW / 2 + 16);
          const ly = p.y + (dy / len) * (pitW / 2 + 16);
          const w = lctx.measureText(l.text).width + 10;
          lctx.fillStyle = "rgba(8, 8, 10, 0.85)";
          lctx.fillRect(lx - w / 2, ly - 7, w, 14);
          lctx.fillStyle = "rgba(200, 200, 207, 0.95)";
          lctx.fillText(l.text, lx, ly + 0.5);
        }

        lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        lctx.font = `600 10px ${MONO}`;
        lctx.textAlign = "center";
        lctx.textBaseline = "middle";
        for (const corner of g.corners) {
          const p = project(corner.at);
          const dx = corner.dir.x;
          const dy = corner.dir.y * tilt;
          const len = Math.hypot(dx, dy) || 1;
          const off = roadPx / 2 + 14;
          const lx = p.x + (dx / len) * off;
          const ly = p.y + (dy / len) * off;
          if (lx < -20 || ly < -20 || lx > W + 20 || ly > H + 20) continue;
          lctx.beginPath();
          lctx.arc(lx, ly, corner.label.length > 2 ? 10 : 8.5, 0, Math.PI * 2);
          lctx.fillStyle = "rgba(8, 8, 10, 0.85)";
          lctx.fill();
          lctx.lineWidth = 1;
          lctx.strokeStyle = "rgba(245, 245, 243, 0.3)";
          lctx.stroke();
          lctx.fillStyle = "rgba(245, 245, 243, 0.85)";
          lctx.fillText(corner.label, lx, ly + 0.5);
        }

        if (!L.fill && L.location) {
          lctx.textAlign = "right";
          lctx.textBaseline = "bottom";
          lctx.font = `italic 700 26px ${CHAKRA}`;
          lctx.fillStyle = "rgba(245, 245, 243, 0.14)";
          lctx.fillText(L.location.toUpperCase(), W - 28, H - 24);
        }
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(layer, 0, 0);

      // ==================== Cars ====================
      const carPx = Math.max(CAR_MIN_PX, Math.min(CAR_MAX_PX, CAR_LENGTH_DM * sc * CAR_SCALE));
      const sel = L.selected;
      const order = [...disp.values()].sort((a, b) => b.position - a.position);
      const si = order.findIndex((c) => c.code === sel);
      if (si >= 0) order.push(order.splice(si, 1)[0]);
      const screen: { car: Car; x: number; y: number }[] = [];
      const pulse = (Math.sin(now / 260) + 1) / 2;
      const carW = carPx * 0.56;
      const lanePx = Math.min(carW * 0.55, Math.max(roadPx * 0.25, roadPx / 2 - carW / 2));

      const placeOnGround = (x: number, y: number, hx: number, hy: number, size: number) => {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.translate(x, y);
        ctx.scale(1, tilt);
        ctx.rotate(Math.atan2(hy, hx));
        ctx.scale(size / 20, size / 20);
      };

      for (const car of order) {
        const base = project(car);
        const off = car.lane * lanePx;
        const p = { x: base.x - car.hy * off, y: base.y + car.hx * off * tilt };
        if (p.x < -60 || p.y < -60 || p.x > W + 60 || p.y > H + 60) continue;
        screen.push({ car, x: p.x, y: p.y });
        ctx.save();
        ctx.globalAlpha = car.out || car.finished ? 0.45 : 1;
        placeOnGround(p.x, p.y, car.hx, car.hy, carPx);
        ctx.beginPath();
        ctx.ellipse(0.4, 1.2, 11, 6, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
        ctx.fill();
        if (car.code === sel) {
          ctx.beginPath();
          ctx.ellipse(0, 0, 15 + pulse * 3, 11 + pulse * 2, 0, 0, Math.PI * 2);
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = car.color;
          ctx.globalAlpha = 0.5 + pulse * 0.5;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        drawCar(ctx, car.color);
        ctx.restore();
      }

      if (L.safetyCar) {
        const p = project(L.safetyCar);
        ctx.save();
        placeOnGround(p.x, p.y, L.safetyCar.hx, L.safetyCar.hy, carPx * 0.9);
        drawCar(ctx, "#f59e0b");
        ctx.restore();
      }

      // ==================== Tags ====================
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `600 10.5px ${MONO}`;
      ctx.textBaseline = "middle";
      const placed: { x: number; y: number; w: number; h: number }[] = [];
      const clash = (r: { x: number; y: number; w: number; h: number }) =>
        placed.some((q) => r.x < q.x + q.w && r.x + r.w > q.x && r.y < q.y + q.h && r.y + r.h > q.y);
      const tagged = [...screen].sort((a, b) =>
        a.car.code === sel ? -1 : b.car.code === sel ? 1 : a.car.position - b.car.position,
      );
      for (const { car, x, y } of tagged) {
        const isSel = car.code === sel;
        const status = car.pitting ? "PIT" : car.out ? "OUT" : car.finished ? "FIN" : "";
        const label = isSel ? `P${car.position}  ${car.abbrev}` : car.abbrev;
        const lw = ctx.measureText(label).width;
        const w = lw + (status ? ctx.measureText(` ${status}`).width : 0) + 14;
        const h = 17;
        const lift = carPx * 0.45 + 5;
        const options = [
          { x: x - w / 2, y: y - lift - h },
          { x: x - w / 2, y: y + lift * 0.7 },
          { x: x + lift + 2, y: y - h / 2 },
          { x: x - lift - 2 - w, y: y - h / 2 },
        ];
        const spot = options.find(
          (r) => !clash({ ...r, w, h }) && r.x > 2 && r.y > 2 && r.x + w < W - 2 && r.y + h < H - 2,
        );
        if (!spot) continue;
        placed.push({ ...spot, w, h });
        ctx.beginPath();
        ctx.roundRect(spot.x, spot.y, w, h, 3);
        ctx.fillStyle = isSel ? "rgba(245, 245, 243, 0.96)" : "rgba(8, 8, 10, 0.86)";
        ctx.fill();
        ctx.fillStyle = car.color;
        ctx.fillRect(spot.x, spot.y + 3, 2.5, h - 6);
        ctx.textAlign = "left";
        ctx.fillStyle = isSel ? "#08080a" : car.out ? "#9b9ba4" : "#f5f5f3";
        ctx.fillText(label, spot.x + 8, spot.y + h / 2 + 0.5);
        if (status) {
          ctx.fillStyle = car.pitting ? "#D82B0D" : car.finished ? "#16a34a" : "#9b9ba4";
          ctx.fillText(` ${status}`, spot.x + 8 + lw, spot.y + h / 2 + 0.5);
        }
      }
      hits.current = screen.map((s) => ({ code: s.car.code, x: s.x, y: s.y }));
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const nearest = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    let best: string | null = null;
    let bestD = 16;
    for (const h of hits.current) {
      const d = Math.hypot(h.x - x, h.y - y);
      if (d < bestD) {
        bestD = d;
        best = h.code;
      }
    }
    return best;
  };

  return (
    <div
      ref={wrapRef}
      className={`relative w-full overflow-hidden ${fill ? "h-full" : "rounded-[8px] border border-line"}`}
      style={fill ? undefined : { aspectRatio: "1200 / 780" }}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Race track map with live car positions; see the timing tower for the order"
        className="absolute inset-0 block h-full w-full bg-deep"
        onPointerMove={(e) => {
          if (onSelectDriver) e.currentTarget.style.cursor = nearest(e) ? "pointer" : "default";
        }}
        onPointerDown={(e) => {
          const code = nearest(e);
          if (code) onSelectDriver?.(code);
        }}
      />
      {!frameData && !source && (
        <div className="absolute inset-0 flex items-center justify-center bg-carbon/70 backdrop-blur-[1px]">
          <p className="font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
            Waiting for telemetry data…
          </p>
        </div>
      )}
    </div>
  );
}
