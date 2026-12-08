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

  // Air slides around each body part
  for (const b of BLOBS) {
    const dx = (p.x - b.c.x) / b.r.x;
    const dy = (p.y - b.c.y) / b.r.y;
    const dz = (p.z - b.c.z) / b.r.z;
    const q = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (q > 1.8 || q < 1e-4) continue;
    const t = Math.min(1, (1.8 - q) / 0.8);
    const w = t * t * (3 - 2 * t);
    tmp.set(dx / b.r.x, dy / b.r.y, dz / b.r.z).normalize();
    const into = out.dot(tmp);
    if (into < 0) out.addScaledVector(tmp, -into * w);
    if (q < 1) out.addScaledVector(tmp, (1 - q) * 1.5);
    const front = -(tmp.x * fx + tmp.z * fz);
    out.multiplyScalar(1 + w * (0.32 * (1 - Math.abs(front)) - 0.4 * Math.max(0, front)));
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
    // Dashes travel with the air, faster wind means faster dashes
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

/* ==================== Flow Particles ==================== */
export type FlowView = "smoke" | "wand" | "lines";

const COUNT = 1600;
const TRAIL = 10;
const WAND_COUNT = 500;
// Smoke comes from a rake of nozzles upstream, so it forms clean lanes
const RAKE: [number, number][] = [0.05, 0.13, 0.22, 0.33, 0.45, 0.58, 0.72, 0.88, 1.06, 1.28].flatMap((y) =>
  [-1.25, -0.85, -0.5, -0.18, 0.18, 0.5, 0.85, 1.25].map((z): [number, number] => [y, z]),
);
const WHEELS: [number, number][] = [
  [1.7, 0.81],
  [1.7, -0.81],
  [-1.7, 0.76],
  [-1.7, -0.76],
];

// World units per second of the free stream at a wind speed
export const tunnelPace = (kmh: number) => (kmh / 3.6) * 0.06;

export class FlowParticles {
  readonly group = new THREE.Group();
  private head = new Float32Array(COUNT * 3);
  private trail = new Float32Array(COUNT * TRAIL * 3);
  private phase = new Float32Array(COUNT);
  private age = new Float32Array(COUNT);
  private geo = new THREE.BufferGeometry();
  private mat: THREE.LineBasicMaterial;
  private v = new THREE.Vector3();
  private p = new THREE.Vector3();
  private tmp = new THREE.Vector3();
  private c = new THREE.Color();
  private time = 0;
  view: FlowView = "smoke";
  wand = { y: 0.42, z: 0.3 };
  neutral = false;

  constructor(s: FlowSettings) {
    const segs = COUNT * (TRAIL - 1) * 2;
    this.geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(segs * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(segs * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: true,
    });
    const lines = new THREE.LineSegments(this.geo, this.mat);
    lines.frustumCulled = false;
    this.group.add(lines);
    for (let i = 0; i < COUNT; i++) {
      this.phase[i] = Math.random() * 100;
      this.spawn(i, s, -7 + Math.random() * 12.2);
    }
  }

  setView(view: FlowView) {
    if (view === this.view) return;
    this.view = view;
    this.group.visible = view !== "lines";
    for (let i = 0; i < COUNT; i++) this.spawn(i, null, view === "wand" ? 5.2 - Math.random() * 12 : -7 + Math.random() * 12.2);
  }

  private spawn(i: number, s: FlowSettings | null, x = 5.2) {
    const yaw = ((s?.yawDeg ?? 0) * Math.PI) / 180;
    let y: number;
    let z: number;
    if (this.view === "wand") {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 0.035;
      y = this.wand.y + Math.cos(a) * r;
      z = this.wand.z + Math.sin(a) * r;
    } else {
      const [ry, rz] = RAKE[i % RAKE.length];
      y = ry + (Math.random() - 0.5) * 0.018;
      z = rz + (Math.random() - 0.5) * 0.018;
    }
    // Emit from a rake upstream of the car, turned with the crosswind
    const px = x * Math.cos(yaw) + z * Math.sin(yaw);
    const pz = -x * Math.sin(yaw) + z * Math.cos(yaw);
    this.head.set([px, y, pz], i * 3);
    for (let k = 0; k < TRAIL; k++) this.trail.set([px, y, pz], (i * TRAIL + k) * 3);
    this.age[i] = 0;
  }

  update(dt: number, s: FlowSettings) {
    if (this.view === "lines") return;
    this.time += dt;
    const pace = tunnelPace(s.kmh);
    const gust = 0.12 + (s.kmh / 340) * 0.3;
    const active = this.view === "wand" ? WAND_COUNT : COUNT;
    const glow = (this.view === "wand" ? 0.5 : 0.24) + (s.kmh / 340) * 0.24;
    const pos = this.geo.attributes.position.array as Float32Array;
    const col = this.geo.attributes.color.array as Float32Array;
    const { p, v, tmp, c } = this;

    for (let i = 0; i < COUNT; i++) {
      const base = i * (TRAIL - 1) * 6;
      if (i >= active) {
        pos.fill(0, base, base + (TRAIL - 1) * 6);
        col.fill(0, base, base + (TRAIL - 1) * 6);
        continue;
      }
      p.fromArray(this.head, i * 3);
      flowVelocity(p, s, v, tmp);
      const speed = v.length();
      const ph = this.phase[i];

      // Turbulent wake behind the rear wing and each wheel, stronger at speed
      let churn = 0;
      if (p.x < -2.6 && p.x > -7 && Math.abs(p.z) < 1.15 && p.y < 1.7) churn = Math.min(1, (-2.6 - p.x) * 0.8);
      for (const [wx, wz] of WHEELS) {
        if (p.x < wx - 0.3 && p.x > wx - 3 && Math.abs(p.z - wz) < 0.38 && p.y < 0.8) churn = Math.max(churn, 0.8);
      }
      if (churn > 0) {
        const t = this.time;
        v.y += churn * gust * Math.sin(ph + t * 3.1 + p.x * 1.7);
        v.z += churn * gust * Math.cos(ph * 1.3 + t * 2.6 + p.x * 1.3);
      }

      p.addScaledVector(v, pace * dt);
      p.y = Math.max(0.015, p.y);
      this.age[i] += dt;
      const gone = p.x < -7.2 || p.x > 6 || Math.abs(p.z) > 3.2 || p.y > 2.8 || this.age[i] > 14;

      const tr = i * TRAIL * 3;
      this.trail.copyWithin(tr + 3, tr, tr + (TRAIL - 1) * 3);
      this.trail[tr] = p.x;
      this.trail[tr + 1] = p.y;
      this.trail[tr + 2] = p.z;
      p.toArray(this.head, i * 3);

      if (this.neutral) c.setRGB(0.75, 0.78, 0.84);
      else if (speed < 0.97) c.copy(SLOW).lerp(MID, Math.max(0, (speed - 0.6) / 0.37));
      else c.copy(MID).lerp(FAST, Math.min(1, (speed - 0.97) / 0.25));
      const fadeIn = Math.min(1, this.age[i] * 3);

      for (let k = 0; k < TRAIL - 1; k++) {
        const o = base + k * 6;
        const a = tr + k * 3;
        pos[o] = this.trail[a];
        pos[o + 1] = this.trail[a + 1];
        pos[o + 2] = this.trail[a + 2];
        pos[o + 3] = this.trail[a + 3];
        pos[o + 4] = this.trail[a + 4];
        pos[o + 5] = this.trail[a + 5];
        const f0 = glow * fadeIn * (1 - k / (TRAIL - 1));
        const f1 = glow * fadeIn * (1 - (k + 1) / (TRAIL - 1));
        col[o] = c.r * f0;
        col[o + 1] = c.g * f0;
        col[o + 2] = c.b * f0;
        col[o + 3] = c.r * f1;
        col[o + 4] = c.g * f1;
        col[o + 5] = c.b * f1;
      }
      if (gone) this.spawn(i, s);
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }

  dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}
