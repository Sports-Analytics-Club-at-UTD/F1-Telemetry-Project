/* ==================== Prepare Cars ==================== */
// Turns each raw car in data/car-models into the GLB the garage loads
// Every car comes out the same size and facing the same way with one node per part, tyres get one per corner
//
//   npm run cars                       every car in data/car-models/cars.json
//   npm run cars -- mercedes ferrari   only these
//   npm run cars -- --preview          also writes flat-coloured copies to data/car-models/preview to check the sorting
//
// Fix a wrong part with an override on that car in cars.json, then run it again
//   { "part": "brakes", "material": "wheel_hub" }                   every piece with this material
//   { "part": "brakes", "box": [[1.4, 0, 0.5], [2, 0.7, 1]] }        every piece whose centre is inside this box
// With both keys both must match, the last matching override wins
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, draco, prune, textureCompress } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import sharp from "sharp";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(HERE, "../../data/car-models");
const OUT = path.resolve(HERE, "../public/models");
const PARTS = ["front-wing", "suspension", "brakes", "chassis", "sidepods", "floor", "tyres", "rear-wing"];
const PREVIEW_COLORS = {
  "front-wing": [0.95, 0.75, 0.1],
  suspension: [0.6, 0.3, 0.9],
  brakes: [0.95, 0.35, 0.1],
  chassis: [0.75, 0.75, 0.78],
  sidepods: [0.2, 0.6, 0.95],
  floor: [0.2, 0.85, 0.4],
  tyres: [0.12, 0.12, 0.12],
  "rear-wing": [0.9, 0.15, 0.4],
};

/* ==================== Classify ==================== */
// Material names in these models say what most pieces are; geometry decides the rest
const MATERIAL_HINTS = [
  [/tread|sidewall|tyre|tire/i, "tyres"],
  [/wheel_hub|_wheel$/i, "rim"],
  [/disc|brake|caliper/i, "brakes"],
  [/steering|_sw\b|^sw_|_sw_|cinture|driver_color|colordriver|lcd|revs/i, "chassis"],
];

// Where the wheels are, measured from the tyre pieces; every rule below is relative to them
const DEFAULT_AXLE = { y: 0.36, r: 0.36, inner: 0.55 };
function measureWheels(pieces) {
  const corners = {};
  for (const b of pieces) {
    const c = b.min.map((v, k) => (v + b.max[k]) / 2);
    const box = (corners[cornerOf(c)] ??= { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
    for (let k = 0; k < 3; k++) {
      box.min[k] = Math.min(box.min[k], b.min[k]);
      box.max[k] = Math.max(box.max[k], b.max[k]);
    }
  }
  const axle = (end, fallbackX) => {
    const boxes = Object.entries(corners).filter(([k]) => k[0] === end).map(([, b]) => b);
    if (!boxes.length) return { x: fallbackX, ...DEFAULT_AXLE };
    const mean = (f) => boxes.reduce((s, b) => s + f(b), 0) / boxes.length;
    return {
      x: mean((b) => (b.min[0] + b.max[0]) / 2),
      y: mean((b) => (b.min[1] + b.max[1]) / 2),
      r: mean((b) => (b.max[1] - b.min[1]) / 2),
      inner: mean((b) => Math.min(Math.abs(b.min[2]), Math.abs(b.max[2]))),
    };
  };
  return { front: axle("f", 1.7), rear: axle("r", -1.7) };
}

function byShape(b, round, wheels) {
  const c = b.min.map((v, k) => (v + b.max[k]) / 2);
  const size = b.max.map((v, k) => v - b.min[k]);
  const side = Math.abs(c[2]);
  const reach = Math.max(Math.abs(b.min[2]), Math.abs(b.max[2]));
  const front = c[0] > (wheels.front.x + wheels.rear.x) / 2;
  const w = front ? wheels.front : wheels.rear;
  const along = c[0] - w.x;
  const fromHub = Math.hypot(along, c[1] - w.y);
  if (front && along > w.r * 0.75 && c[1] < 0.5) return "front-wing";
  if (!front && along < -w.r * 0.3 && c[1] > 0.45) return "rear-wing";
  if (round && side > w.inner - 0.1 && fromHub < w.r * 0.3) return "tyres";
  // Arms run from the chassis out to the wheel; brakes sit inside the wheel
  const arm = Math.abs(along) < 0.6 && size[2] > 0.3 && size[1] < 0.3 && reach > w.inner - 0.2 && side < w.inner + 0.1;
  if (arm && c[1] > 0.1 && c[1] < w.y + w.r * 1.2) return "suspension";
  if (fromHub < w.r * 0.95 && side > w.inner - 0.3 && Math.max(...size) < w.r * 2.2) return "brakes";
  if (c[1] < 0.2 && size[1] < 0.18) return "floor";
  if (!front && along < 0.2 && along > -1.2 && c[1] < 0.45 && side < 0.7 && size[1] < 0.35) return "floor";
  if (side > 0.3 && c[0] > wheels.rear.x - 0.2 && c[0] < 0.8 && c[1] < 0.7) return "sidepods";
  return "chassis";
}

// The body is often one connected shell running from the nose to the gearbox; cut it by region instead.
// low is the lowest corner of the triangle, so long thin floor triangles don't flicker between parts
const BODY_SPAN = 1.2;
function bodyRegion(c, n, low, wheels) {
  const side = Math.abs(c[2]);
  const { front, rear } = wheels;
  const underCar = c[0] > rear.x - 0.9 && c[0] < front.x + 0.3;
  if (c[0] > front.x + front.r * 0.75 && c[1] < 0.5) return "front-wing";
  // Front wishbones are sometimes welded to the nose; past the nose's width they are arms
  if (Math.abs(c[0] - front.x) < 0.6 && side > 0.3 && side < front.inner && c[1] > 0.15 && c[1] < front.y + front.r) return "suspension";
  if (underCar && low < 0.2 && c[1] < 0.25 && (Math.abs(n[1]) > 0.5 || side > 0.45)) return "floor";
  if (c[0] < rear.x + 0.2 && c[0] > rear.x - 1.2 && c[1] < 0.45 && side < 0.7 && n[1] < -0.3) return "floor";
  if (c[0] < -0.7 && c[0] > rear.x - 0.9) return "sidepods";
  if (c[0] < -0.1 && c[1] > 0.85 && side < 0.2) return "sidepods";
  if (side > 0.32 && c[0] > rear.x - 0.2 && c[0] < 0.8 && c[1] < 0.72) return "sidepods";
  return "chassis";
}

function override(part, material, c, overrides) {
  for (const o of overrides) {
    if (o.material && !new RegExp(o.material, "i").test(material)) continue;
    if (o.box && !c.every((v, k) => v >= o.box[0][k] && v <= o.box[1][k])) continue;
    part = o.part;
  }
  return part;
}

const hintOf = (material) => MATERIAL_HINTS.find(([re]) => re.test(material))?.[1];

// A part for the whole piece, or "body" when it is a large shell to cut triangle by triangle
function classify(material, b, wheels) {
  const c = b.min.map((v, k) => (v + b.max[k]) / 2);
  const size = b.max.map((v, k) => v - b.min[k]);
  // Tyres and rims are round from the side; brake ducts and fins near the wheel are not and must not spin with it
  const round = Math.abs(size[0] - size[1]) < size[1] * 0.12;
  const hint = hintOf(material);
  if (hint === "rim") return byShape(b, round, wheels) === "tyres" ? "tyres" : byShape(b, false, wheels);
  if (hint) return hint;
  const part = byShape(b, round, wheels);
  if (part !== "chassis") return part;
  // Small trim on the body (decals, inlets, cameras) goes with whatever the body is cut into around it
  return size[0] > BODY_SPAN ? "body" : bodyRegion(c, [0, 1, 0], b.min[1], wheels);
}

/* ==================== Car Space ==================== */
// Rotation about y, uniform scale and offset that put the model in the garage's car space
function carSpace(world, carLength, car) {
  const box = boxOf(world);
  const size = box.max.map((v, k) => v - box.min[k]);
  let yaw = size[2] > size[0] ? Math.PI / 2 : 0;
  if (car.flip) yaw += Math.PI;
  yaw += ((car.yawDeg ?? 0) * Math.PI) / 180;
  const map = (yaw, k, t) => (p, out, o) => {
    const x = Math.cos(yaw) * p[o] + Math.sin(yaw) * p[o + 2];
    const z = -Math.sin(yaw) * p[o] + Math.cos(yaw) * p[o + 2];
    out[o] = x * k + t[0];
    out[o + 1] = p[o + 1] * k + t[1];
    out[o + 2] = z * k + t[2];
  };
  const fit = (yaw) => {
    const turned = world.map((p) => transformAll(p, map(yaw, 1, [0, 0, 0])));
    const b = boxOf(turned);
    const k = carLength / Math.max(b.max[0] - b.min[0], 1e-6);
    const t = [(-(b.min[0] + b.max[0]) / 2) * k, -b.min[1] * k, (-(b.min[2] + b.max[2]) / 2) * k];
    return { yaw, k, t };
  };
  let space = fit(yaw);
  // The rear wing is the tallest thing at either end, so the higher end is the back
  if (car.flip === undefined) {
    const end = { front: 0, rear: 0 };
    for (const p of world) {
      const q = transformAll(p, map(space.yaw, space.k, space.t));
      for (let i = 0; i < q.length; i += 21) {
        if (q[i] > carLength * 0.33) end.front = Math.max(end.front, q[i + 1]);
        if (q[i] < -carLength * 0.33) end.rear = Math.max(end.rear, q[i + 1]);
      }
    }
    if (end.front > end.rear) space = fit(yaw + Math.PI);
  }
  return {
    point: map(space.yaw, space.k, space.t),
    normal: map(space.yaw, 1, [0, 0, 0]),
  };
}

function transformAll(p, f) {
  const out = new Float32Array(p.length);
  for (let o = 0; o < p.length; o += 3) f(p, out, o);
  return out;
}

function boxOf(arrays) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const p of arrays)
    for (let i = 0; i < p.length; i += 3)
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], p[i + k]);
        max[k] = Math.max(max[k], p[i + k]);
      }
  return { min, max };
}

/* ==================== Source ==================== */
// Every primitive with its positions and normals in world space and a plain triangle list
function readPrimitives(doc) {
  const out = [];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const m = node.getWorldMatrix();
    const apply = (v, w) => [
      m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12] * w,
      m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13] * w,
      m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14] * w,
    ];
    for (const prim of mesh.listPrimitives()) {
      if (prim.getMode() !== 4) continue;
      const pos = prim.getAttribute("POSITION");
      const nor = prim.getAttribute("NORMAL");
      const n = pos.getCount();
      const world = new Float32Array(n * 3);
      const normals = nor ? new Float32Array(n * 3) : null;
      const v = [0, 0, 0];
      for (let i = 0; i < n; i++) {
        world.set(apply(pos.getElement(i, v), 1), i * 3);
        if (!normals) continue;
        const d = apply(nor.getElement(i, v), 0);
        const len = Math.hypot(...d) || 1;
        normals.set([d[0] / len, d[1] / len, d[2] / len], i * 3);
      }
      const idx = prim.getIndices();
      const tris = idx ? Uint32Array.from(idx.getArray()) : Uint32Array.from({ length: n }, (_, i) => i);
      out.push({ prim, world, normals, tris, material: prim.getMaterial()?.getName().replace(/\.\d+$/, "") ?? "" });
    }
  }
  return out;
}

/* ==================== Islands ==================== */
// Splits a primitive into connected pieces (welding vertices 2 mm apart) and returns each triangle's piece
function islands(p, tris) {
  const n = p.length / 3;
  const keyOf = new Map();
  const weld = new Int32Array(n);
  const q = (x) => Math.round(x * 500) + 8192;
  for (let i = 0; i < n; i++) {
    const k = (q(p[i * 3]) * 16384 + q(p[i * 3 + 1])) * 16384 + q(p[i * 3 + 2]);
    let id = keyOf.get(k);
    if (id === undefined) keyOf.set(k, (id = keyOf.size));
    weld[i] = id;
  }
  const parent = Int32Array.from({ length: keyOf.size }, (_, i) => i);
  const find = (x) => {
    while (parent[x] !== x) x = parent[x] = parent[parent[x]];
    return x;
  };
  for (let t = 0; t < tris.length; t += 3) {
    const a = find(weld[tris[t]]);
    parent[find(weld[tris[t + 1]])] = a;
    parent[find(weld[tris[t + 2]])] = a;
  }
  const id = new Map();
  const triIsland = new Int32Array(tris.length / 3);
  const boxes = [];
  for (let t = 0; t < tris.length; t += 3) {
    const r = find(weld[tris[t]]);
    if (!id.has(r)) {
      id.set(r, boxes.length);
      boxes.push({ min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
    }
    const b = boxes[(triIsland[t / 3] = id.get(r))];
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 3; k++) {
        const v = p[tris[t + j] * 3 + k];
        b.min[k] = Math.min(b.min[k], v);
        b.max[k] = Math.max(b.max[k], v);
      }
  }
  return { triIsland, boxes };
}

/* ==================== Build ==================== */
const cornerOf = (c) => (c[0] > 0 ? "f" : "r") + (c[2] > 0 ? "r" : "l");

// New primitive holding only the given triangles, with positions and normals already in car space
function cutPrimitive(doc, src, tris, offset) {
  const used = new Map();
  const order = [];
  const index = new Uint32Array(tris.length);
  tris.forEach((v, i) => {
    if (!used.has(v)) {
      used.set(v, order.length);
      order.push(v);
    }
    index[i] = used.get(v);
  });
  const prim = doc.createPrimitive().setMaterial(src.prim.getMaterial());
  const position = new Float32Array(order.length * 3);
  order.forEach((v, i) => {
    for (let k = 0; k < 3; k++) position[i * 3 + k] = src.car[v * 3 + k] - offset[k];
  });
  prim.setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(position));
  if (src.carNormals) {
    const normal = new Float32Array(order.length * 3);
    order.forEach((v, i) => normal.set(src.carNormals.subarray(v * 3, v * 3 + 3), i * 3));
    prim.setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(normal));
  }
  for (const semantic of src.prim.listSemantics()) {
    if (["POSITION", "NORMAL", "TANGENT"].includes(semantic) || semantic.startsWith("JOINTS")) continue;
    const acc = src.prim.getAttribute(semantic);
    const size = acc.getElementSize();
    const from = acc.getArray();
    const to = new from.constructor(order.length * size);
    order.forEach((v, i) => to.set(from.subarray(v * size, v * size + size), i * size));
    prim.setAttribute(
      semantic,
      doc.createAccessor().setType(acc.getType()).setArray(to).setNormalized(acc.getNormalized()),
    );
  }
  const big = order.length > 65535;
  prim.setIndices(doc.createAccessor().setType("SCALAR").setArray(big ? index : Uint16Array.from(index)));
  return prim;
}

const round3 = (a) => a.map((v) => Math.round(v * 1000) / 1000);

async function prepareCar(io, name, car, config, preview) {
  const doc = await io.read(path.join(DATA, car.source));
  const root = doc.getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0];
  const sources = readPrimitives(doc);
  const space = carSpace(
    sources.map((s) => s.world),
    config.carLength,
    car,
  );

  // Sort every piece of every primitive into a part, and tyres into a corner
  const buckets = new Map();
  const overrides = car.overrides ?? [];
  for (const src of sources) {
    src.car = transformAll(src.world, space.point);
    src.carNormals = src.normals && transformAll(src.normals, space.normal);
    Object.assign(src, islands(src.car, src.tris));
  }
  const wheels = measureWheels(sources.flatMap((src) => (hintOf(src.material) === "tyres" ? src.boxes : [])));
  for (const src of sources) {
    const { car: p, tris, material, triIsland, boxes } = src;
    const label = boxes.map((b) => {
      const part = classify(material, b, wheels);
      return part === "body" ? null : override(part, material, b.min.map((v, k) => (v + b.max[k]) / 2), overrides);
    });
    const c = [0, 0, 0];
    const n = [0, 0, 0];
    for (let t = 0; t < triIsland.length; t++) {
      const [a, b, d] = [tris[t * 3], tris[t * 3 + 1], tris[t * 3 + 2]];
      let part = label[triIsland[t]];
      if (!part) {
        for (let k = 0; k < 3; k++) c[k] = (p[a * 3 + k] + p[b * 3 + k] + p[d * 3 + k]) / 3;
        const u = [0, 1, 2].map((k) => p[b * 3 + k] - p[a * 3 + k]);
        const v = [0, 1, 2].map((k) => p[d * 3 + k] - p[a * 3 + k]);
        n[0] = u[1] * v[2] - u[2] * v[1];
        n[1] = u[2] * v[0] - u[0] * v[2];
        n[2] = u[0] * v[1] - u[1] * v[0];
        const len = Math.hypot(...n) || 1;
        for (let k = 0; k < 3; k++) n[k] /= len;
        const low = Math.min(p[a * 3 + 1], p[b * 3 + 1], p[d * 3 + 1]);
        part = override(bodyRegion(c, n, low, wheels), material, c, overrides);
      }
      const box = boxes[triIsland[t]];
      const corner = part === "tyres" ? cornerOf(box.min.map((v, k) => (v + box.max[k]) / 2)) : "";
      const key = `${part}|${corner}`;
      if (!buckets.has(key)) buckets.set(key, { part, corner, pieces: new Map() });
      const pieces = buckets.get(key).pieces;
      if (!pieces.has(src)) pieces.set(src, []);
      pieces.get(src).push(a, b, d);
    }
  }

  // One node per part; each tyre corner is a child node sitting on its axle so the app can spin it
  const partNodes = {};
  const report = { parts: {}, wheels: {} };
  for (const { part, corner, pieces } of [...buckets.values()].sort((a, b) => (a.part + a.corner).localeCompare(b.part + b.corner))) {
    const parent = (partNodes[part] ??= doc.createNode(part).setExtras({ part }));
    const b = boxOf([...pieces].map(([src, tris]) => Float32Array.from(tris.flatMap((v) => [...src.car.subarray(v * 3, v * 3 + 3)]))));
    let offset = [0, 0, 0];
    if (corner) {
      offset = b.min.map((v, k) => (v + b.max[k]) / 2);
      report.wheels[corner] = { centre: round3(offset), radius: Math.round(((b.max[1] - b.min[1]) / 2) * 1000) / 1000 };
    }
    const mesh = doc.createMesh(corner ? `${part}-${corner}` : part);
    let tris = 0;
    for (const [src, list] of pieces) {
      mesh.addPrimitive(cutPrimitive(doc, src, list, offset));
      tris += list.length / 3;
    }
    const holder = corner ? doc.createNode(`${part}-${corner}`).setTranslation(offset).setExtras({ part, corner }) : parent;
    if (corner) parent.addChild(holder);
    holder.setMesh(mesh);
    const had = report.parts[part];
    report.parts[part] = {
      triangles: (had?.triangles ?? 0) + tris,
      box: {
        min: round3(b.min.map((v, k) => Math.min(v, had?.box.min[k] ?? v))),
        max: round3(b.max.map((v, k) => Math.max(v, had?.box.max[k] ?? v))),
      },
    };
  }

  // Drop the original hierarchy and keep only the part nodes
  for (const child of scene.listChildren()) scene.removeChild(child);
  for (const part of PARTS) if (partNodes[part]) scene.addChild(partNodes[part]);
  for (const node of root.listNodes()) if (!Object.values(partNodes).includes(node) && !node.getExtras().part) node.dispose();
  await doc.transform(prune(), dedup());

  report.wheelbase = Math.round((wheels.front.x - wheels.rear.x) * 1000) / 1000;

  if (preview) {
    const flat = {};
    for (const part of PARTS) flat[part] = doc.createMaterial(part).setBaseColorFactor([...PREVIEW_COLORS[part], 1]).setRoughnessFactor(0.7);
    for (const node of root.listNodes()) {
      const part = node.getExtras().part;
      node.getMesh()?.listPrimitives().forEach((p) => p.setMaterial(flat[part]));
    }
    await doc.transform(prune());
    await mkdir(path.join(DATA, "preview"), { recursive: true });
    await io.write(path.join(DATA, "preview", `${name}.glb`), doc);
    return report;
  }

  await doc.transform(
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [1024, 1024] }),
    draco({ method: "edgebreaker" }),
  );
  await io.write(path.join(OUT, `${name}.glb`), doc);
  return report;
}

/* ==================== Run ==================== */
const args = process.argv.slice(2);
const preview = args.includes("--preview");
const config = JSON.parse(await readFile(path.join(DATA, "cars.json"), "utf8"));
const only = args.filter((a) => !a.startsWith("--"));
const names = only.length ? only : Object.keys(config.cars);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "draco3d.decoder": await draco3d.createDecoderModule(),
  "draco3d.encoder": await draco3d.createEncoderModule(),
});

const manifestPath = path.join(DATA, "manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8").catch(() => "{}"));
for (const name of names) {
  const car = config.cars[name];
  if (!car) throw new Error(`${name} is not in cars.json`);
  const report = await prepareCar(io, name, car, config, preview);
  const sizes = Object.entries(report.parts).map(([p, r]) => `${p} ${r.triangles}`);
  console.log(`${name}: wheelbase ${report.wheelbase} m, ${Object.keys(report.wheels).length} wheels, ${sizes.join(", ")}`);
  if (!preview) manifest[name] = { url: `/models/${name}.glb`, source: car.source, ...report };
}
// Keep number lists on one line so the manifest reads as a table
const json = JSON.stringify(manifest, null, 2).replace(/\[\s+([-\d.,\s]+?)\s+\]/g, (_, list) => `[${list.split(/,\s*/).join(", ")}]`);
if (!preview) await writeFile(manifestPath, json + "\n");
