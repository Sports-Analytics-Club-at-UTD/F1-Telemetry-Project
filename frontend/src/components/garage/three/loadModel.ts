import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { buildCar, LIFT, type CarModel, type PartId, type Piece } from "./buildCar";
import type { CarModelFile } from "@/data/constructors/carModels";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

const CAR_LENGTH = 5.6;
const INTERNALS: PartId[] = ["power-unit", "gearbox", "battery", "fuel"];
const INTERIOR = { url: "/models/internals.glb", parts: ["power-unit", "battery", "fuel"] as PartId[], wheelbase: 3.4 };

/* ==================== Classify ==================== */
const NAME_HINTS: [RegExp, PartId][] = [
  [/tyre|tire|wheel|rim|pirelli/i, "tyres"],
  [/brake|disc|caliper/i, "brakes"],
  [/susp|wishbone|pushrod|pullrod|arm|upright/i, "suspension"],
  [/front.?wing|fw_|nosewing/i, "front-wing"],
  [/rear.?wing|rw_|drs|beam.?wing/i, "rear-wing"],
  [/floor|diffuser|plank|skid/i, "floor"],
  [/sidepod|side.?pod|radiator|engine.?cover|cover|airbox/i, "sidepods"],
  [/engine|turbo|exhaust|power.?unit/i, "power-unit"],
  [/gearbox|gear.?box/i, "gearbox"],
  [/halo|cockpit|chassis|nose|helmet|driver|seat|steering|mirror|monocoque|body/i, "chassis"],
];

function classify(c: THREE.Vector3, size: THREE.Vector3): PartId {
  const nearAxle = Math.abs(Math.abs(c.x) - 1.7) < 0.5;
  const side = Math.abs(c.z);
  if (nearAxle && side > 0.5 && size.y > 0.35 && c.y < 0.75) return "tyres";
  if (nearAxle && side < 0.85 && size.z > 0.25 && size.y < 0.25 && c.y < 0.75) return "suspension";
  if (nearAxle && side > 0.45 && c.y < 0.65) return "brakes";
  if (c.x > 2.1 && c.y < 0.45) return "front-wing";
  if (c.x < -2.0 && c.y > 0.45) return "rear-wing";
  if (c.y < 0.16 && size.y < 0.15) return "floor";
  if (side > 0.3 && c.x > -1.9 && c.x < 0.8 && c.y < 0.7) return "sidepods";
  return "chassis";
}

/* ==================== Islands ==================== */
function splitMesh(mesh: THREE.Mesh, boxes: Map<PartId, THREE.Box3>): Map<PartId, number[]> {
  const g = mesh.geometry;
  const pos = g.attributes.position;
  const n = pos.count;
  const src = g.index ? g.index.array : null;
  const triCount = (src ? src.length : n) / 3;
  const vert = (t: number, j: number) => (src ? src[t * 3 + j] : t * 3 + j);

  const world = new Float32Array(n * 3);
  const v = new THREE.Vector3();
  const keyOf = new Map<number, number>();
  const weld = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    world[i * 3] = v.x;
    world[i * 3 + 1] = v.y;
    world[i * 3 + 2] = v.z;
    const q = (x: number) => Math.round(x * 500) + 8192;
    const k = (q(v.x) * 16384 + q(v.y)) * 16384 + q(v.z);
    let id = keyOf.get(k);
    if (id === undefined) keyOf.set(k, (id = keyOf.size));
    weld[i] = id;
  }

  const parent = Int32Array.from({ length: keyOf.size }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) x = parent[x] = parent[parent[x]];
    return x;
  };
  for (let t = 0; t < triCount; t++) {
    const a = find(weld[vert(t, 0)]);
    const b = find(weld[vert(t, 1)]);
    const c = find(weld[vert(t, 2)]);
    parent[b] = a;
    parent[c] = a;
  }

  const island = new Int32Array(keyOf.size).fill(-1);
  const box: number[] = [];
  const islandOf = (t: number) => {
    const r = find(weld[vert(t, 0)]);
    if (island[r] < 0) {
      island[r] = box.length / 6;
      box.push(Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity);
    }
    return island[r];
  };
  const triIsland = new Int32Array(triCount);
  for (let t = 0; t < triCount; t++) {
    const id = (triIsland[t] = islandOf(t));
    for (let j = 0; j < 3; j++) {
      const i = vert(t, j) * 3;
      for (let a = 0; a < 3; a++) {
        box[id * 6 + a] = Math.min(box[id * 6 + a], world[i + a]);
        box[id * 6 + 3 + a] = Math.max(box[id * 6 + 3 + a], world[i + a]);
      }
    }
  }

  const islandPart: PartId[] = [];
  for (let id = 0; id < box.length / 6; id++) {
    const b = new THREE.Box3(
      new THREE.Vector3(box[id * 6], box[id * 6 + 1], box[id * 6 + 2]),
      new THREE.Vector3(box[id * 6 + 3], box[id * 6 + 4], box[id * 6 + 5]),
    );
    const part = classify(b.getCenter(new THREE.Vector3()), b.getSize(new THREE.Vector3()));
    islandPart.push(part);
    if (!boxes.has(part)) boxes.set(part, new THREE.Box3());
    boxes.get(part)!.union(b);
  }
  const out = new Map<PartId, number[]>();
  for (let t = 0; t < triCount; t++) {
    const part = islandPart[triIsland[t]];
    let list = out.get(part);
    if (!list) out.set(part, (list = []));
    list.push(vert(t, 0), vert(t, 1), vert(t, 2));
  }
  return out;
}

/* ==================== Paint ==================== */
function tame(mat: THREE.Material) {
  if (!(mat instanceof THREE.MeshStandardMaterial)) return;
  mat.metalness = Math.min(mat.metalness, 0.35);
  mat.roughness = Math.max(mat.roughness, 0.28);
  mat.envMapIntensity = 1.15;
}

/* ==================== Prepare ==================== */
type Prepared = {
  meshes: { mesh: THREE.Mesh; parts: [PartId, THREE.BufferAttribute][] }[];
  boxes: Map<PartId, THREE.Box3>;
};
const prepared = new Map<string, Promise<Prepared>>();

export function preloadCarModel(file: CarModelFile): Promise<Prepared> {
  if (!prepared.has(file.url)) {
    const job = prepare(file);
    prepared.set(file.url, job);
    job.catch(() => prepared.delete(file.url));
  }
  return prepared.get(file.url)!;
}

let loader: GLTFLoader | null = null;
const gltfLoader = () =>
  (loader ??= new GLTFLoader()
    .setDRACOLoader(new DRACOLoader().setDecoderPath("/draco/"))
    .setMeshoptDecoder(MeshoptDecoder));

async function prepare(file: CarModelFile): Promise<Prepared> {
  const gltf: GLTF = await gltfLoader().loadAsync(file.url);
  const scene = gltf.scene;

  scene.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(scene);
  let size = box.getSize(new THREE.Vector3());
  const holder = new THREE.Group();
  holder.add(scene);
  if (size.z > size.x) holder.rotation.y = Math.PI / 2;
  if (file.flip) holder.rotation.y += Math.PI;
  holder.rotation.y += ((file.yawDeg ?? 0) * Math.PI) / 180;
  holder.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(holder);
  size = box.getSize(new THREE.Vector3());
  holder.scale.setScalar(CAR_LENGTH / Math.max(size.x, 1e-6));
  holder.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(holder);
  const centre = box.getCenter(new THREE.Vector3());
  holder.position.set(-centre.x, -box.min.y, -centre.z);
  holder.updateMatrixWorld(true);

  if (file.flip === undefined) {
    const end = { front: 0, rear: 0 };
    const v = new THREE.Vector3();
    holder.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 7) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        if (v.x > CAR_LENGTH * 0.33) end.front = Math.max(end.front, v.y);
        if (v.x < -CAR_LENGTH * 0.33) end.rear = Math.max(end.rear, v.y);
      }
    });
    if (end.front > end.rear) {
      holder.rotation.y += Math.PI;
      holder.position.x *= -1;
      holder.position.z *= -1;
      holder.updateMatrixWorld(true);
    }
  }

  const boxes = new Map<PartId, THREE.Box3>();
  const meshes: Prepared["meshes"] = [];
  holder.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(tame);
    const named = NAME_HINTS.find(([re]) => re.test(`${o.name} ${o.parent?.name ?? ""}`))?.[1];
    let split: Map<PartId, number[]>;
    if (named) {
      const b = new THREE.Box3().setFromObject(o);
      if (!boxes.has(named)) boxes.set(named, new THREE.Box3());
      boxes.get(named)!.union(b);
      const count = o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count;
      split = new Map([
        [named, Array.from({ length: count }, (_, i) => (o.geometry.index ? o.geometry.index.getX(i) : i))],
      ]);
    } else split = splitMesh(o, boxes);
    meshes.push({
      mesh: o,
      parts: [...split].map(([part, idx]) => {
        const big = o.geometry.attributes.position.count > 65535;
        return [part, new THREE.BufferAttribute(big ? new Uint32Array(idx) : new Uint16Array(idx), 1)];
      }),
    });
  });
  return { meshes, boxes };
}

/* ==================== Interior ==================== */
let interior: Promise<THREE.Object3D | null> | null = null;

export function preloadInterior(): Promise<THREE.Object3D | null> {
  interior ??= gltfLoader()
    .loadAsync(INTERIOR.url)
    .then((g) => g.scene)
    .catch((err) => {
      console.warn("Car interior failed to load, using the procedural parts", err);
      interior = null;
      return null;
    });
  return interior;
}

/* ==================== Load Model ==================== */
export async function loadCarModel(file: CarModelFile): Promise<CarModel> {
  const prep = await preloadCarModel(file);
  const root = new THREE.Group();
  const pieces: Piece[] = [];
  const meshes: THREE.Mesh[] = [];
  const shellMats: THREE.Material[] = [];
  const disposables: { dispose: () => void }[] = [];
  const groups = new Map<PartId, THREE.Group>();

  for (const [part, pbox] of prep.boxes) {
    const group = new THREE.Group();
    const home = pbox.getCenter(new THREE.Vector3());
    group.position.copy(home);
    root.add(group);
    group.updateMatrixWorld(true);
    groups.set(part, group);
    pieces.push({ group, part, home, apart: home.clone().setY(home.y + LIFT[part]) });
  }

  for (const { mesh: m, parts } of prep.meshes) {
    for (const [part, index] of parts) {
      const g = new THREE.BufferGeometry();
      for (const [name, attr] of Object.entries(m.geometry.attributes)) g.setAttribute(name, attr);
      g.setIndex(index);
      g.boundingSphere = m.geometry.boundingSphere;
      disposables.push(g);
      const mats = (Array.isArray(m.material) ? m.material : [m.material]).map((mat) => {
        const c = mat.clone();
        disposables.push(c);
        if (part === "chassis" || part === "sidepods") shellMats.push(c);
        return c;
      });
      const sub = new THREE.Mesh(g, Array.isArray(m.material) ? mats : mats[0]);
      m.matrixWorld.decompose(sub.position, sub.quaternion, sub.scale);
      sub.castShadow = true;
      sub.receiveShadow = true;
      sub.userData.partId = part;
      meshes.push(sub);
      root.add(sub);
      sub.updateMatrixWorld(true);
      groups.get(part)!.attach(sub);
    }
  }

  const has = new Set(pieces.map((p) => p.part));
  const scene = await preloadInterior();
  const tyres = prep.boxes.get("tyres");
  if (scene && tyres) {
    const size = tyres.getSize(new THREE.Vector3());
    const scale = (size.x - size.y) / INTERIOR.wheelbase;
    const mid = tyres.getCenter(new THREE.Vector3()).x;
    for (const part of INTERIOR.parts) {
      const node = scene.getObjectByName(part);
      if (!node || has.has(part)) continue;
      const content = node.clone(true);
      content.scale.setScalar(scale);
      content.position.set(mid, 0, 0);
      content.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const own = (mat: THREE.Material) => {
          const c = mat.clone();
          if (c instanceof THREE.MeshStandardMaterial) {
            c.roughness = Math.max(c.roughness, 0.22);
            c.envMapIntensity = 1.15;
          }
          disposables.push(c);
          return c;
        };
        o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
        o.castShadow = true;
        o.receiveShadow = true;
        o.userData.partId = part;
        meshes.push(o);
      });
      root.add(content);
      content.updateMatrixWorld(true);
      const home = new THREE.Box3().setFromObject(content).getCenter(new THREE.Vector3());
      const group = new THREE.Group();
      group.position.copy(home);
      root.add(group);
      group.updateMatrixWorld(true);
      group.attach(content);
      pieces.push({ group, part, home, apart: home.clone().setY(home.y + LIFT[part]) });
      has.add(part);
    }
  }

  const inner = buildCar();
  const innerBox = new THREE.Box3().setFromObject(inner.root);
  const k = CAR_LENGTH / Math.max(innerBox.max.x - innerBox.min.x, 1e-6);
  const innerParts = new Set<PartId>();
  for (const p of inner.pieces) {
    if (!INTERNALS.includes(p.part) || has.has(p.part)) continue;
    innerParts.add(p.part);
    p.group.scale.setScalar(k);
    p.home.multiplyScalar(k);
    p.apart.copy(p.home).setY(p.home.y + LIFT[p.part]);
    p.group.position.copy(p.home);
    root.add(p.group);
    pieces.push(p);
  }
  meshes.push(...inner.meshes.filter((m) => innerParts.has(m.userData.partId as PartId)));
  disposables.push({ dispose: inner.dispose });

  const matsOf = (m: THREE.Mesh) => (Array.isArray(m.material) ? m.material : [m.material]);
  return {
    root,
    pieces,
    meshes,
    setLivery: () => {},
    setCompound: () => {},
    setWingMode: () => {},
    setXray: (on) => {
      for (const m of shellMats) {
        const own = (m.userData.own ??= { transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite });
        m.transparent = on || own.transparent;
        m.opacity = on ? Math.min(0.16, own.opacity) : own.opacity;
        m.depthWrite = on ? false : own.depthWrite;
        m.needsUpdate = true;
      }
    },
    setHighlight: (hover, selected) => {
      for (const mesh of meshes) {
        const part = mesh.userData.partId as PartId;
        const on = part === hover && part !== selected ? 0.22 : 0;
        for (const mat of matsOf(mesh)) {
          if (!("emissive" in mat) || mat.name === "light") continue;
          const std = mat as THREE.MeshStandardMaterial;
          std.emissive.set(on ? "#D82B0D" : "#000000");
          std.emissiveIntensity = on;
        }
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
