import { useEffect, useMemo, useRef } from "react";
import type { TelemetryFrame, SessionInfo } from "@/lib/telemetry";
import { ASPHALT, CAR_EASE_S, CAR_LENGTH_DM, CAR_MAX_PX, CAR_MIN_PX, CAR_SNAP_DM, FOLLOW_ZOOM, KERB_RED, KERB_WHITE, PIT_ASPHALT, ROAD_MAX_PX, ROAD_MIN_PX, ROAD_WIDTH_DM, SECTOR_LINE_COLORS, SLAB_DEPTH_PX, TILT, TRACK_EDGE, TRACK_WALL } from "@/data/simulation/track";
import { alongDiff, buildTrackGeometry, locate, makeLine, pathOf, pointAt, snapToLine, type Pt, type TrackInput } from "./trackGeometry";

const CHAKRA = '"Chakra Petch", system-ui, sans-serif';
const PAGE_BG = "#080a0b";
const MONO = '"IBM Plex Mono", ui-monospace, monospace';

type Inset = { left?: number; right?: number; top?: number; bottom?: number };

interface RaceTrackProps {
  frameData: TelemetryFrame | null;
  sessionInfo?: SessionInfo | null;
  trackBoundaries?: TrackInput & { corridorWidthM?: number };
  focusCode?: string | null;
  selectedCode?: string | null;
  onSelectDriver?: (code: string) => void;
  view?: "tilt" | "top";
  follow?: boolean;
  fill?: boolean;
  inset?: Inset;
}

type Car = {
  code: string;
  x: number;
  y: number;
  hx: number;
  hy: number;
  color: string;
  abbrev: string;
  position: number;
  pitting: boolean;
  out: boolean;
  finished: boolean;
};

const shade = (hex: string, f: number) => {
  const m = hex.replace("#", "");
  if (m.length < 6) return hex;
  const ch = (i: number) => Math.min(255, Math.round(parseInt(m.slice(i, i + 2), 16) * f));
  return `rgb(${ch(0)}, ${ch(2)}, ${ch(4)})`;
};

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
  // Body: engine cover, sidepods, nose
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
export default function RaceTrack({ frameData, sessionInfo, trackBoundaries, focusCode, selectedCode, onSelectDriver, view = "tilt", follow = false, fill = false, inset } : { frameData: TelemetryFrame | null; sessionInfo?: SessionInfo | null; trackBoundaries?: TrackInput & { corridorWidthM?: number }; focusCode?: string | null; selectedCode?: string | null; onSelectDriver?: (code: string) => void; view?: "tilt" | "top"; follow?: boolean; fill?: boolean; inset?: Inset }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const geom = useMemo(() => buildTrackGeometry(trackBoundaries), [trackBoundaries]);
  const paths = useMemo(() => {
    if (!geom) return null;
    const kerbs = new Path2D();
    for (const [a, b] of geom.kerbs) kerbs.addPath(pathOf(geom.centre, a, b));
    return {
      centre: pathOf(geom.centre, 0, geom.centre.length - 1, true),
      pit: geom.pit.length > 2 ? pathOf(geom.pit) : null,
      sectors: geom.sectors.map(([a, b], i) => {
        const p = pathOf(geom.centre, a, b);
        if (i === 2) p.lineTo(geom.centre[0].x, geom.centre[0].y);
        return p;
      }),
      kerbs,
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
    safetyCar,
    selected: selectedCode ?? focusCode ?? null,
    view,
    follow,
    fill,
    inset: inset ?? {},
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
    let lastFrame: TelemetryFrame | null = null;
    const cam = { z: 1, fx: NaN, fy: NaN, t: TILT };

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
      if (L.frame && lines && L.frame !== lastFrame) {
        lastFrame = L.frame;
        const seen = new Set<string>();
        for (const [code, d] of Object.entries(L.frame.drivers)) {
          seen.add(code);
          const onPit = Boolean(d.pitting) && lines.pit != null;
          const line = onPit ? lines.pit! : lines.track;
          const m = motion.get(code);
          const hint = m && m.pit === onPit ? m.i : undefined;
          const hit = locate(line, g.toMap(d.x, d.y), hint);
          if (!m || m.pit !== onPit || Math.abs(alongDiff(line, m.target, hit.s)) > CAR_SNAP_DM) {
            motion.set(code, { pit: onPit, s: hit.s, target: hit.s, v: 0, at: now, i: hit.i });
          } else {
            const gap = (now - m.at) / 1000;
            if (gap > 0.004) {
              const measured = alongDiff(line, m.target, hit.s) / gap;
              m.v = m.v * 0.5 + measured * 0.5;
              m.target = hit.s;
              m.at = now;
              m.i = hit.i;
            }
          }
          const prev = disp.get(code);
          disp.set(code, {
            code,
            x: prev?.x ?? 0,
            y: prev?.y ?? 0,
            hx: prev?.hx ?? 1,
            hy: prev?.hy ?? 0,
            color: d.color || "#9b9ba4",
            abbrev: d.abbrev ?? code,
            position: d.position ?? 99,
            pitting: Boolean(d.pitting),
            out: Boolean(d.out),
            finished: Boolean(d.finished),
          });
        }
        for (const code of [...motion.keys()]) if (!seen.has(code)) motion.delete(code);
        for (const code of [...disp.keys()]) if (!seen.has(code)) disp.delete(code);
      }
      if (lines) {
        const pull = 1 - Math.exp(-dt / CAR_EASE_S);
        for (const [code, m] of motion) {
          const line = m.pit && lines.pit ? lines.pit : lines.track;
          const since = (now - m.at) / 1000;
          if (since > 0.15) m.v *= Math.exp(-dt / 0.08);
          const aim = m.target + m.v * Math.min(since, 0.15);
          m.s += m.v * dt;
          m.s += alongDiff(line, m.s, aim) * pull;
          const p = pointAt(line, m.s);
          const car = disp.get(code);
          if (car) Object.assign(car, { x: p.x, y: p.y, hx: p.hx, hy: p.hy });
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
      const zTarget = followed ? FOLLOW_ZOOM : 1;
      const fxT = followed ? followed.x : (g.bounds.minX + g.bounds.maxX) / 2;
      const fyT = followed ? followed.y : (g.bounds.minY + g.bounds.maxY) / 2;
      const tT = L.view === "tilt" ? TILT : 1;
      const ck = Number.isNaN(cam.fx) ? 1 : 1 - Math.exp(-dt / 0.35);
      const settle = (v: number, target: number, eps: number) =>
        Math.abs(target - v) < eps ? target : v + (target - v) * ck;
      cam.z = settle(cam.z, zTarget, 0.0005);
      cam.t = settle(cam.t, tT, 0.0005);
      cam.fx = Number.isNaN(cam.fx) ? fxT : settle(cam.fx, fxT, 0.05);
      cam.fy = Number.isNaN(cam.fy) ? fyT : settle(cam.fy, fyT, 0.05);
      const tilt = cam.t;
      const fit = 0.9 * Math.min(rw / bw, rh / (bh * tilt));
      const sc = fit * cam.z;
      const cx = rx + rw / 2;
      const cy = ry + rh / 2;
      const project = (p: Pt) => ({ x: cx + (p.x - cam.fx) * sc, y: cy + (p.y - cam.fy) * sc * tilt });
      const roadPx = Math.max(ROAD_MIN_PX, Math.min(ROAD_MAX_PX, ROAD_WIDTH_DM * fit)) * cam.z;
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
          lctx.stroke(P.centre);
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
          lctx.lineCap = "butt";
          lctx.strokeStyle = "#17181e";
          lctx.lineWidth = px(6);
          lctx.stroke(offset(garage, lo, hi));
          lctx.strokeStyle = "rgba(245, 245, 243, 0.25)";
          lctx.lineWidth = px(1);
          lctx.stroke(offset(garage + 3, lo, hi));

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
        lctx.lineCap = "butt";
        lctx.strokeStyle = KERB_WHITE;
        lctx.lineWidth = px(roadPx + 7);
        lctx.stroke(P.kerbs);
        lctx.strokeStyle = KERB_RED;
        lctx.setLineDash([px(5), px(5)]);
        lctx.stroke(P.kerbs);
        lctx.setLineDash([]);
        lctx.lineCap = "round";
        lctx.strokeStyle = TRACK_EDGE;
        lctx.lineWidth = px(roadPx + 3);
        lctx.stroke(P.centre);
        lctx.strokeStyle = ASPHALT;
        lctx.lineWidth = px(roadPx);
        lctx.stroke(P.centre);
        P.sectors.forEach((path, i) => {
          lctx.globalAlpha = 0.13;
          lctx.strokeStyle = SECTOR_LINE_COLORS[i];
          lctx.lineWidth = px(roadPx * 0.9);
          lctx.stroke(path);
          lctx.globalAlpha = 0.6;
          lctx.lineWidth = px(1.4);
          lctx.stroke(path);
        });
        lctx.globalAlpha = 1;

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
      const carPx = Math.max(CAR_MIN_PX, Math.min(CAR_MAX_PX, CAR_LENGTH_DM * sc * 1.6));
      const sel = L.selected;
      const order = [...disp.values()].sort((a, b) => b.position - a.position);
      const si = order.findIndex((c) => c.code === sel);
      if (si >= 0) order.push(order.splice(si, 1)[0]);
      const screen: { car: Car; x: number; y: number }[] = [];
      const pulse = (Math.sin(now / 260) + 1) / 2;

      const placeOnGround = (x: number, y: number, hx: number, hy: number, size: number) => {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.translate(x, y);
        ctx.scale(1, tilt);
        ctx.rotate(Math.atan2(hy, hx));
        ctx.scale(size / 20, size / 20);
      };

      for (const car of order) {
        const p = project(car);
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
        if (car.position === 1) {
          ctx.shadowColor = car.color;
          ctx.shadowBlur = 14 * dpr;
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
        className="absolute inset-0 block h-full w-full bg-deep"
        onPointerMove={(e) => {
          if (onSelectDriver) e.currentTarget.style.cursor = nearest(e) ? "pointer" : "default";
        }}
        onPointerDown={(e) => {
          const code = nearest(e);
          if (code) onSelectDriver?.(code);
        }}
      />
      {!frameData && (
        <div className="absolute inset-0 flex items-center justify-center bg-carbon/70 backdrop-blur-[1px]">
          <p className="font-plex-mono text-[11px] uppercase tracking-[0.16em] text-mute">
            Waiting for telemetry data…
          </p>
        </div>
      )}
    </div>
  );
}
