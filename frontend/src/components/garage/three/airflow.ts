import * as THREE from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";

type Blob = { c: THREE.Vector3; r: THREE.Vector3 };

const BLOBS: Blob[] = [
  { c: new THREE.Vector3(0.1, 0.42, 0), r: new THREE.Vector3(2.7, 0.3, 0.42) },
  { c: new THREE.Vector3(-0.6, 0.83, 0), r: new THREE.Vector3(0.95, 0.2, 0.16) },
  { c: new THREE.Vector3(-0.4, 0.35, 0.53), r: new THREE.Vector3(1.05, 0.2, 0.2) },
  { c: new THREE.Vector3(-0.4, 0.35, -0.53), r: new THREE.Vector3(1.05, 0.2, 0.2) },
  { c: new THREE.Vector3(1.7, 0.36, 0.81), r: new THREE.Vector3(0.38, 0.38, 0.16) },
  { c: new THREE.Vector3(1.7, 0.36, -0.81), r: new THREE.Vector3(0.38, 0.38, 0.16) },
  { c: new THREE.Vector3(-1.7, 0.36, 0.76), r: new THREE.Vector3(0.38, 0.38, 0.21) },
  { c: new THREE.Vector3(-1.7, 0.36, -0.76), r: new THREE.Vector3(0.38, 0.38, 0.21) },
  { c: new THREE.Vector3(-2.62, 0.86, 0), r: new THREE.Vector3(0.28, 0.13, 0.5) },
  { c: new THREE.Vector3(2.85, 0.15, 0), r: new THREE.Vector3(0.26, 0.07, 0.88) },
];

export type FlowSettings = { kmh: number; yawDeg: number; load: number };

export function flowVelocity(p: THREE.Vector3, s: FlowSettings, out: THREE.Vector3, tmp = new THREE.Vector3()) {
  const yaw = (s.yawDeg * Math.PI) / 180;
  const fx = -Math.cos(yaw);
  const fz = Math.sin(yaw);
  out.set(fx, 0, fz);

  for (const b of BLOBS) {
    const dx = (p.x - b.c.x) / b.r.x;
    const dy = (p.y - b.c.y) / b.r.y;
    const dz = (p.z - b.c.z) / b.r.z;
    const q = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (q > 1.7 || q < 1e-4) continue;
    const k = ((1.7 - q) / 1.7) * 1.4;
    tmp.set(dx / b.r.x, dy / b.r.y, dz / b.r.z).normalize();
    const against = tmp.x * fx + tmp.z * fz;
    if (against < 0) tmp.set(tmp.x - against * fx, tmp.y, tmp.z - against * fz);
    out.addScaledVector(tmp, k);
  }
  const load = s.load;

  if (p.x > 2.3 && p.x < 3.4 && Math.abs(p.z) < 0.95 && p.y < 0.5) {
    out.y += (0.12 + 0.35 * load) * (1 - (p.y - 0.15) ** 2 * 4);
    out.z += Math.sign(p.z) * 0.08;
  }

  if (p.y < 0.12 && Math.abs(p.z) < 0.8 && p.x > -1.95 && p.x < 1.2) out.x *= 1.35 + 0.15 * load;
  if (p.x < -1.9 && p.x > -3.2 && Math.abs(p.z) < 0.5 && p.y < 0.5) out.y += 0.18 + 0.18 * load;
  if (p.x < -2.4 && p.x > -4.5 && Math.abs(p.z) < 0.55 && p.y > 0.55 && p.y < 1.4) {
    out.y += (0.1 + 0.55 * load) * Math.exp(-((p.x + 2.8) ** 2) * 0.6);
  }

  for (const [vx, vy, vz, str] of [
    [-2.75, 0.98, 0.5, 0.9],
    [-2.75, 0.98, -0.5, -0.9],
    [2.75, 0.24, 0.88, -0.6],
    [2.75, 0.24, -0.88, 0.6],
  ] as const) {
    if (p.x > vx) continue;
    const ry = p.y - vy;
    const rz = p.z - vz;
    const r2 = ry * ry + rz * rz;
    if (r2 > 0.12) continue;
    const k = (str * (0.25 + load) * 0.18) / (r2 + 0.01);
    out.y += -rz * k;
    out.z += ry * k;
  }

  const along = out.x * fx + out.z * fz;
  if (along < 0.35) {
    out.x += (0.35 - along) * fx;
    out.z += (0.35 - along) * fz;
  }
  return out;
}

type Seed = [number, number, number];
const SEEDS: Seed[] = [
  ...[0.06, 0.16, 0.26, 0.38, 0.5, 0.62, 0.74, 0.86, 0.98, 1.1, 1.24].map((y): Seed => [4.8, y, 0]),
  ...[1, -1].flatMap((s) => [0.1, 0.24, 0.38, 0.52, 0.66, 0.82].map((y): Seed => [4.8, y, s * 0.55])),
  ...[1, -1].flatMap((s) => [0.14, 0.34, 0.56].map((y): Seed => [4.8, y, s * 0.9])),
  ...[1, -1].flatMap((s) => [0.6, 1.0].map((y): Seed => [4.8, y, s * 1.2])),
  ...[0.04, 0.05].flatMap((y) => [-0.4, 0, 0.4].map((z): Seed => [1.3, y, z])),
  [-2.4, 0.99, 0.46],
  [-2.4, 0.99, -0.46],
  [-2.4, 0.93, 0.52],
  [-2.4, 0.93, -0.52],
  [2.9, 0.24, 0.86],
  [2.9, 0.24, -0.86],
];

const SLOW = new THREE.Color("#2f7cf6");
const MID = new THREE.Color("#e9ecf2");
const FAST = new THREE.Color("#D82B0D");

/* ==================== Streamlines ==================== */
export class Streamlines {
  readonly group = new THREE.Group();
  private base: LineMaterial;
  private flow: LineMaterial;
  private lines: { geo: LineGeometry; a: Line2; b: Line2 }[] = [];

  constructor() {
    this.base = new LineMaterial({
      linewidth: 1.4,
      vertexColors: true,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    this.flow = new LineMaterial({
      linewidth: 2.6,
      vertexColors: true,
      dashed: true,
      dashSize: 0.32,
      gapSize: 0.55,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
  }

  setResolution(w: number, h: number) {
    this.base.resolution.set(w, h);
    this.flow.resolution.set(w, h);
  }

  rebuild(s: FlowSettings) {
    this.clear();
    const p = new THREE.Vector3();
    const v = new THREE.Vector3();
    const tmp = new THREE.Vector3();
    const c = new THREE.Color();
    for (const seed of SEEDS) {
      p.set(...seed);
      const pos: number[] = [];
      const col: number[] = [];
      for (let i = 0; i < 420 && p.x > -5.2 && p.x < 5.4 && p.y < 2.2 && Math.abs(p.z) < 2; i++) {
        flowVelocity(p, s, v, tmp);
        const speed = v.length();
        pos.push(p.x, Math.max(0.015, p.y), p.z);
        if (speed < 1) c.copy(SLOW).lerp(MID, Math.max(0, (speed - 0.45) / 0.5));
        else c.copy(MID).lerp(FAST, Math.min(1, (speed - 1) / 0.35));
        col.push(c.r, c.g, c.b);
        p.addScaledVector(v.normalize(), 0.04);
      }
      if (pos.length < 12) continue;
      const geo = new LineGeometry();
      geo.setPositions(pos);
      geo.setColors(col);
      const a = new Line2(geo, this.base);
      const b = new Line2(geo, this.flow);
      b.computeLineDistances();
      this.group.add(a, b);
      this.lines.push({ geo, a, b });
    }
  }

  update(dt: number, kmh: number) {
    // Dashes travel with the air; faster wind, faster dashes
    this.flow.dashOffset -= dt * (0.6 + (kmh / 330) * 2.6);
  }

  private clear() {
    for (const l of this.lines) {
      this.group.remove(l.a, l.b);
      l.geo.dispose();
    }
    this.lines = [];
  }

  dispose() {
    this.clear();
    this.base.dispose();
    this.flow.dispose();
  }
}

/* ==================== Aero Numbers ==================== */
export function aeroForces(kmh: number, load: number) {
  const v = kmh / 3.6;
  const q = 0.5 * 1.2 * v * v;
  const clA = 2.5 + 2.1 * load;
  const cdA = 0.65 + 0.6 * load;
  return {
    downforceKg: (q * clA) / 9.81,
    dragKg: (q * cdA) / 9.81,
    ld: clA / cdA,
    frontPct: 40 + 4 * load,
  };
}
