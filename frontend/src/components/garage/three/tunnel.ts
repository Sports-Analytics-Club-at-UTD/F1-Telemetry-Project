import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

const LENGTH = 36;
const HALF_W = 8.5;
const WALL_H = 4.3;
const HEIGHT = 5.8;
const ROOF_W = 6.6;
const UP_X = 14;
const DOWN_X = UP_X - LENGTH;
const MID_X = (UP_X + DOWN_X) / 2;
const RIB_STEP = 3.6;
const BELT = { length: 7.6, width: 2.6 };
const STING_X = -0.75;
const TABLE_R = 4.9;

/* ==================== Canvas Textures ==================== */
function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

// Perforated acoustic panel with a seam like a real test section wall
const acoustic = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#2b3038";
  g.fillRect(0, 0, 512, 512);
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "rgba(255,255,255,0.03)");
  grad.addColorStop(1, "rgba(0,0,0,0.12)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#1a1d22";
  for (let y = 20; y < 500; y += 14) for (let x = 20 + ((y / 14) % 2) * 7; x < 496; x += 14) g.fillRect(x, y, 4, 4);
  g.fillStyle = "#0d0e11";
  g.fillRect(0, 0, 6, 512);
  g.fillRect(0, 0, 512, 6);
  g.fillStyle = "#3a3f48";
  g.fillRect(6, 6, 2, 506);
  g.fillRect(6, 6, 506, 2);
};

const epoxy = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#16181c";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2200; i++) {
    const v = 20 + Math.random() * 14;
    g.fillStyle = `rgba(${v},${v + 2},${v + 5},0.5)`;
    g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  g.strokeStyle = "#0b0c0e";
  g.lineWidth = 3;
  g.strokeRect(0, 0, 512, 512);
};

const beltSurface = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#2a2d33";
  g.fillRect(0, 0, 256, 64);
  g.strokeStyle = "rgba(255,255,255,0.05)";
  for (let y = 2; y < 64; y += 3) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y);
    g.stroke();
  }
  // Seams across the belt make its speed readable
  g.fillStyle = "#4a4e57";
  g.fillRect(0, 0, 6, 64);
  g.fillStyle = "#1c1e23";
  g.fillRect(6, 0, 3, 64);
  g.fillStyle = "#202227";
  g.fillRect(128, 0, 2, 64);
};

const hazard = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#111215";
  g.fillRect(0, 0, 128, 16);
  g.fillStyle = "#e2b008";
  for (let x = -16; x < 144; x += 32) {
    g.beginPath();
    g.moveTo(x, 16);
    g.lineTo(x + 16, 0);
    g.lineTo(x + 32, 0);
    g.lineTo(x + 16, 16);
    g.fill();
  }
};

const honeycomb = (g: CanvasRenderingContext2D) => {
  const r = 18.5;
  const h = r * Math.sqrt(3);
  const grad = g.createRadialGradient(128, 111, 10, 128, 111, 180);
  grad.addColorStop(0, "#c8d6ff");
  grad.addColorStop(1, "#6f86c4");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 222);
  g.strokeStyle = "#0b0d12";
  g.lineWidth = 4;
  for (let row = -1; row < 8; row++) {
    for (let col = -1; col < 9; col++) {
      const cx = col * r * 3 + (row % 2 ? r * 1.5 : 0);
      const cy = row * (h / 2);
      g.beginPath();
      for (let k = 0; k <= 6; k++) {
        const a = (Math.PI / 3) * k;
        g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      g.stroke();
    }
  }
};

const turntable = (g: CanvasRenderingContext2D) => {
  g.clearRect(0, 0, 1024, 1024);
  g.translate(512, 512);
  g.strokeStyle = "rgba(233,236,242,0.35)";
  for (let d = 0; d < 360; d += 2) {
    const a = (d * Math.PI) / 180;
    const long = d % 10 === 0;
    g.lineWidth = long ? 3 : 1.2;
    g.beginPath();
    g.moveTo(Math.cos(a) * 500, Math.sin(a) * 500);
    g.lineTo(Math.cos(a) * (long ? 466 : 484), Math.sin(a) * (long ? 466 : 484));
    g.stroke();
  }
};

const signage = (accent: string) => (g: CanvasRenderingContext2D) => {
  g.clearRect(0, 0, 1024, 256);
  g.fillStyle = accent;
  g.fillRect(0, 70, 14, 116);
  g.fillStyle = "rgba(245,245,243,0.9)";
  g.font = "italic 700 150px 'Chakra Petch', sans-serif";
  g.textBaseline = "middle";
  g.fillText("WT/01", 44, 128);
  g.fillStyle = "rgba(245,245,243,0.45)";
  g.font = "600 30px 'IBM Plex Mono', monospace";
  g.fillText("60% MODEL   50 M/S MAX", 560, 96);
  g.fillText("ROLLING ROAD   6-AXIS BALANCE", 560, 150);
};

const monitors = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#06090d";
  g.fillRect(0, 0, 512, 128);
  for (let k = 0; k < 4; k++) {
    const x = 16 + k * 124;
    g.fillStyle = "#0e2a44";
    g.fillRect(x, 20, 108, 70);
    g.strokeStyle = "#3fa0ff";
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i <= 50; i++) g.lineTo(x + 6 + i * 1.92, 60 - Math.sin(i * 0.35 + k) * 14 - Math.random() * 6);
    g.stroke();
    g.fillStyle = k === 1 ? "#D82B0D" : "#22c55e";
    g.fillRect(x + 6, 26, 20, 4);
  }
};

/* ==================== Environment ==================== */
// A light only copy of the tunnel baked into the reflection map
export function tunnelEnvironment(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(LENGTH, HEIGHT * 2, HALF_W * 2),
    new THREE.MeshBasicMaterial({ color: "#0d0f13", side: THREE.BackSide }),
  );
  shell.position.set(MID_X, HEIGHT * 0.6, 0);
  scene.add(shell);
  const glow = (c: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c, c, c * 1.08) });
  const panel = (w: number, d: number, x: number, y: number, z: number, m: THREE.Material, face: "down" | "side") => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
    p.position.set(x, y, z);
    if (face === "down") p.rotation.x = Math.PI / 2;
    else p.rotation.y = z > 0 ? Math.PI : 0;
    scene.add(p);
  };
  for (const z of [-2.4, -0.8, 0.8, 2.4]) panel(LENGTH - 6, 0.45, MID_X + 2, HEIGHT - 0.05, z, glow(5), "down");
  panel(6, 3, 0, HEIGHT - 0.1, 0, glow(1.4), "down");
  for (const z of [-HALF_W + 0.05, HALF_W - 0.05]) panel(LENGTH - 4, 0.12, MID_X, 2.05, z, glow(2.2), "side");
  const comb = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2, HEIGHT), glow(0.3));
  comb.position.set(UP_X - 0.1, HEIGHT / 2, 0);
  comb.rotation.y = -Math.PI / 2;
  scene.add(comb);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(scene, 0.02, 0.1, 60).texture;
  pmrem.dispose();
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return env;
}

/* ==================== Tunnel Room ==================== */
export class TunnelRoom {
  readonly group = new THREE.Group();
  private disposables: { dispose: () => void }[] = [];
  private belt: THREE.Texture;
  private rollers: THREE.Mesh[] = [];
  private fan = new THREE.Group();
  private accentGlow: THREE.MeshStandardMaterial;
  private screens: THREE.MeshStandardMaterial;
  private screenTex: THREE.CanvasTexture;
  private sign: THREE.CanvasTexture;
  private accent = "#D82B0D";
  private mount: THREE.Object3D[] = [];
  private restraints = new THREE.Group();
  private steel: THREE.MeshStandardMaterial;
  private dark: THREE.MeshStandardMaterial;
  private brushed: THREE.MeshStandardMaterial;
  private time = 0;

  constructor() {
    const keep = <T extends { dispose: () => void }>(x: T) => (this.disposables.push(x), x);
    const std = (o: THREE.MeshStandardMaterialParameters) => keep(new THREE.MeshStandardMaterial(o));
    const add = (g: THREE.BufferGeometry, m: THREE.Material) => {
      const x = new THREE.Mesh(keep(g), m);
      this.group.add(x);
      return x;
    };
    const steel = (this.steel = std({ color: "#3a3e46", roughness: 0.35, metalness: 0.9 }));
    const dark = (this.dark = std({ color: "#0e0f12", roughness: 0.55, metalness: 0.6 }));
    const brushed = (this.brushed = std({ color: "#8a9099", roughness: 0.28, metalness: 1 }));

    // ==================== Floor ====================
    const floorTex = keep(canvasTexture(512, 512, epoxy, [LENGTH / 3, (HALF_W * 2) / 3]));
    const floor = add(
      new THREE.PlaneGeometry(LENGTH, HALF_W * 2),
      keep(new THREE.MeshPhysicalMaterial({ map: floorTex, roughness: 0.5, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.35 })),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(MID_X, 0, 0);
    floor.receiveShadow = true;

    // Polished turntable, a real mirror under a tinted glossy top
    const mirror = new Reflector(keep(new THREE.CircleGeometry(TABLE_R, 96)), {
      textureWidth: 1024,
      textureHeight: 1024,
      color: new THREE.Color("#5a5f68"),
      clipBias: 0.003,
    });
    mirror.rotation.x = -Math.PI / 2;
    mirror.position.y = 0.002;
    this.group.add(mirror);
    this.disposables.push({ dispose: () => mirror.dispose() });
    const tint = add(
      new THREE.CircleGeometry(TABLE_R, 96),
      keep(
        new THREE.MeshPhysicalMaterial({
          color: "#121418",
          roughness: 0.38,
          metalness: 0.2,
          transparent: true,
          opacity: 0.88,
          clearcoat: 0.6,
          envMapIntensity: 0.4,
        }),
      ),
    );
    tint.rotation.x = -Math.PI / 2;
    tint.position.y = 0.003;
    tint.receiveShadow = true;
    const ticks = add(
      new THREE.CircleGeometry(TABLE_R, 96),
      keep(new THREE.MeshBasicMaterial({ map: keep(canvasTexture(1024, 1024, turntable)), transparent: true, depthWrite: false })),
    );
    ticks.rotation.x = -Math.PI / 2;
    ticks.position.y = 0.004;
    const rim = add(new THREE.RingGeometry(TABLE_R, TABLE_R + 0.16, 128), brushed);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.005;
    this.accentGlow = std({ color: "#000000", emissive: this.accent, emissiveIntensity: 2.4 });
    const ring = add(new THREE.RingGeometry(TABLE_R + 0.16, TABLE_R + 0.2, 128), this.accentGlow);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.006;

    // ==================== Walls ====================
    // Single sided and facing inward so the camera can orbit outside
    const wall = std({ map: keep(canvasTexture(512, 512, acoustic, [LENGTH / 1.8, WALL_H / 1.8])), roughness: 0.85, metalness: 0.15 });
    const chamferLen = Math.hypot(HALF_W - ROOF_W / 2, HEIGHT - WALL_H);
    const chamfer = std({ map: keep(canvasTexture(512, 512, acoustic, [LENGTH / 1.8, chamferLen / 1.8])), roughness: 0.85, metalness: 0.15 });
    const tilt = Math.atan2(HEIGHT - WALL_H, HALF_W - ROOF_W / 2);
    for (const side of [1, -1]) {
      const w = add(new THREE.PlaneGeometry(LENGTH, WALL_H), wall);
      w.position.set(MID_X, WALL_H / 2, -side * HALF_W);
      w.rotation.y = side > 0 ? 0 : Math.PI;
      w.receiveShadow = true;
      // Chamfered upper corners make the section eight sided like a real tunnel
      const c = add(new THREE.PlaneGeometry(LENGTH, chamferLen), chamfer);
      c.position.set(MID_X, (WALL_H + HEIGHT) / 2, (-side * (HALF_W + ROOF_W / 2)) / 2);
      c.rotation.set(Math.PI / 2 - tilt, side > 0 ? 0 : Math.PI, 0, "YXZ");
    }
    const roof = add(new THREE.PlaneGeometry(LENGTH, ROOF_W), std({ color: "#101216", roughness: 0.9 }));
    roof.rotation.x = Math.PI / 2;
    roof.position.set(MID_X, HEIGHT, 0);

    // ==================== Light Channels ====================
    const led = std({ color: "#000000", emissive: "#eef2ff", emissiveIntensity: 3.2 });
    for (const z of [-2.4, -0.8, 0.8, 2.4]) {
      const channel = add(new THREE.BoxGeometry(LENGTH - 6, 0.12, 0.62), dark);
      channel.position.set(MID_X + 2, HEIGHT - 0.06, z);
      const strip = add(new THREE.PlaneGeometry(LENGTH - 6.2, 0.42), led);
      strip.rotation.x = Math.PI / 2;
      strip.position.set(MID_X + 2, HEIGHT - 0.125, z);
    }
    // Team colour light band along both walls
    for (const side of [1, -1]) {
      const band = add(new THREE.BoxGeometry(LENGTH - 2, 0.05, 0.04), this.accentGlow);
      band.position.set(MID_X, 2.05, -side * (HALF_W - 0.03));
    }
    const fill = new THREE.RectAreaLight("#e9eeff", 1.6, 9, 3.2);
    fill.position.set(0, HEIGHT - 0.2, 0);
    fill.lookAt(0, 0, 0);
    this.group.add(fill);
    for (const x of [-9, 9]) {
      const p = new THREE.PointLight("#dfe6ff", 4, 16, 1.6);
      p.position.set(x, HEIGHT - 0.6, 0);
      this.group.add(p);
    }

    // ==================== Ribs ====================
    // Steel portal frames every few metres give the room its depth
    for (let x = UP_X - 2; x > DOWN_X + 1; x -= RIB_STEP) {
      for (const side of [1, -1]) {
        const col = add(new THREE.BoxGeometry(0.22, WALL_H, 0.26), steel);
        col.position.set(x, WALL_H / 2, side * (HALF_W - 0.13));
        const brace = add(new THREE.BoxGeometry(0.22, chamferLen, 0.22), steel);
        brace.position.set(x, (WALL_H + HEIGHT) / 2 - 0.08, side * ((HALF_W + ROOF_W / 2) / 2 - 0.1));
        brace.rotation.x = -side * (Math.PI / 2 - tilt);
        const foot = add(new THREE.BoxGeometry(0.4, 0.08, 0.4), dark);
        foot.position.set(x, 0.04, side * (HALF_W - 0.2));
      }
      const beam = add(new THREE.BoxGeometry(0.22, 0.24, ROOF_W), steel);
      beam.position.set(x, HEIGHT - 0.12, 0);
    }
    for (const side of [1, -1]) {
      const tray = add(new THREE.BoxGeometry(LENGTH - 1, 0.08, 0.3), dark);
      tray.position.set(MID_X, 3.6, side * (HALF_W - 0.35));
    }

    // ==================== Control Room ====================
    const wz = -HALF_W + 0.03;
    const glass = keep(
      new THREE.MeshPhysicalMaterial({ color: "#0b1620", roughness: 0.05, metalness: 0.2, clearcoat: 1, envMapIntensity: 1.6 }),
    );
    const pane = add(new THREE.PlaneGeometry(8, 1.9), glass);
    pane.position.set(1.4, 2.9, wz + 0.04);
    this.screenTex = keep(canvasTexture(512, 128, monitors));
    this.screens = std({ color: "#000000", emissive: "#ffffff", emissiveMap: this.screenTex, emissiveIntensity: 1.1 });
    const desk = add(new THREE.PlaneGeometry(6.8, 1.7), this.screens);
    desk.position.set(1.4, 2.75, wz + 0.01);
    for (const [w, h, x, y] of [
      [8.4, 0.16, 1.4, 3.92],
      [8.4, 0.16, 1.4, 1.88],
      [0.16, 2.2, -2.68, 2.9],
      [0.16, 2.2, 5.48, 2.9],
      [0.08, 1.9, 1.4, 2.9],
    ]) {
      const f = add(new THREE.BoxGeometry(w, h, 0.1), steel);
      f.position.set(x, y, wz + 0.05);
    }
    this.sign = keep(canvasTexture(1024, 256, signage(this.accent)));
    const signMesh = add(
      new THREE.PlaneGeometry(6.4, 1.6),
      keep(new THREE.MeshBasicMaterial({ map: this.sign, transparent: true, depthWrite: false })),
    );
    signMesh.position.set(-7.8, 2.9, wz + 0.02);
    // Redraw once the page fonts are ready, so the sign uses Chakra Petch
    document.fonts?.ready.then(() => this.drawSign());

    // ==================== Nozzle ====================
    const combTex = keep(canvasTexture(256, 222, honeycomb, [HALF_W * 2 * 0.8, HEIGHT * 0.8]));
    const comb = add(
      new THREE.PlaneGeometry(HALF_W * 2, HEIGHT),
      std({ color: "#000000", emissive: "#ffffff", emissiveMap: combTex, emissiveIntensity: 0.2, roughness: 0.6 }),
    );
    comb.position.set(UP_X, HEIGHT / 2, 0);
    comb.rotation.y = -Math.PI / 2;
    for (const z of [-HALF_W + 0.3, HALF_W - 0.3]) {
      const post = add(new THREE.BoxGeometry(0.5, HEIGHT, 0.6), steel);
      post.position.set(UP_X - 0.25, HEIGHT / 2, z);
    }

    // ==================== Fan ====================
    const back = add(new THREE.PlaneGeometry(HALF_W * 2, HEIGHT), std({ color: "#0b0c0f", roughness: 0.9 }));
    back.position.set(DOWN_X, HEIGHT / 2, 0);
    back.rotation.y = Math.PI / 2;
    const fy = 2.7;
    const ringAt = (o: THREE.Object3D, x: number) => {
      o.position.set(x, fy, 0);
      o.rotation.y = Math.PI / 2;
    };
    ringAt(add(new THREE.TorusGeometry(2.45, 0.16, 16, 96), brushed), DOWN_X + 0.1);
    ringAt(add(new THREE.TorusGeometry(2.66, 0.025, 8, 96), this.accentGlow), DOWN_X + 0.12);
    ringAt(add(new THREE.CircleGeometry(2.4, 96), keep(new THREE.MeshBasicMaterial({ color: "#020203" }))), DOWN_X + 0.03);
    ringAt(this.fan, DOWN_X + 0.45);
    this.group.add(this.fan);
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * Math.PI * 2;
      const b = new THREE.Mesh(keep(new THREE.BoxGeometry(0.36, 2.05, 0.035)), brushed);
      b.position.set(Math.cos(a) * 1.18, Math.sin(a) * 1.18, 0);
      b.rotation.set(0, 0.55, a - Math.PI / 2);
      this.fan.add(b);
    }
    const hub = new THREE.Mesh(keep(new THREE.SphereGeometry(0.46, 32, 16)), steel);
    hub.scale.z = 0.6;
    this.fan.add(hub);
    for (const r of [0.8, 1.45, 2.1]) ringAt(add(new THREE.TorusGeometry(r, 0.018, 6, 96), steel), DOWN_X + 0.85);
    for (let k = 0; k < 8; k++) {
      const spoke = add(new THREE.BoxGeometry(0.03, 4.8, 0.03), steel);
      spoke.position.set(DOWN_X + 0.85, fy, 0);
      spoke.rotation.x = (k / 8) * Math.PI;
    }

    // ==================== Rolling Road ====================
    const housing = add(new THREE.BoxGeometry(BELT.length + 1.4, 0.03, BELT.width + 0.9), dark);
    housing.position.y = 0.012;
    housing.receiveShadow = true;
    this.belt = keep(canvasTexture(256, 64, beltSurface, [BELT.length / 0.9, 1]));
    const belt = add(new THREE.PlaneGeometry(BELT.length, BELT.width), std({ map: this.belt, roughness: 0.5, metalness: 0.4 }));
    belt.rotation.x = -Math.PI / 2;
    belt.position.y = 0.03;
    belt.receiveShadow = true;
    const edge = std({ map: keep(canvasTexture(128, 16, hazard, [(BELT.length + 1.4) / 0.5, 1])), roughness: 0.7 });
    for (const side of [1, -1]) {
      const e = add(new THREE.PlaneGeometry(BELT.length + 1.4, 0.16), edge);
      e.rotation.x = -Math.PI / 2;
      e.position.set(0, 0.029, side * (BELT.width / 2 + 0.3));
      const rail = add(new THREE.BoxGeometry(BELT.length + 0.6, 0.05, 0.08), brushed);
      rail.position.set(0, 0.05, side * (BELT.width / 2 + 0.05));
      rail.castShadow = true;
    }
    // Boundary layer suction slot just ahead of the belt
    const slot = add(new THREE.PlaneGeometry(0.12, BELT.width + 0.4), keep(new THREE.MeshBasicMaterial({ color: "#020203" })));
    slot.rotation.x = -Math.PI / 2;
    slot.position.set(BELT.length / 2 + 0.45, 0.029, 0);
    for (const end of [1, -1]) {
      const r = add(new THREE.CylinderGeometry(0.1, 0.1, BELT.width + 0.04, 32, 1), brushed);
      r.rotation.x = Math.PI / 2;
      r.position.set(end * (BELT.length / 2), 0.02, 0);
      this.rollers.push(r);
      // A stripe on each roller shows it turning
      const mark = new THREE.Mesh(keep(new THREE.BoxGeometry(0.03, BELT.width + 0.06, 0.03)), dark);
      mark.position.set(0.09, 0, 0);
      r.add(mark);
    }

    // ==================== Gantry And Sting ====================
    // The car hangs from a faired strut to the balance on an overhead gantry
    const gantry = add(new THREE.BoxGeometry(0.5, 0.5, ROOF_W + 1), steel);
    gantry.position.set(STING_X, HEIGHT - 0.55, 0);
    const sting = add(new THREE.CylinderGeometry(1, 1, HEIGHT - 1.65, 40), std({ color: "#7d838d", roughness: 0.25, metalness: 0.9 }));
    sting.scale.set(0.2, 1, 0.055);
    sting.position.set(STING_X, 0.85 + (HEIGHT - 1.65) / 2, 0);
    sting.castShadow = true;
    const balance = add(new THREE.BoxGeometry(1.3, 0.55, 1), dark);
    balance.position.set(STING_X, HEIGHT - 1.05, 0);
    const collar = add(new THREE.CylinderGeometry(1, 1, 0.08, 40), brushed);
    collar.scale.set(0.24, 1, 0.08);
    collar.position.set(STING_X, 1.35, 0);
    this.mount.push(gantry, sting, balance, collar);
    const lens = std({ color: "#000000", emissive: "#D82B0D", emissiveIntensity: 3 });
    for (const z of [-2.6, 2.6]) {
      const cam = add(new THREE.BoxGeometry(0.34, 0.2, 0.22), dark);
      cam.position.set(STING_X + 0.4, HEIGHT - 0.9, z);
      const tally = add(new THREE.SphereGeometry(0.025, 8, 8), lens);
      tally.position.set(STING_X + 0.58, HEIGHT - 0.86, z);
      this.mount.push(cam, tally);
    }
    this.group.add(this.restraints);
  }

  private drawSign() {
    const g = (this.sign.image as HTMLCanvasElement).getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    signage(this.accent)(g);
    this.sign.needsUpdate = true;
  }

  // Side arms from pylons beside the belt to each wheel hub
  setWheels(hubs: THREE.Vector3[]) {
    for (const c of [...this.restraints.children]) {
      this.restraints.remove(c);
      (c as THREE.Mesh).geometry.dispose();
    }
    for (const hub of hubs) {
      const side = Math.sign(hub.z) || 1;
      const pylonZ = side * (BELT.width / 2 + 0.6);
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.1, hub.y + 0.06, 0.1), this.steel);
      pylon.position.set(hub.x, (hub.y + 0.06) / 2, pylonZ);
      pylon.castShadow = true;
      const reach = Math.abs(pylonZ - hub.z);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, reach, 16), this.steel);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(hub.x, hub.y, (pylonZ + hub.z) / 2);
      arm.castShadow = true;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 24), this.dark);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(hub.x, hub.y, hub.z + side * 0.025);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.24), this.dark);
      base.position.set(hub.x, 0.02, pylonZ);
      this.restraints.add(pylon, arm, cap, base);
    }
  }

  // Hidden when the camera looks in from above the ceiling
  showMount(on: boolean) {
    for (const m of this.mount) m.visible = on;
  }

  setAccent(color: string) {
    this.accent = color;
    this.accentGlow.emissive.set(color);
    this.drawSign();
  }

  update(dt: number, pace: number, kmh: number) {
    this.time += dt;
    // Belt runs at the same pace as the air so the ground moves with the car's speed
    this.belt.offset.x += (dt * pace) / (BELT.length / this.belt.repeat.x);
    for (const r of this.rollers) r.rotation.y += (dt * pace) / 0.1;
    this.fan.rotation.z += dt * (0.5 + (kmh / 340) * 9);
    if (Math.floor(this.time * 2) !== Math.floor((this.time - dt) * 2)) {
      monitors((this.screenTex.image as HTMLCanvasElement).getContext("2d")!);
      this.screenTex.needsUpdate = true;
    }
  }

  dispose() {
    for (const c of this.restraints.children) (c as THREE.Mesh).geometry.dispose();
    this.disposables.forEach((d) => d.dispose());
  }
}

/* ==================== Force Arrows ==================== */
export class ForceArrows {
  readonly group = new THREE.Group();
  private arrows: { shaft: THREE.Mesh; head: THREE.Mesh; at: THREE.Vector3; dir: THREE.Vector3 }[] = [];
  private disposables: { dispose: () => void }[] = [];
  readonly tips: THREE.Vector3[] = [];

  constructor() {
    const down = new THREE.MeshBasicMaterial({ color: "#D82B0D", transparent: true, opacity: 0.92, depthTest: false });
    const drag = new THREE.MeshBasicMaterial({ color: "#e9ecf2", transparent: true, opacity: 0.85, depthTest: false });
    const shaftGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 12);
    const headGeo = new THREE.ConeGeometry(0.075, 0.2, 18);
    this.disposables.push(down, drag, shaftGeo, headGeo);
    const add = (at: THREE.Vector3, dir: THREE.Vector3, mat: THREE.Material) => {
      const shaft = new THREE.Mesh(shaftGeo, mat);
      const head = new THREE.Mesh(headGeo, mat);
      shaft.renderOrder = head.renderOrder = 10;
      this.group.add(shaft, head);
      this.arrows.push({ shaft, head, at, dir });
      this.tips.push(new THREE.Vector3());
    };
    add(new THREE.Vector3(1.7, 1.05, 0), new THREE.Vector3(0, -1, 0), down);
    add(new THREE.Vector3(-1.7, 1.25, 0), new THREE.Vector3(0, -1, 0), down);
    add(new THREE.Vector3(-3.05, 0.6, 0), new THREE.Vector3(-1, 0, 0), drag);
  }

  // Lengths in world units for front downforce, rear downforce and drag
  set(lengths: [number, number, number]) {
    const up = new THREE.Vector3(0, 1, 0);
    this.arrows.forEach((a, i) => {
      const len = Math.max(0.05, lengths[i]);
      // Downforce arrows press down from above, drag trails out behind
      const tail = a.dir.y < 0 ? a.at.clone().addScaledVector(a.dir, -len - 0.2) : a.at.clone();
      const tip = tail.clone().addScaledVector(a.dir, len + 0.2);
      a.shaft.scale.set(1, len, 1);
      a.shaft.position.copy(tail).addScaledVector(a.dir, len / 2);
      a.shaft.quaternion.setFromUnitVectors(up, a.dir);
      a.head.position.copy(tail).addScaledVector(a.dir, len + 0.1);
      a.head.quaternion.setFromUnitVectors(up, a.dir);
      this.tips[i].copy(a.dir.y < 0 ? tail : tip);
    });
  }

  dispose() {
    this.disposables.forEach((d) => d.dispose());
  }
}
