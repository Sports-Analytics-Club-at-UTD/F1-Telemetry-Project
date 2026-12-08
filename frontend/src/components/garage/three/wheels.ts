import * as THREE from "three";
import type { CarModel } from "./buildCar";

// Hub centres sit on the outer face of each wheel, where the tunnel restraint arms attach
export type WheelRig = { radius: number; hubs: THREE.Vector3[]; spin: (angle: number) => void; dispose: () => void };

/* ==================== Wheel Rig ==================== */
// Splits the tyres by corner and hangs each on a pivot at its axle
export function rigWheels(car: CarModel): WheelRig | null {
  const tyres = car.meshes.filter((m) => m.userData.partId === "tyres" && m.visible);
  if (!tyres.length) return null;
  car.root.updateMatrixWorld(true);
  const all = new THREE.Box3();
  for (const m of tyres) all.expandByObject(m);
  const mid = all.getCenter(new THREE.Vector3());
  const corners = [0, 1, 2, 3].map(() => ({ meshes: [] as THREE.Mesh[], box: new THREE.Box3() }));
  const made: THREE.BufferGeometry[] = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();

  for (const m of tyres) {
    const g = m.geometry;
    const pos = g.getAttribute("position");
    const index = g.getIndex();
    const at = (i: number) => (index ? index.getX(i) : i);
    const tris = (index ? index.count : pos.count) / 3;
    const lists: number[][] = [[], [], [], []];
    for (let t = 0; t < tris; t++) {
      const i0 = at(t * 3);
      const i1 = at(t * 3 + 1);
      const i2 = at(t * 3 + 2);
      m.localToWorld(a.fromBufferAttribute(pos, i0));
      m.localToWorld(b.fromBufferAttribute(pos, i1));
      m.localToWorld(c.fromBufferAttribute(pos, i2));
      const cx = (a.x + b.x + c.x) / 3;
      const cz = (a.z + b.z + c.z) / 3;
      const q = +(cx > mid.x) * 2 + +(cz > mid.z);
      lists[q].push(i0, i1, i2);
      corners[q].box.expandByPoint(a).expandByPoint(b).expandByPoint(c);
    }
    const used = lists.flatMap((l, q) => (l.length ? [q] : []));
    if (used.length === 1) {
      corners[used[0]].meshes.push(m);
      continue;
    }
    for (const q of used) {
      const sub = new THREE.BufferGeometry();
      for (const [name, attr] of Object.entries(g.attributes)) sub.setAttribute(name, attr);
      sub.setIndex(new THREE.BufferAttribute(pos.count > 65535 ? new Uint32Array(lists[q]) : new Uint16Array(lists[q]), 1));
      made.push(sub);
      const piece = new THREE.Mesh(sub, m.material);
      piece.userData = { ...m.userData };
      piece.castShadow = m.castShadow;
      piece.receiveShadow = m.receiveShadow;
      piece.position.copy(m.position);
      piece.quaternion.copy(m.quaternion);
      piece.scale.copy(m.scale);
      m.parent!.add(piece);
      piece.updateMatrixWorld(true);
      corners[q].meshes.push(piece);
    }
    m.visible = false;
  }

  const pivots: THREE.Group[] = [];
  const hubs: THREE.Vector3[] = [];
  let radius = 0;
  for (const corner of corners) {
    if (!corner.meshes.length) continue;
    const centre = corner.box.getCenter(new THREE.Vector3());
    const parent = corner.meshes[0].parent!;
    const pivot = new THREE.Group();
    parent.add(pivot);
    pivot.position.copy(parent.worldToLocal(centre.clone()));
    pivot.updateMatrixWorld(true);
    for (const m of corner.meshes) pivot.attach(m);
    pivots.push(pivot);
    hubs.push(centre.clone().setZ(centre.z > 0 ? corner.box.max.z : corner.box.min.z));
    radius += (corner.box.max.y - corner.box.min.y) / 2;
  }
  radius = radius / Math.max(1, pivots.length) || 0.36;

  return {
    radius,
    hubs,
    spin: (angle) => pivots.forEach((p) => (p.rotation.z = angle)),
    dispose: () => made.forEach((g) => g.dispose()),
  };
}
