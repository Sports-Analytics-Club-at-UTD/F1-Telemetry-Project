import * as THREE from "three";
import type { CarModel } from "./buildCar";
import type { FlowSettings } from "./airflow";

const LOW = new THREE.Color("#2f6df6");
const ZERO = new THREE.Color("#c9ced8");
const HIGH = new THREE.Color("#D82B0D");

/* ==================== Pressure Coefficient ==================== */
// Teaching estimate of Cp from where a surface sits and which way it faces, not CFD
export function surfacePressure(p: THREE.Vector3, n: THREE.Vector3, s: FlowSettings) {
  const yaw = (s.yawDeg * Math.PI) / 180;
  const facing = n.x * Math.cos(yaw) - n.z * Math.sin(yaw);
  const load = 0.45 + 0.55 * s.load;
  let cp = facing > 0 ? facing * facing : -0.06 * (1 - facing * facing);
  const frontWing = p.x > 2.15 && p.y < 0.45;
  const rearWing = p.x < -2.2 && p.y > 0.55;
  if (frontWing || rearWing) cp += n.y < 0 ? -1.15 * load * -n.y : 0.45 * load * n.y;
  else if (n.y > 0.5 && p.y > 0.4) cp -= 0.35 * n.y;
  if (p.y < 0.2 && n.y < -0.4 && Math.abs(p.z) < 0.9 && p.x > -2.3 && p.x < 1.4) cp -= 1.2 * -n.y;
  if (p.x < -1.9 && p.x > -2.9 && p.y < 0.45 && Math.abs(p.z) < 0.6 && n.y < 0) cp -= 0.6;
  // Air speeds up through the sidepod undercut and over the shoulders of the body
  if (p.x > -1.6 && p.x < 0.7 && p.y < 0.55 && Math.abs(p.z) > 0.3 && n.y < 0.2) cp -= 0.55 * (1 - Math.abs(n.y));
  if (p.y > 0.55 && Math.abs(n.z) > 0.4 && p.x > -2 && p.x < 1.2) cp -= 0.3;
  return THREE.MathUtils.clamp(cp, -1.4, 1);
}

/* ==================== Pressure Map ==================== */
export class PressureMap {
  private mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 });
  private on = false;
  private key = "";

  constructor(private car: CarModel) {}

  set(on: boolean, s: FlowSettings) {
    const key = `${s.yawDeg}|${s.load.toFixed(2)}`;
    if (on && key !== this.key) {
      this.key = key;
      this.paint(s);
    }
    if (on === this.on) return;
    this.on = on;
    for (const m of this.car.meshes) {
      const g = m.geometry;
      if (on && g.userData.pressure) {
        m.userData.paint ??= m.material;
        m.material = this.mat;
        g.setAttribute("color", g.userData.pressure);
      } else if (!on && m.userData.paint) {
        m.material = m.userData.paint;
        delete m.userData.paint;
        if (g.userData.ownColor) g.setAttribute("color", g.userData.ownColor);
      }
    }
  }

  private paint(s: FlowSettings) {
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    const c = new THREE.Color();
    const normal = new THREE.Matrix3();
    const done = new Map<THREE.BufferAttribute | THREE.InterleavedBufferAttribute, THREE.BufferAttribute>();
    this.car.root.updateMatrixWorld(true);
    for (const m of this.car.meshes) {
      const g = m.geometry;
      const pos = g.getAttribute("position");
      const nor = g.getAttribute("normal");
      if (!nor) continue;
      let colors = done.get(pos);
      if (!colors) {
        normal.getNormalMatrix(m.matrixWorld);
        const arr = new Float32Array(pos.count * 3);
        for (let i = 0; i < pos.count; i++) {
          p.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
          n.fromBufferAttribute(nor, i).applyMatrix3(normal).normalize();
          const cp = surfacePressure(p, n, s);
          const k = Math.sqrt(Math.min(1, Math.abs(cp) / (cp < 0 ? 1.1 : 0.9)));
          c.copy(ZERO).lerp(cp < 0 ? LOW : HIGH, k);
          arr[i * 3] = c.r;
          arr[i * 3 + 1] = c.g;
          arr[i * 3 + 2] = c.b;
        }
        colors = new THREE.BufferAttribute(arr, 3);
        done.set(pos, colors);
      }
      if (g.getAttribute("color") && !g.userData.pressure) g.userData.ownColor = g.getAttribute("color");
      g.userData.pressure = colors;
      if (this.on) g.setAttribute("color", colors);
    }
  }

  dispose() {
    this.set(false, { kmh: 0, yawDeg: 0, load: 0 });
    for (const m of this.car.meshes) {
      const g = m.geometry;
      if (!g.userData.pressure) continue;
      if (g.userData.ownColor) g.setAttribute("color", g.userData.ownColor);
      else g.deleteAttribute("color");
      delete g.userData.pressure;
      delete g.userData.ownColor;
    }
    this.mat.dispose();
  }
}
