import * as THREE from "three";
import { battery, fuelCell, gearbox, internalMaterials, powerUnit } from "./internals";

export type PartId =
  | "front-wing"
  | "suspension"
  | "brakes"
  | "chassis"
  | "sidepods"
  | "fuel"
  | "battery"
  | "power-unit"
  | "floor"
  | "gearbox"
  | "tyres"
  | "rear-wing";

export type Piece = {
  group: THREE.Group;
  part: PartId;
  home: THREE.Vector3;
  apart: THREE.Vector3;
};

export const LIFT: Record<PartId, number> = {
  floor: 0,
  tyres: 0,
  "front-wing": 0.63,
  brakes: 1.05,
  chassis: 1.26,
  suspension: 1.89,
  gearbox: 1.89,
  battery: 2.45,
  "power-unit": 2.45,
  fuel: 3.01,
  "rear-wing": 3.08,
  sidepods: 3.64,
};

const COVER_LIFT = 4.2;

export type CarModel = {
  root: THREE.Group;
  pieces: Piece[];
  meshes: THREE.Mesh[];
  setLivery: (primary: string, accent: string) => void;
  setXray: (on: boolean) => void;
  setHighlight: (hover: PartId | null, selected: PartId | null) => void;
  setWingMode: (open: number) => void;
  setCompound: (color: string) => void;
  dispose: () => void;
};

/* ==================== Loft ==================== */
type Section = { x: number; w: number; yb: number; yt: number; z?: number; n?: number };

function loft(sections: Section[], segs = 32): THREE.BufferGeometry {
  const ring = (s: Section) => {
    const n = s.n ?? 2.8;
    const yc = (s.yb + s.yt) / 2;
    const h = s.yt - s.yb;
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k < segs; k++) {
      const a = (k / segs) * Math.PI * 2;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      pts.push(
        new THREE.Vector3(
          s.x,
          yc + (h / 2) * Math.sign(sn) * Math.abs(sn) ** (2 / n),
          (s.z ?? 0) + (s.w / 2) * Math.sign(c) * Math.abs(c) ** (2 / n),
        ),
      );
    }
    return pts;
  };
  const rings = sections.map(ring);
  const pos: number[] = [];
  const idx: number[] = [];
  rings.forEach((r) => r.forEach((p) => pos.push(p.x, p.y, p.z)));
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < segs; k++) {
      const a = i * segs + k;
      const b = i * segs + ((k + 1) % segs);
      const c = (i + 1) * segs + k;
      const d = (i + 1) * segs + ((k + 1) % segs);
      idx.push(a, b, c, b, d, c);
    }
  }
  for (const [ri, last] of [
    [0, false],
    [rings.length - 1, true],
  ] as const) {
    const r = rings[ri];
    const centre = pos.length / 3;
    pos.push(
      r.reduce((m, p) => m + p.x, 0) / segs,
      r.reduce((m, p) => m + p.y, 0) / segs,
      r.reduce((m, p) => m + p.z, 0) / segs,
    );
    for (let k = 0; k < segs; k++) {
      const a = ri * segs + k;
      const b = ri * segs + ((k + 1) % segs);
      if (last) idx.push(centre, b, a);
      else idx.push(centre, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function rod(a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 10), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}

function box(w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

function aerofoil(chord: number, thick: number, span: number, mat: THREE.Material, rise = 0) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-chord * 0.25, -thick * 1.4, -chord * 0.7, -thick, -chord, 0);
  s.bezierCurveTo(-chord * 0.7, thick * 0.25, -chord * 0.25, thick * 0.4, 0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: span, bevelEnabled: false, curveSegments: 14, steps: rise ? 16 : 1 });
  g.translate(0, 0, -span / 2);
  if (rise) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i) / (span / 2);
      p.setY(i, p.getY(i) + rise * z * z);
    }
    g.computeVertexNormals();
  }
  return new THREE.Mesh(g, mat);
}

function plate(points: [number, number][], thick: number, mat: THREE.Material) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
  g.translate(0, 0, -thick / 2);
  return new THREE.Mesh(g, mat);
}

/* ==================== Build Car ==================== */
export function buildCar(): CarModel {
  const root = new THREE.Group();
  const meshes: THREE.Mesh[] = [];
  const pieces: Piece[] = [];
  const disposables: { dispose: () => void }[] = [];

  const paint = { metalness: 0.15, roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 0.8 };
  const proto = {
    livery: new THREE.MeshPhysicalMaterial({ color: "#00d2be", ...paint }),
    accent: new THREE.MeshPhysicalMaterial({ color: "#f5f5f3", ...paint }),
    carbon: new THREE.MeshPhysicalMaterial({
      color: "#0b0b0e",
      metalness: 0.15,
      roughness: 0.5,
      clearcoat: 0.4,
      clearcoatRoughness: 0.35,
      envMapIntensity: 0.55,
    }),
    black: new THREE.MeshStandardMaterial({ color: "#050507", metalness: 0, roughness: 0.9 }),
    rubber: new THREE.MeshStandardMaterial({ color: "#141416", metalness: 0, roughness: 0.92 }),
    rim: new THREE.MeshStandardMaterial({ color: "#1d1e23", metalness: 0.85, roughness: 0.35 }),
    metal: new THREE.MeshStandardMaterial({ color: "#8a8c93", metalness: 0.95, roughness: 0.28 }),
    titanium: new THREE.MeshStandardMaterial({ color: "#34363d", metalness: 0.9, roughness: 0.3 }),
    disc: new THREE.MeshStandardMaterial({ color: "#2c2522", metalness: 0.3, roughness: 0.7 }),
    copper: new THREE.MeshStandardMaterial({ color: "#b8733c", metalness: 0.9, roughness: 0.35 }),
    fuel: new THREE.MeshStandardMaterial({ color: "#d9a13a", metalness: 0.2, roughness: 0.6 }),
    battery: new THREE.MeshStandardMaterial({ color: "#2f7cf6", metalness: 0.4, roughness: 0.45 }),
    radiator: new THREE.MeshStandardMaterial({ color: "#9aa3ad", metalness: 0.8, roughness: 0.4 }),
    plank: new THREE.MeshStandardMaterial({ color: "#7a5a37", metalness: 0, roughness: 0.85 }),
    band: new THREE.MeshStandardMaterial({ color: "#facc15", metalness: 0, roughness: 0.6 }),
    helmet: new THREE.MeshPhysicalMaterial({ color: "#f5f5f3", metalness: 0.3, roughness: 0.25, clearcoat: 1 }),
    light: new THREE.MeshStandardMaterial({ color: "#ff2a1a", emissive: "#ff2a1a", emissiveIntensity: 1.2 }),
    ...internalMaterials(),
  };
  type Key = keyof typeof proto;
  const liveryMats: THREE.MeshPhysicalMaterial[] = [];
  const accentMats: THREE.MeshPhysicalMaterial[] = [];
  const shellMats: THREE.Material[] = [];
  const bandMats: THREE.MeshStandardMaterial[] = [];

  const piece = (
    part: PartId,
    build: (mat: (k: Key, shell?: boolean) => THREE.Material) => THREE.Object3D[],
    lift = LIFT[part],
  ) => {
    const inner = new THREE.Group();
    const local: Partial<Record<Key, THREE.Material>> = {};
    const mat = (k: Key, shell = false) => {
      if (!local[k]) {
        const m = proto[k].clone();
        m.name = k;
        local[k] = m;
        disposables.push(m);
        if (k === "livery") liveryMats.push(m as THREE.MeshPhysicalMaterial);
        if (k === "accent") accentMats.push(m as THREE.MeshPhysicalMaterial);
        if (k === "band") bandMats.push(m as THREE.MeshStandardMaterial);
        if (shell) shellMats.push(m);
      }
      return local[k]!;
    };
    for (const o of build(mat)) inner.add(o);
    const centre = new THREE.Box3().setFromObject(inner).getCenter(new THREE.Vector3());
    inner.position.sub(centre);
    const group = new THREE.Group();
    group.add(inner);
    group.position.copy(centre);
    group.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.userData.partId = part;
        meshes.push(o);
        disposables.push(o.geometry);
      }
    });
    root.add(group);
    pieces.push({ group, part, home: centre.clone(), apart: centre.clone().setY(centre.y + lift) });
  };

  piece("chassis", (mat) => {
    const tub = new THREE.Mesh(
      loft([
        { x: 2.74, w: 0.1, yb: 0.2, yt: 0.27, n: 2.4 },
        { x: 2.45, w: 0.17, yb: 0.18, yt: 0.33 },
        { x: 2.0, w: 0.27, yb: 0.16, yt: 0.42 },
        { x: 1.55, w: 0.4, yb: 0.14, yt: 0.52, n: 3.2 },
        { x: 1.05, w: 0.56, yb: 0.12, yt: 0.61, n: 3.4 },
        { x: 0.55, w: 0.72, yb: 0.12, yt: 0.66, n: 3.6 },
        { x: 0.05, w: 0.8, yb: 0.12, yt: 0.68, n: 3.6 },
        { x: -0.45, w: 0.8, yb: 0.12, yt: 0.7, n: 3.6 },
        { x: -0.78, w: 0.68, yb: 0.12, yt: 0.7, n: 3.4 },
      ]),
      mat("livery", true),
    );
    const noseTip = new THREE.Mesh(
      loft([
        { x: 2.76, w: 0.08, yb: 0.21, yt: 0.26, n: 2.2 },
        { x: 2.55, w: 0.15, yb: 0.19, yt: 0.31 },
        { x: 2.3, w: 0.2, yb: 0.18, yt: 0.36 },
      ]),
      mat("accent", true),
    );
    const cockpit = new THREE.Mesh(new THREE.CircleGeometry(1, 48), mat("black"));
    cockpit.rotation.x = -Math.PI / 2;
    cockpit.scale.set(0.44, 0.25, 1);
    cockpit.position.set(0.3, 0.683, 0);
    const headrest = (side: number) => box(0.32, 0.07, 0.09, mat("carbon"), -0.05, 0.71, side * 0.22);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.125, 28, 18), mat("helmet"));
    helmet.position.set(0.04, 0.77, 0);
    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.127, 28, 10, -0.75, 1.5, 1.15, 0.5), mat("black"));
    visor.position.copy(helmet.position);
    visor.rotation.y = Math.PI / 2;
    const wheel = box(0.04, 0.12, 0.27, mat("carbon"), 0.48, 0.74, 0);
    const ti = mat("titanium");
    const pillar = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.8, 0.66, 0),
          new THREE.Vector3(0.72, 0.84, 0),
          new THREE.Vector3(0.6, 0.93, 0),
        ]),
        16,
        0.026,
        10,
      ),
      ti,
    );
    const fairing = new THREE.Mesh(
      loft([
        { x: 0.82, w: 0.02, yb: 0.66, yt: 0.7 },
        { x: 0.74, w: 0.07, yb: 0.7, yt: 0.86 },
        { x: 0.64, w: 0.06, yb: 0.84, yt: 0.93 },
      ]),
      mat("livery", true),
    );
    const hoop = (side: number) =>
      new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.6, 0.93, 0),
            new THREE.Vector3(0.45, 0.945, side * 0.2),
            new THREE.Vector3(0.15, 0.9, side * 0.3),
            new THREE.Vector3(-0.12, 0.72, side * 0.33),
          ]),
          28,
          0.03,
          10,
        ),
        ti,
      );
    const mirror = (side: number) => [
      box(0.07, 0.05, 0.15, mat("livery", true), 0.62, 0.78, side * 0.52),
      rod(new THREE.Vector3(0.66, 0.6, side * 0.38), new THREE.Vector3(0.62, 0.76, side * 0.5), 0.009, mat("carbon")),
    ];
    return [
      tub,
      noseTip,
      cockpit,
      headrest(1),
      headrest(-1),
      helmet,
      visor,
      wheel,
      pillar,
      fairing,
      hoop(1),
      hoop(-1),
      ...mirror(1),
      ...mirror(-1),
    ];
  });

  piece(
    "sidepods",
    (mat) => {
      const cover = new THREE.Mesh(
        loft([
          { x: -0.75, w: 0.68, yb: 0.12, yt: 0.7, n: 3.4 },
          { x: -1.25, w: 0.52, yb: 0.12, yt: 0.63, n: 3.2 },
          { x: -1.75, w: 0.36, yb: 0.13, yt: 0.52 },
          { x: -2.2, w: 0.22, yb: 0.15, yt: 0.41 },
          { x: -2.5, w: 0.14, yb: 0.2, yt: 0.33 },
        ]),
        mat("livery", true),
      );
      const airbox = new THREE.Mesh(
        loft([
          { x: -0.12, w: 0.17, yb: 0.72, yt: 0.96, n: 2.3 },
          { x: -0.35, w: 0.26, yb: 0.66, yt: 1.0, n: 2.6 },
          { x: -0.8, w: 0.27, yb: 0.62, yt: 0.95 },
          { x: -1.4, w: 0.14, yb: 0.55, yt: 0.78 },
          { x: -2.05, w: 0.05, yb: 0.46, yt: 0.6 },
        ]),
        mat("livery", true),
      );
      const intake = new THREE.Mesh(new THREE.CircleGeometry(1, 28), mat("black"));
      intake.rotation.y = Math.PI / 2;
      intake.scale.set(0.07, 0.09, 1);
      intake.position.set(-0.115, 0.85, 0);
      const tcam = box(0.16, 0.05, 0.08, mat("accent", true), -0.38, 1.025, 0);
      const fin = plate(
        [
          [-0.9, 0.95],
          [-2.3, 0.6],
          [-2.3, 0.5],
          [-0.9, 0.82],
        ],
        0.012,
        mat("accent", true),
      );
      return [cover, airbox, intake, tcam, fin];
    },
    COVER_LIFT,
  );

  for (const side of [1, -1]) {
    piece("sidepods", (mat) => {
      const pod = new THREE.Mesh(
        loft([
          { x: 0.58, w: 0.3, yb: 0.31, yt: 0.52, z: side * 0.52, n: 3.6 },
          { x: 0.3, w: 0.38, yb: 0.2, yt: 0.56, z: side * 0.56, n: 3.4 },
          { x: -0.3, w: 0.37, yb: 0.15, yt: 0.5, z: side * 0.55, n: 3.2 },
          { x: -0.9, w: 0.3, yb: 0.15, yt: 0.39, z: side * 0.49 },
          { x: -1.45, w: 0.2, yb: 0.15, yt: 0.28, z: side * 0.39 },
          { x: -1.9, w: 0.08, yb: 0.16, yt: 0.21, z: side * 0.27 },
        ]),
        mat("livery", true),
      );
      const inlet = new THREE.Mesh(new THREE.CircleGeometry(1, 28), mat("black"));
      inlet.rotation.y = Math.PI / 2;
      inlet.scale.set(0.13, 0.075, 1);
      inlet.position.set(0.585, 0.43, side * 0.52);
      const radiator = box(0.04, 0.2, 0.18, mat("radiator"), -0.1, 0.34, side * 0.54);
      radiator.rotation.z = 0.4;
      return [pod, inlet, radiator];
    });
  }

  piece("power-unit", powerUnit);
  piece("gearbox", gearbox);
  piece("battery", battery);
  piece("fuel", fuelCell);

  piece("floor", (mat) => {
    const outline = new THREE.Shape();
    outline.moveTo(1.2, 0.22);
    outline.quadraticCurveTo(0.95, 0.75, 0.6, 0.8);
    outline.lineTo(-1.5, 0.8);
    outline.lineTo(-1.95, 0.56);
    outline.lineTo(-1.95, -0.56);
    outline.lineTo(-1.5, -0.8);
    outline.lineTo(0.6, -0.8);
    outline.quadraticCurveTo(0.95, -0.75, 1.2, -0.22);
    outline.closePath();
    const g = new THREE.ExtrudeGeometry(outline, { depth: 0.022, bevelEnabled: false });
    g.rotateX(Math.PI / 2);
    const floor = new THREE.Mesh(g, mat("carbon"));
    floor.position.y = 0.075;
    const plank = box(2.8, 0.012, 0.3, mat("plank"), -0.4, 0.045, 0);
    const diffuser = box(0.62, 0.012, 1.0, mat("carbon"), -2.22, 0.15, 0);
    diffuser.rotation.z = 0.32;
    const fences = [-0.36, -0.12, 0.12, 0.36].map((z) => {
      const f = box(0.56, 0.12, 0.01, mat("carbon"), -2.22, 0.16, z);
      f.rotation.z = 0.32;
      return f;
    });
    const nose = [-0.42, -0.3, 0.3, 0.42].map((z) => box(0.5, 0.1, 0.01, mat("carbon"), 0.9, 0.1, z));
    const edge = (side: number) => box(2.0, 0.05, 0.012, mat("carbon"), -0.45, 0.1, side * 0.8);
    return [floor, plank, diffuser, ...fences, ...nose, edge(1), edge(-1)];
  });

  const flaps: { mesh: THREE.Mesh; corner: number; straight: number }[] = [];
  piece("front-wing", (mat) => {
    const main = aerofoil(0.34, 0.03, 1.74, mat("carbon"), 0.05);
    main.position.set(3.02, 0.08, 0);
    const f1 = aerofoil(0.2, 0.022, 1.62, mat("accent", true), 0.07);
    f1.position.set(2.82, 0.14, 0);
    const f2 = aerofoil(0.17, 0.02, 1.5, mat("carbon"), 0.09);
    f2.position.set(2.7, 0.2, 0);
    const f3 = aerofoil(0.13, 0.018, 1.36, mat("livery", true), 0.1);
    f3.position.set(2.6, 0.26, 0);
    flaps.push(
      { mesh: f1, corner: 0.26, straight: 0.05 },
      { mesh: f2, corner: 0.42, straight: 0.08 },
      { mesh: f3, corner: 0.58, straight: 0.1 },
    );
    const endplate = (side: number) => {
      const p = plate(
        [
          [3.08, 0.05],
          [2.55, 0.05],
          [2.5, 0.3],
          [2.72, 0.36],
          [3.05, 0.16],
        ],
        0.014,
        mat("livery", true),
      );
      p.position.z = side * 0.88;
      return p;
    };
    const pylon = (side: number) =>
      rod(new THREE.Vector3(2.6, 0.24, side * 0.05), new THREE.Vector3(2.78, 0.12, side * 0.12), 0.012, mat("carbon"));
    return [main, f1, f2, f3, endplate(1), endplate(-1), pylon(1), pylon(-1)];
  });
  piece("rear-wing", (mat) => {
    const main = aerofoil(0.3, 0.035, 0.96, mat("carbon"));
    main.position.set(-2.44, 0.8, 0);
    const flap = aerofoil(0.2, 0.025, 0.96, mat("accent", true));
    flap.position.set(-2.68, 0.92, 0);
    flaps.push({ mesh: flap, corner: 0.45, straight: 0.03 });
    const beam = aerofoil(0.16, 0.02, 0.88, mat("carbon"));
    beam.position.set(-2.5, 0.42, 0);
    const endplate = (side: number) => {
      const p = plate(
        [
          [-2.4, 0.38],
          [-2.95, 0.4],
          [-2.98, 1.0],
          [-2.62, 1.02],
          [-2.4, 0.86],
        ],
        0.014,
        mat("livery", true),
      );
      p.position.z = side * 0.49;
      return p;
    };
    const neck = rod(new THREE.Vector3(-2.42, 0.38, 0), new THREE.Vector3(-2.62, 0.82, 0), 0.022, mat("carbon"));
    return [main, flap, beam, endplate(1), endplate(-1), neck];
  });

  const corners = [
    { x: 1.7, side: 1, front: true },
    { x: 1.7, side: -1, front: true },
    { x: -1.7, side: 1, front: false },
    { x: -1.7, side: -1, front: false },
  ];
  corners.forEach((c) => {
    const width = c.front ? 0.28 : 0.375;
    const zc = c.side * (0.95 - width / 2);
    piece("tyres", (mat) => {
      const half = width / 2;
      const prof = [
        new THREE.Vector2(0.232, -half),
        new THREE.Vector2(0.322, -half),
        new THREE.Vector2(0.352, -half * 0.78),
        new THREE.Vector2(0.36, -half * 0.3),
        new THREE.Vector2(0.36, half * 0.3),
        new THREE.Vector2(0.352, half * 0.78),
        new THREE.Vector2(0.322, half),
        new THREE.Vector2(0.232, half),
      ];
      const tyre = new THREE.Mesh(new THREE.LatheGeometry(prof, 56), mat("rubber"));
      tyre.rotation.x = Math.PI / 2;
      tyre.position.set(c.x, 0.36, zc);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.232, width * 0.96, 44), mat("rim"));
      rim.rotation.x = Math.PI / 2;
      rim.position.set(c.x, 0.36, zc);
      const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.01, 44), mat("carbon"));
      cover.rotation.x = Math.PI / 2;
      cover.position.set(c.x, 0.36, zc + c.side * (width / 2 + 0.002));
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.007, 6, 64), mat("band"));
      band.position.set(c.x, 0.36, zc + c.side * (width / 2 + 0.003));
      return [tyre, rim, cover, band];
    });
    piece("brakes", (mat) => {
      const r = c.front ? 0.17 : 0.14;
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.032, 36), mat("disc"));
      disc.rotation.x = Math.PI / 2;
      disc.position.set(c.x, 0.36, zc - c.side * (width / 2 - 0.05));
      const caliper = box(
        0.12,
        0.08,
        0.06,
        mat("copper"),
        c.x + (c.front ? -0.08 : 0.08),
        0.48,
        zc - c.side * (width / 2 - 0.05),
      );
      return [disc, caliper];
    });
    piece("suspension", (mat) => {
      const inner = c.front ? 0.2 : 0.18;
      const outer = zc - c.side * (width / 2 + 0.04);
      const fx = c.x + 0.17;
      const bx = c.x - 0.17;
      const m = mat("carbon");
      return [
        box(0.08, 0.3, 0.05, mat("titanium"), c.x, 0.37, outer),
        rod(new THREE.Vector3(fx, 0.55, c.side * inner), new THREE.Vector3(c.x, 0.5, outer), 0.013, m),
        rod(new THREE.Vector3(bx, 0.55, c.side * inner), new THREE.Vector3(c.x, 0.5, outer), 0.013, m),
        rod(new THREE.Vector3(fx, 0.24, c.side * inner), new THREE.Vector3(c.x, 0.23, outer), 0.013, m),
        rod(new THREE.Vector3(bx, 0.24, c.side * inner), new THREE.Vector3(c.x, 0.23, outer), 0.013, m),
        rod(
          new THREE.Vector3(c.x + 0.02, 0.25, outer - c.side * 0.04),
          new THREE.Vector3(c.x - 0.1, 0.62, c.side * 0.16),
          0.011,
          m,
        ),
        rod(new THREE.Vector3(c.x, 0.37, outer), new THREE.Vector3(c.x - 0.3, 0.37, c.side * 0.22), 0.009, m),
      ];
    });
  });

  return {
    root,
    pieces,
    meshes,
    setLivery: (primary, accent) => {
      liveryMats.forEach((m) => m.color.set(primary));
      accentMats.forEach((m) => m.color.set(accent));
    },
    setCompound: (color) => bandMats.forEach((m) => m.color.set(color)),
    setXray: (on) => {
      for (const m of shellMats) {
        m.transparent = on;
        m.opacity = on ? 0.16 : 1;
        m.depthWrite = !on;
        m.needsUpdate = true;
      }
    },
    setHighlight: (hover, selected) => {
      for (const mesh of meshes) {
        const part = mesh.userData.partId as PartId;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (!("emissive" in mat) || mat.name === "light") continue;
        const on = part === hover && part !== selected ? 0.22 : 0;
        mat.emissive.set(on ? "#D82B0D" : "#000000");
        mat.emissiveIntensity = on;
      }
    },
    setWingMode: (open) => {
      for (const f of flaps) f.mesh.rotation.z = -(f.corner + (f.straight - f.corner) * open);
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
