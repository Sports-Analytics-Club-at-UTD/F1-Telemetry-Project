import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { buildCar, LIFT, type CarModel, type PartId, type Piece } from "./buildCar";
import type { CarModelFile } from "@/data/constructors/carModels";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

// Cars come ready from the prepare cars script, already in car space
const CAR_LENGTH = 5.6;
const INTERNALS: PartId[] = ["power-unit", "gearbox", "battery", "fuel"];
const INTERIOR = { url: "/models/internals.glb", parts: ["power-unit", "battery", "fuel"] as PartId[], wheelbase: 3.4 };

/* ==================== Parts ==================== */
const partOf = (o: THREE.Object3D | null): PartId | null => {
  for (; o; o = o.parent) if (o.userData.part) return o.userData.part as PartId;
  return null;
};

/* ==================== Paint ==================== */
function tame(mat: THREE.Material) {
  if (!(mat instanceof THREE.MeshStandardMaterial)) return;
  mat.metalness = Math.min(mat.metalness, 0.35);
  mat.roughness = Math.max(mat.roughness, 0.28);
  mat.envMapIntensity = 1.15;
}

/* ==================== Prepare ==================== */
type Prepared = {
  meshes: { mesh: THREE.Mesh; part: PartId }[];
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

  const boxes = new Map<PartId, THREE.Box3>();
  const meshes: Prepared["meshes"] = [];
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const part = partOf(o);
    if (!part) return console.warn(`${file.url}: ${o.name} has no part, run npm run cars`);
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(tame);
    if (!boxes.has(part)) boxes.set(part, new THREE.Box3());
    boxes.get(part)!.union(new THREE.Box3().setFromObject(o));
    meshes.push({ mesh: o, part });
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

  for (const { mesh: m, part } of prep.meshes) {
    const g = new THREE.BufferGeometry();
    for (const [name, attr] of Object.entries(m.geometry.attributes)) g.setAttribute(name, attr);
    g.setIndex(m.geometry.index);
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
