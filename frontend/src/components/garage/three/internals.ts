import * as THREE from "three";
import { projectUV, surfaceTextures } from "./textures";

/* ==================== Internals ==================== */
export function internalMaterials() {
  const t = surfaceTextures();
  const std = (color: string, metalness: number, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness });
  return {
    weave: new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      map: t.weave,
      bumpMap: t.weaveBump,
      bumpScale: 0.35,
      metalness: 0.1,
      roughness: 0.4,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    }),
    brushed: new THREE.MeshPhysicalMaterial({
      color: "#9fa3ab",
      metalness: 0.85,
      roughness: 1,
      roughnessMap: t.brushed,
      bumpMap: t.brushed,
      bumpScale: 0.12,
    }),
    cast: std("#6f7279", 0.6, 0.58),
    ti: new THREE.MeshPhysicalMaterial({ color: "#6d6964", metalness: 0.85, roughness: 1, roughnessMap: t.brushed }),
    foil: new THREE.MeshStandardMaterial({
      color: "#e2b862",
      map: t.foil,
      bumpMap: t.foil,
      bumpScale: 1.2,
      metalness: 0.9,
      roughness: 0.3,
    }),
    braid: new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map: t.braid,
      bumpMap: t.braid,
      bumpScale: 1.5,
      metalness: 0.75,
      roughness: 0.42,
    }),
    anoBlue: std("#1f4fd6", 0.7, 0.3),
    anoRed: std("#c81e24", 0.7, 0.3),
    anoBlack: std("#18191d", 0.55, 0.4),
    cell: std("#222a3b", 0.25, 0.5),
    label: std("#e9e9e6", 0, 0.7),
    hv: std("#ff6a13", 0, 0.48),
    kevlar: new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      map: t.kevlar,
      bumpMap: t.weaveBump,
      bumpScale: 1,
      metalness: 0.05,
      roughness: 0.55,
      sheen: 0.4,
    }),
    webbing: std("#121316", 0, 0.85),
    busbar: std("#c8783e", 0.95, 0.3),
  };
}

export type InternalMat = keyof ReturnType<typeof internalMaterials> | "light";
type Mat = (k: InternalMat) => THREE.Material;
type V3 = [number, number, number];

const UP = new THREE.Vector3(0, 1, 0);

/* ==================== Shapes ==================== */
function orient(m: THREE.Object3D, axis: "x" | "y" | "z") {
  if (axis === "x") m.rotation.z = -Math.PI / 2;
  if (axis === "z") m.rotation.x = Math.PI / 2;
  return m;
}

function cyl(r: number, len: number, axis: "x" | "y" | "z", mat: THREE.Material, at: V3, rTop = r, segs = 28) {
  const m = orient(new THREE.Mesh(new THREE.CylinderGeometry(rTop, r, len, segs), mat), axis);
  m.position.set(...at);
  return m;
}

function lathe(profile: [number, number][], axis: "x" | "y" | "z", mat: THREE.Material, at: V3, segs = 40) {
  const g = new THREE.LatheGeometry(
    profile.map(([r, h]) => new THREE.Vector2(r, h)),
    segs,
  );
  const m = orient(new THREE.Mesh(g, mat), axis);
  m.position.set(...at);
  return m;
}

function block(w: number, h: number, d: number, mat: THREE.Material, at: V3) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(...at);
  return m;
}

function rounded(w: number, h: number, d: number, r: number, mat: THREE.Material, at: V3) {
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
  const s = new THREE.Shape();
  const x = -w / 2 + r;
  const y = -h / 2 + r;
  const iw = w - 2 * r;
  const ih = h - 2 * r;
  s.moveTo(x, y - r);
  s.lineTo(x + iw, y - r);
  s.quadraticCurveTo(x + iw + r, y - r, x + iw + r, y);
  s.lineTo(x + iw + r, y + ih);
  s.quadraticCurveTo(x + iw + r, y + ih + r, x + iw, y + ih + r);
  s.lineTo(x, y + ih + r);
  s.quadraticCurveTo(x - r, y + ih + r, x - r, y + ih);
  s.lineTo(x - r, y);
  s.quadraticCurveTo(x - r, y - r, x, y - r);
  const bevel = Math.min(r, d / 2) * 0.8;
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(d - 2 * bevel, 1e-4),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.6,
    bevelSegments: 4,
    curveSegments: 8,
  });
  g.translate(0, 0, -Math.max(d - 2 * bevel, 1e-4) / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.set(...at);
  return m;
}

function extrudeX(points: [number, number][], len: number, mat: THREE.Material, x: number, bevel = 0.01) {
  const s = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, {
    depth: len - 2 * bevel,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
  });
  g.translate(0, 0, -(len - 2 * bevel) / 2);
  g.rotateY(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.x = x;
  return m;
}

function extrudeZ(points: [number, number][], width: number, mat: THREE.Material, bevel = 0.02) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, {
    depth: width - 2 * bevel,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 16,
  });
  g.translate(0, 0, -(width - 2 * bevel) / 2);
  return new THREE.Mesh(g, mat);
}

function pipe(points: V3[], r: number, mat: THREE.Material, segs = 40) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, segs, r, 14, false);
  const uv = g.getAttribute("uv");
  const len = curve.getLength();
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len * 30, uv.getY(i) * 2);
  const m = new THREE.Mesh(g, mat);
  m.userData.keepUV = true;
  return { mesh: m, curve };
}

function hose(points: V3[], r: number, mat: Mat, ends: [InternalMat, InternalMat] = ["anoBlue", "anoRed"]) {
  const { mesh, curve } = pipe(points, r, mat("braid"));
  const out: THREE.Object3D[] = [mesh];
  ([0, 1] as const).forEach((t, i) => {
    const fit = new THREE.Group();
    fit.add(cyl(r * 1.9, r * 2.2, "y", mat(ends[i]), [0, 0, 0], r * 1.9, 6));
    fit.add(cyl(r * 1.5, r * 2, "y", mat(ends[i]), [0, (t ? -1 : 1) * r * 2, 0], r * 1.5, 20));
    fit.position.copy(curve.getPoint(t));
    fit.quaternion.setFromUnitVectors(UP, curve.getTangent(t));
    out.push(fit);
  });
  return out;
}

function boltRing(n: number, ring: number, axis: "x" | "y" | "z", mat: THREE.Material, at: V3, head = 0.006) {
  const out: THREE.Object3D[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const [c, s] = [Math.cos(a) * ring, Math.sin(a) * ring];
    const p: V3 =
      axis === "x"
        ? [at[0], at[1] + s, at[2] + c]
        : axis === "y"
          ? [at[0] + c, at[1], at[2] + s]
          : [at[0] + c, at[1] + s, at[2]];
    out.push(cyl(head, head * 1.4, axis, mat, p, head, 6));
  }
  return out;
}

function volute(r: number, mat: THREE.Material, hub: THREE.Material, at: V3, facing: 1 | -1) {
  const g = new THREE.Group();
  g.add(cyl(r * 0.82, r * 0.9, "x", mat, [0, 0, 0]));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.8, r * 0.34, 16, 40), mat);
  ring.rotation.y = Math.PI / 2;
  g.add(ring);
  // Outlet scroll tangent to the ring
  g.add(cyl(r * 0.3, r * 0.9, "y", mat, [0, r * 0.8, r * 0.45]));
  g.add(
    lathe(
      [
        [0.001, r * 0.95],
        [r * 0.3, r * 0.75],
        [r * 0.5, r * 0.45],
      ],
      "x",
      hub,
      [0, 0, 0],
    ),
  );
  g.children[g.children.length - 1].rotation.z = facing > 0 ? -Math.PI / 2 : Math.PI / 2;
  g.position.set(...at);
  return g;
}

function finish(out: THREE.Object3D[]) {
  for (const o of out) {
    o.traverse((m) => {
      if ((m as THREE.Mesh).isMesh && !m.userData.keepUV) projectUV((m as THREE.Mesh).geometry);
    });
  }
  return out;
}

/* ==================== Power Unit ==================== */
export function powerUnit(mat: Mat): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  const cx = -1.15;
  const len = 0.56;
  const front = cx + len / 2;
  const rear = cx - len / 2;

  const vee: [number, number][] = [
    [-0.13, 0.13],
    [0.13, 0.13],
    [0.15, 0.3],
    [0.29, 0.44],
    [0.2, 0.53],
    [0.07, 0.4],
    [0, 0.38],
    [-0.07, 0.4],
    [-0.2, 0.53],
    [-0.29, 0.44],
    [-0.15, 0.3],
  ];
  const grow = (k: number) => vee.map(([z, y]) => [z * k, 0.33 + (y - 0.33) * k] as [number, number]);
  out.push(extrudeX(vee, len, mat("cast"), cx, 0.012));
  out.push(extrudeX(grow(1.06), 0.026, mat("brushed"), front + 0.012, 0.006));
  out.push(extrudeX(grow(1.06), 0.026, mat("cast"), rear - 0.012, 0.006));
  for (const [z, y] of grow(0.95)) {
    out.push(cyl(0.007, 0.012, "x", mat("ti"), [front + 0.027, y, z], 0.007, 6));
    out.push(cyl(0.007, 0.012, "x", mat("ti"), [rear - 0.027, y, z], 0.007, 6));
  }

  for (const [z, y] of [
    [-0.18, 0.47],
    [0.18, 0.47],
    [-0.1, 0.16],
    [0.1, 0.16],
  ]) {
    out.push(cyl(0.022, 0.03, "x", mat("ti"), [front + 0.035, y, z]));
    out.push(cyl(0.01, 0.034, "x", mat("anoBlack"), [front + 0.04, y, z], 0.01, 6));
  }

  out.push(rounded(len * 0.92, 0.06, 0.24, 0.02, mat("anoBlack"), [cx, 0.105, 0]));
  for (let i = 0; i < 6; i++) {
    for (const s of [-1, 1]) {
      out.push(block(0.012, 0.13, 0.016, mat("cast"), [rear + 0.06 + i * 0.088, 0.22, s * 0.145]));
    }
  }

  for (const s of [-1, 1]) {
    const bank = new THREE.Group();
    bank.add(rounded(len * 0.95, 0.035, 0.11, 0.015, mat("weave"), [0, 0.018, 0]));
    for (let i = 0; i < 3; i++) {
      const x = -0.18 + i * 0.18;
      bank.add(cyl(0.019, 0.045, "y", mat("anoBlack"), [x, 0.058, 0], 0.019, 20));
      bank.add(cyl(0.021, 0.012, "y", mat("anoRed"), [x, 0.086, 0], 0.021, 20));
    }
    bank.add(
      pipe(
        [
          [-0.25, 0.07, 0.03],
          [-0.18, 0.09, 0.025],
          [0, 0.09, 0.025],
          [0.18, 0.09, 0.025],
          [0.27, 0.06, 0.03],
        ],
        0.006,
        mat("webbing"),
      ).mesh,
    );
    for (let i = 0; i < 6; i++) {
      for (const e of [-1, 1])
        bank.add(cyl(0.005, 0.01, "y", mat("ti"), [-0.24 + i * 0.096, 0.038, e * 0.05], 0.005, 6));
    }
    bank.position.set(cx, 0.497, s * 0.257);
    bank.rotation.x = s * (Math.PI / 4);
    out.push(bank);

    for (let i = 0; i < 3; i++) {
      const x = cx - 0.18 + i * 0.18;
      out.push(cyl(0.028, 0.018, "z", mat("ti"), [x, 0.36, s * 0.232]));
      out.push(
        pipe(
          [
            [x, 0.36, s * 0.24],
            [x - 0.01, 0.315, s * 0.29],
            [x - 0.09, 0.285, s * 0.305],
            [cx - 0.32, 0.31, s * 0.25],
            [rear - 0.05, 0.38, s * 0.12],
            [rear - 0.09, 0.42, s * 0.06],
          ],
          0.018,
          mat("foil"),
        ).mesh,
      );
    }
    out.push(cyl(0.048, 0.07, "x", mat("foil"), [rear - 0.08, 0.415, s * 0.065], 0.036));

    out.push(
      ...hose(
        [
          [front - 0.06, 0.3, s * 0.17],
          [front + 0.06, 0.27, s * 0.26],
          [front + 0.2, 0.29, s * 0.36],
        ],
        0.014,
        mat,
      ),
    );
    out.push(
      ...hose(
        [
          [cx + 0.05, 0.2, s * 0.15],
          [cx + 0.15, 0.17, s * 0.26],
          [front + 0.15, 0.2, s * 0.4],
        ],
        0.011,
        mat,
        ["anoRed", "anoBlue"],
      ),
    );
  }

  const tx = rear - 0.14;
  out.push(volute(0.1, mat("foil"), mat("ti"), [tx, 0.44, 0], 1));
  out.push(cyl(0.045, 0.1, "x", mat("ti"), [tx - 0.1, 0.44, 0]));
  out.push(...boltRing(8, 0.05, "x", mat("ti"), [tx - 0.06, 0.44, 0]));
  out.push(volute(0.095, mat("brushed"), mat("cast"), [tx - 0.2, 0.44, 0], -1));
  out.push(
    lathe(
      [
        [0.06, 0],
        [0.065, -0.04],
        [0.085, -0.075],
        [0.1, -0.085],
      ],
      "x",
      mat("weave"),
      [tx - 0.26, 0.44, 0],
    ),
  );
  out.push(
    pipe(
      [
        [tx - 0.2, 0.53, 0.05],
        [tx - 0.12, 0.62, 0.04],
        [rear - 0.02, 0.63, 0],
        [rear + 0.08, 0.6, 0],
      ],
      0.034,
      mat("brushed"),
    ).mesh,
  );
  out.push(
    lathe(
      [
        [0.05, 0],
        [0.046, -0.3],
        [0.05, -0.62],
      ],
      "x",
      mat("ti"),
      [tx - 0.02, 0.36, 0],
    ),
  );
  for (const s of [-1, 1]) {
    out.push(
      pipe(
        [
          [tx + 0.04, 0.36, s * 0.07],
          [tx - 0.25, 0.4, s * 0.1],
          [tx - 0.6, 0.38, s * 0.08],
        ],
        0.015,
        mat("ti"),
      ).mesh,
    );
  }

  out.push(rounded(len * 0.78, 0.07, 0.12, 0.03, mat("weave"), [cx + 0.03, 0.575, 0]));
  out.push(
    lathe(
      [
        [0.03, 0],
        [0.034, 0.05],
        [0.045, 0.08],
      ],
      "x",
      mat("weave"),
      [rear + 0.09, 0.6, 0],
    ),
  );
  out[out.length - 1].rotation.z = Math.PI / 2;

  const k = new THREE.Group();
  k.add(cyl(0.085, 0.2, "x", mat("anoBlack"), [0, 0, 0], 0.085, 40));
  for (let i = 0; i < 7; i++) k.add(cyl(0.093, 0.008, "x", mat("cast"), [-0.075 + i * 0.025, 0, 0], 0.093, 40));
  k.add(cyl(0.07, 0.02, "x", mat("brushed"), [0.11, 0, 0], 0.07, 40));
  k.add(...boltRing(8, 0.055, "x", mat("ti"), [0.122, 0, 0]));
  k.add(cyl(0.012, 0.03, "y", mat("anoBlue"), [0.04, 0.095, 0], 0.012, 6));
  k.add(cyl(0.012, 0.03, "y", mat("anoBlue"), [-0.05, 0.095, 0], 0.012, 6));
  k.position.set(cx + 0.12, 0.19, 0.22);
  out.push(k);
  for (const dz of [-0.03, 0.03]) {
    out.push(
      pipe(
        [
          [cx + 0.24, 0.19, 0.22 + dz],
          [front + 0.04, 0.16, 0.18 + dz],
          [front + 0.2, 0.15, 0.1 + dz],
          [front + 0.32, 0.17, 0.06 + dz],
        ],
        0.011,
        mat("hv"),
      ).mesh,
    );
  }

  out.push(rounded(0.06, 0.3, 0.3, 0.025, mat("weave"), [front + 0.075, 0.33, 0]));
  out.push(cyl(0.022, 0.025, "y", mat("anoRed"), [front + 0.075, 0.49, 0.06], 0.022, 6));
  return finish(out);
}

/* ==================== Gearbox ==================== */
export function gearbox(mat: Mat): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  const x0 = -1.5;
  const x1 = -2.45;

  const profile: [number, number][] = [];
  const top = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(x0, 0.46),
    new THREE.Vector2(-1.95, 0.47),
    new THREE.Vector2(x1, 0.4),
  );
  const bottom = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(x1, 0.2),
    new THREE.Vector2(-1.9, 0.12),
    new THREE.Vector2(x0, 0.14),
  );
  for (const p of top.getPoints(12)) profile.push([p.x, p.y]);
  for (const p of bottom.getPoints(12)) profile.push([p.x, p.y]);
  out.push(extrudeZ(profile, 0.22, mat("weave")));

  for (const s of [-1, 1]) {
    out.push(cyl(0.085, 0.016, "z", mat("brushed"), [-1.7, 0.3, s * 0.12], 0.085, 40));
    out.push(...boltRing(10, 0.072, "z", mat("ti"), [-1.7, 0.3, s * 0.13], 0.005));
  }

  out.push(
    lathe(
      [
        [0.13, 0],
        [0.17, 0.02],
        [0.17, 0.06],
        [0.14, 0.08],
      ],
      "x",
      mat("cast"),
      [x0 - 0.06, 0.3, 0],
    ),
  );
  out.push(...boltRing(14, 0.155, "x", mat("ti"), [x0 + 0.02, 0.3, 0], 0.006));

  out.push(
    lathe(
      [
        [0.07, -0.18],
        [0.1, -0.12],
        [0.105, 0],
        [0.1, 0.12],
        [0.07, 0.18],
      ],
      "z",
      mat("cast"),
      [-1.98, 0.25, 0],
    ),
  );
  for (const s of [-1, 1]) {
    out.push(
      lathe(
        [
          [0.05, 0],
          [0.065, 0.02],
          [0.065, 0.05],
          [0.035, 0.08],
          [0.022, 0.12],
        ],
        "z",
        mat("ti"),
        [-1.98, 0.25, s * 0.18],
      ),
    );
    if (s < 0) out[out.length - 1].rotation.x = -Math.PI / 2;
    out.push(...boltRing(6, 0.05, "z", mat("ti"), [-1.98, 0.25, s * 0.2], 0.006));
  }

  out.push(rounded(0.18, 0.06, 0.12, 0.012, mat("anoBlack"), [-1.68, 0.5, 0]));
  for (let i = 0; i < 3; i++)
    out.push(cyl(0.011, 0.025, "y", mat(i === 1 ? "anoRed" : "anoBlue"), [-1.74 + i * 0.06, 0.54, 0.035], 0.011, 6));
  for (const s of [-1, 1]) {
    out.push(
      ...hose(
        [
          [-1.62, 0.52, s * 0.05],
          [-1.58, 0.5, s * 0.12],
          [-1.62, 0.4, s * 0.15],
        ],
        0.008,
        mat,
      ),
    );
  }
  out.push(cyl(0.022, 0.22, "x", mat("brushed"), [-1.95, 0.47, -0.06]));
  out.push(cyl(0.012, 0.08, "x", mat("ti"), [-2.09, 0.47, -0.06]));

  for (const x of [-1.84, -2.16]) {
    for (const s of [-1, 1]) {
      out.push(rounded(0.06, 0.05, 0.035, 0.008, mat("ti"), [x, 0.47, s * 0.085]));
      out.push(cyl(0.008, 0.05, "z", mat("anoBlack"), [x, 0.47, s * 0.085], 0.008, 12));
    }
  }
  out.push(rounded(0.16, 0.02, 0.1, 0.006, mat("ti"), [-2.32, 0.42, 0]));
  out.push(...boltRing(4, 0.035, "y", mat("anoBlack"), [-2.32, 0.432, 0], 0.006));

  const crash = cyl(0.11, 0.38, "x", mat("weave"), [x1 - 0.19, 0.3, 0], 0.065, 4);
  crash.rotation.x = Math.PI / 4;
  out.push(crash);
  out.push(rounded(0.03, 0.08, 0.13, 0.01, mat("anoBlack"), [x1 - 0.39, 0.3, 0]));
  out.push(block(0.006, 0.05, 0.1, mat("light"), [x1 - 0.408, 0.3, 0]));
  return finish(out);
}

/* ==================== Battery ==================== */
export function battery(mat: Mat): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  const cx = -0.4;

  out.push(rounded(0.66, 0.03, 0.56, 0.012, mat("weave"), [cx, 0.115, 0]));
  for (const s of [-1, 1]) out.push(rounded(0.66, 0.08, 0.016, 0.006, mat("weave"), [cx, 0.16, s * 0.272]));
  for (const s of [-1, 1]) {
    const end = rounded(0.016, 0.08, 0.56, 0.006, mat("weave"), [cx + s * 0.322, 0.16, 0]);
    out.push(end);
  }

  const cols = 4;
  const rows = 3;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = cx - 0.22 + i * 0.145;
      const z = -0.165 + j * 0.165;
      out.push(rounded(0.128, 0.085, 0.145, 0.012, mat("brushed"), [x, 0.175, z]));
      out.push(block(0.13, 0.016, 0.147, mat("cell"), [x, 0.16, z]));
      out.push(block(0.05, 0.002, 0.03, mat("label"), [x - 0.03, 0.2185, z - 0.04]));
      for (const dx of [-0.04, 0.04]) out.push(cyl(0.01, 0.012, "y", mat("ti"), [x + dx, 0.223, z + 0.035], 0.01, 6));
    }
    if (i < cols - 1) out.push(block(0.008, 0.09, 0.52, mat("cast"), [cx - 0.1475 + i * 0.145, 0.175, 0]));
  }
  for (let j = 0; j < rows; j++) {
    const z = -0.165 + j * 0.165 + 0.035;
    out.push(rounded(0.52, 0.006, 0.026, 0.003, mat("busbar"), [cx, 0.231, z]));
    for (let i = 0; i < cols; i++) {
      for (const dx of [-0.04, 0.04])
        out.push(cyl(0.006, 0.008, "y", mat("ti"), [cx - 0.22 + i * 0.145 + dx, 0.237, z], 0.006, 6));
    }
  }

  for (const s of [-1, 1]) {
    out.push(cyl(0.012, 0.6, "x", mat("cast"), [cx, 0.21, s * 0.25]));
    for (let i = 0; i < cols; i++)
      out.push(cyl(0.008, 0.02, "z", mat("anoBlue"), [cx - 0.22 + i * 0.145, 0.21, s * 0.235], 0.008, 6));
    out.push(
      ...hose(
        [
          [cx - 0.31, 0.21, s * 0.25],
          [cx - 0.38, 0.22, s * 0.25],
          [cx - 0.46, 0.27, s * 0.2],
        ],
        0.01,
        mat,
      ),
    );
  }

  out.push(rounded(0.12, 0.1, 0.32, 0.014, mat("brushed"), [cx + 0.42, 0.17, 0]));
  for (let i = 0; i < 8; i++) out.push(block(0.1, 0.014, 0.005, mat("cast"), [cx + 0.42, 0.227, -0.14 + i * 0.04]));
  for (const z of [-0.1, -0.03, 0.04, 0.11]) {
    out.push(cyl(0.016, 0.03, "x", mat("anoBlack"), [cx + 0.495, 0.16, z], 0.016, 20));
    out.push(cyl(0.017, 0.006, "x", mat(z > 0 ? "hv" : "anoBlue"), [cx + 0.505, 0.16, z], 0.017, 20));
  }

  for (const s of [-1, 1]) {
    out.push(cyl(0.024, 0.05, "x", mat("anoBlack"), [cx - 0.35, 0.17, s * 0.1], 0.024, 20));
    out.push(cyl(0.025, 0.012, "x", mat("hv"), [cx - 0.38, 0.17, s * 0.1], 0.025, 20));
    out.push(
      pipe(
        [
          [cx - 0.385, 0.17, s * 0.1],
          [cx - 0.45, 0.17, s * 0.11],
          [cx - 0.52, 0.19, s * 0.14],
        ],
        0.011,
        mat("hv"),
      ).mesh,
    );
  }
  return finish(out);
}

/* ==================== Fuel Cell ==================== */
export function fuelCell(mat: Mat): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  const cx = -0.55;
  out.push(rounded(0.48, 0.38, 0.58, 0.12, mat("kevlar"), [cx, 0.46, 0]));

  for (const x of [cx + 0.14, cx - 0.14]) {
    out.push(rounded(0.035, 0.395, 0.595, 0.12, mat("webbing"), [x, 0.46, 0]));
    out.push(rounded(0.05, 0.012, 0.05, 0.004, mat("brushed"), [x, 0.656, 0.12]));
  }

  out.push(cyl(0.1, 0.014, "y", mat("brushed"), [cx - 0.02, 0.655, -0.06], 0.1, 48));
  out.push(...boltRing(12, 0.088, "y", mat("ti"), [cx - 0.02, 0.664, -0.06], 0.006));
  out.push(cyl(0.05, 0.05, "y", mat("cast"), [cx - 0.02, 0.685, -0.06], 0.045, 32));
  out.push(cyl(0.013, 0.03, "y", mat("anoBlue"), [cx - 0.05, 0.72, -0.06], 0.013, 6));
  out.push(cyl(0.013, 0.03, "y", mat("anoRed"), [cx + 0.01, 0.72, -0.06], 0.013, 6));
  out.push(
    ...hose(
      [
        [cx - 0.05, 0.735, -0.06],
        [cx - 0.15, 0.76, -0.05],
        [cx - 0.3, 0.6, -0.02],
        [cx - 0.42, 0.5, 0],
      ],
      0.01,
      mat,
    ),
  );
  out.push(
    ...hose(
      [
        [cx + 0.01, 0.735, -0.06],
        [cx - 0.1, 0.78, -0.09],
        [cx - 0.3, 0.62, -0.08],
        [cx - 0.42, 0.52, -0.06],
      ],
      0.008,
      mat,
      ["anoRed", "anoRed"],
    ),
  );

  out.push(
    lathe(
      [
        [0.035, 0],
        [0.045, 0.01],
        [0.045, 0.04],
        [0.038, 0.05],
      ],
      "z",
      mat("brushed"),
      [cx + 0.05, 0.55, -0.335],
    ),
  );
  out[out.length - 1].rotation.x = -Math.PI / 2;
  out.push(cyl(0.04, 0.016, "z", mat("anoBlue"), [cx + 0.05, 0.55, -0.39], 0.04, 6));

  out.push(cyl(0.065, 0.06, "y", mat("cast"), [cx - 0.12, 0.245, 0.08], 0.07, 32));
  out.push(...boltRing(8, 0.055, "y", mat("ti"), [cx - 0.12, 0.215, 0.08], 0.005));
  return finish(out);
}
