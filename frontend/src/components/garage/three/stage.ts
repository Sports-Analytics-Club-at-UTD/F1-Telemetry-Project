import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Streamlines, type FlowSettings } from "./airflow";
import { buildCar, type CarModel, type PartId, type Piece } from "./buildCar";
import { loadCarModel } from "./loadModel";
import type { CarModelFile } from "@/data/constructors/carModels";

const PAGE_BG = "#080a0b";

export type StageMode = "car" | "tunnel";

const BUILD_ORDER: PartId[] = [
  "chassis",
  "floor",
  "battery",
  "fuel",
  "power-unit",
  "gearbox",
  "sidepods",
  "suspension",
  "brakes",
  "tyres",
  "front-wing",
  "rear-wing",
];
const FLY_S = 0.9;
const STAGGER_S = 0.06;
const AIM_Y_TOGETHER = 0.45;
const STACK_GAP = 0.32;
const CORNER_PARTS = new Set<PartId>(["tyres", "brakes", "suspension"]);
const SIDE_PARTS = new Set<PartId>(["sidepods", "floor"]);

export type PartAnchor = { part: PartId; x: number; y: number };

/* ==================== Car Stage ==================== */
export class CarStage {
  car: CarModel;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2(9, 9);
  private raf = 0;
  private last = performance.now();
  private hovered: PartId | null = null;
  private selected: PartId | null = null;
  private streamlines: Streamlines | null = null;
  private road: THREE.Mesh;
  private ro: ResizeObserver;
  private wing = 0;
  private wingTarget = 0;
  private flowKey = "";
  private flowBuiltAt = 0;
  private apart = false;
  private clock = 0;
  private anim = new Map<Piece, { from: number; to: number; start: number }>();
  private progress = new Map<Piece, number>();
  private camDist = 7.2;
  private aimY = AIM_Y_TOGETHER;
  private camMoveUntil = 0;
  private partBounds = new Map<PartId, { group: THREE.Group; local: THREE.Vector3; radius: number }[]>();
  private focus: { points: { group: THREE.Group; local: THREE.Vector3 }[]; radius: number } | null = null;
  private modelUrl: string | null = null;
  private modelRequest = 0;
  private modelLoad: Promise<boolean> = Promise.resolve(false);
  private livery = { primary: "#9b9ba4", accent: "#f5f5f3" };
  private xray = false;
  private disposed = false;
  private inset = 0;
  private towerTop = 4;
  private insetTarget = 0;
  private anchorPoints = new Map<PartId, { group: THREE.Group; local: THREE.Vector3 }[]>();
  private anchors = new Map<PartId, { x: number; y: number }>();
  flow: FlowSettings = { kmh: 250, yawDeg: 0, load: 1 };
  onHover: (p: PartId | null) => void = () => {};
  onPick: (p: PartId | null) => void = () => {};
  onFrame: (anchors: PartAnchor[], center: { x: number; y: number }) => void = () => {};

  constructor(
    private host: HTMLElement,
    private mode: StageMode,
    initial: CarModelFile | null = null,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = "block";

    this.scene.background = new THREE.Color(PAGE_BG);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    if (mode === "tunnel") this.camera.position.set(1.4, 3.1, 7.4);
    else this.camera.position.set(4.6, 2.6, 5.2);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, mode === "tunnel" ? 0.1 : 0.45, 0);
    this.controls.enableDamping = true;
    this.controls.minDistance = 1.2;
    this.controls.maxDistance = 16;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.autoRotate = mode === "car";
    this.controls.autoRotateSpeed = 0.55;

    this.scene.add(new THREE.HemisphereLight("#cfd6e6", "#0b0b0e", 0.55));
    const key = new THREE.DirectionalLight("#ffffff", 2.2);
    key.position.set(4, 7, 3);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
    key.shadow.bias = -0.0004;
    this.scene.add(key);
    const rim = new THREE.DirectionalLight("#b8c6ff", 0.7);
    rim.position.set(-6, 2, -4);
    this.scene.add(rim);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.55 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
    if (mode === "car") this.scene.add(new THREE.GridHelper(24, 48, "#1c1d23", "#121318"));

    const stripes = document.createElement("canvas");
    stripes.width = 64;
    stripes.height = 64;
    const sctx = stripes.getContext("2d")!;
    sctx.fillStyle = "#0b0c0f";
    sctx.fillRect(0, 0, 64, 64);
    sctx.fillStyle = "#14151a";
    sctx.fillRect(0, 0, 6, 64);
    const tex = new THREE.CanvasTexture(stripes);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(24, 3);
    this.road = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 2.6),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0, envMapIntensity: 0.2 }),
    );
    this.road.rotation.x = -Math.PI / 2;
    this.road.position.y = 0.002;
    this.road.receiveShadow = true;
    this.road.visible = mode === "tunnel";
    this.scene.add(this.road);

    this.car = initial ? emptyCar() : buildCar();
    this.mountCar(this.car);
    if (initial) void this.setModel(initial);

    if (mode === "tunnel") {
      this.streamlines = new Streamlines();
      this.scene.add(this.streamlines.group);
    }

    const el = this.renderer.domElement;
    el.addEventListener("pointermove", this.handleMove);
    el.addEventListener("pointerleave", this.handleLeave);
    el.addEventListener("click", this.handleClick);
    el.addEventListener("pointerdown", this.stopAutoRotate);
    el.addEventListener("wheel", this.stopGlide, { passive: true });

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    this.raf = requestAnimationFrame(this.tick);
  }

  private resize() {
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = `${w}px`;
    this.renderer.domElement.style.height = `${h}px`;
    this.camera.aspect = w / h;
    this.applyInset();
    this.camera.updateProjectionMatrix();
    this.streamlines?.setResolution(w, h);
  }

  private stopAutoRotate = () => {
    this.controls.autoRotate = false;
    this.stopGlide();
  };
  private stopGlide = () => {
    this.camMoveUntil = 0;
  };

  private pick(): PartId | null {
    if (this.mode !== "car") return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObjects(this.car.meshes, false)[0];
    return (hit?.object.userData.partId as PartId | undefined) ?? null;
  }

  private handleMove = (e: PointerEvent) => {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const part = this.pick();
    if (part !== this.hovered) {
      this.hovered = part;
      this.renderer.domElement.style.cursor = part ? "pointer" : "grab";
      this.car.setHighlight(this.hovered, this.selected);
      this.onHover(part);
    }
  };

  private handleLeave = () => {
    this.pointer.set(9, 9);
    if (this.hovered) {
      this.hovered = null;
      this.car.setHighlight(null, this.selected);
      this.onHover(null);
    }
  };

  private handleClick = () => {
    if (this.mode !== "car") return;
    this.onPick(this.pick());
  };

  setSelected(part: PartId | null) {
    if (part !== this.selected) this.focusOn(part);
    this.selected = part;
    this.car.setHighlight(this.hovered, this.selected);
  }
  setHover(part: PartId | null) {
    this.hovered = part;
    this.car.setHighlight(this.hovered, this.selected);
  }
  setInset(px: number) {
    this.insetTarget = px;
  }
  private applyInset() {
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    if (this.inset < 0.5) this.camera.clearViewOffset();
    else this.camera.setViewOffset(w, h, this.inset / 2, 0, w, h);
  }
  setWing(open: number) {
    this.wingTarget = open;
  }
  setLivery(primary: string, accent: string) {
    this.livery = { primary, accent };
    this.car.setLivery(primary, accent);
  }
  setXray(on: boolean) {
    this.xray = on;
    this.car.setXray(on);
  }
  setAutoRotate(on: boolean) {
    this.controls.autoRotate = on;
  }

  private mountCar(car: CarModel) {
    this.car = car;
    this.scene.add(car.root);
    this.stackPieces();
    car.setWingMode(this.wing);
    car.setLivery(this.livery.primary, this.livery.accent);
    car.setXray(this.xray);
    this.anim.clear();
    this.progress.clear();
    for (const p of car.pieces) {
      this.progress.set(p, this.apart ? 1 : 0);
      this.place(p, this.apart ? 1 : 0);
    }
    car.setHighlight(this.hovered, this.selected);
    this.buildAnchors();
    if (this.selected) this.focusOn(this.selected);
  }

  private stackPieces() {
    const root = this.car.root;
    for (const p of this.car.pieces) p.group.position.copy(p.home);
    root.updateMatrixWorld(true);
    const boxes = new Map(this.car.pieces.map((p) => [p, surfaceBox(p.group)]));
    this.partBounds.clear();
    for (const [p, box] of boxes) {
      if (box.isEmpty()) continue;
      const list = this.partBounds.get(p.part) ?? [];
      const size = box.getSize(new THREE.Vector3());
      list.push({
        group: p.group,
        local: p.group.worldToLocal(box.getCenter(new THREE.Vector3())),
        radius: Math.max(size.x, size.y, size.z) / 2,
      });
      this.partBounds.set(p.part, list);
    }
    const order = [...this.car.pieces].sort(
      (a, b) => a.apart.y - a.home.y - (b.apart.y - b.home.y) || boxes.get(a)!.min.y - boxes.get(b)!.min.y,
    );
    const placed: THREE.Box3[] = [];
    let top = 0;
    for (const p of order) {
      const box = boxes.get(p)!;
      if (box.isEmpty()) continue;
      let lift = 0;
      if (p.apart.y - p.home.y > 1e-3) {
        let floor = -Infinity;
        for (const q of placed) {
          const overlaps = box.min.x < q.max.x && box.max.x > q.min.x && box.min.z < q.max.z && box.max.z > q.min.z;
          if (overlaps) floor = Math.max(floor, q.max.y);
        }
        lift = Math.max(0, floor + STACK_GAP - box.min.y);
        p.apart.copy(p.home).setY(p.home.y + lift);
      } else p.apart.copy(p.home);
      const lifted = box.clone().translate(new THREE.Vector3(0, lift, 0));
      placed.push(lifted);
      top = Math.max(top, lifted.max.y);
    }
    this.towerTop = top;
    this.frame();
  }

  private buildAnchors() {
    this.anchorPoints.clear();
    this.anchors.clear();
    this.car.root.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    for (const p of this.car.pieces) {
      const verts: THREE.Vector3[] = [];
      p.group.traverse((o) => {
        if (!(o as THREE.Mesh).isMesh) return;
        const mesh = o as THREE.Mesh;
        const pos = mesh.geometry.getAttribute("position");
        const index = mesh.geometry.getIndex();
        const count = index ? index.count : pos.count;
        const stride = Math.max(1, Math.floor(count / 600));
        for (let i = 0; i < count; i += stride) {
          v.fromBufferAttribute(pos, index ? index.getX(i) : i);
          verts.push(mesh.localToWorld(v.clone()));
        }
      });
      if (!verts.length) continue;
      const c = mean(verts);
      const groups = CORNER_PARTS.has(p.part)
        ? [0, 1, 2, 3].map((q) => verts.filter((w) => +(w.x > c.x) * 2 + +(w.z > c.z) === q))
        : SIDE_PARTS.has(p.part)
          ? [0, 1].map((q) => verts.filter((w) => +(w.z > c.z) === q))
          : [verts];
      const list = this.anchorPoints.get(p.part) ?? [];
      for (const g of groups) if (g.length) list.push({ group: p.group, local: p.group.worldToLocal(mean(g)) });
      this.anchorPoints.set(p.part, list);
    }
  }

  private projectAnchors(dt: number) {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    const k = 1 - Math.exp(-dt / 0.12);
    const v = new THREE.Vector3();
    const out: PartAnchor[] = [];
    for (const [part, points] of this.anchorPoints) {
      let best: THREE.Vector3 | null = null;
      let bestD = Infinity;
      for (const { group, local } of points) {
        group.localToWorld(v.copy(local));
        const d = v.distanceToSquared(this.camera.position);
        if (d < bestD) {
          bestD = d;
          best = (best ?? new THREE.Vector3()).copy(v);
        }
      }
      if (!best) continue;
      best.project(this.camera);
      const x = ((best.x + 1) / 2) * w;
      const y = ((1 - best.y) / 2) * h;
      const prev = this.anchors.get(part);
      const next = prev ? { x: prev.x + (x - prev.x) * k, y: prev.y + (y - prev.y) * k } : { x, y };
      this.anchors.set(part, next);
      out.push({ part, ...next });
    }
    v.copy(this.controls.target).setY(0.45).project(this.camera);
    this.onFrame(out, { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h });
  }

  setModel(file: CarModelFile | null): Promise<boolean> {
    const url = file?.url ?? null;
    if (url === this.modelUrl) return this.modelLoad;
    this.modelUrl = url;
    const request = ++this.modelRequest;
    this.modelLoad = (async () => {
      let next: CarModel;
      let loaded = false;
      try {
        next = file ? await loadCarModel(file) : buildCar();
        loaded = file !== null;
      } catch (err) {
        console.warn("Car model failed to load, using the procedural car", err);
        next = buildCar();
      }

      if (this.disposed || request !== this.modelRequest) {
        next.dispose();
        return false;
      }

      try {
        await this.renderer.compileAsync(next.root, this.camera, this.scene);
      } catch {
        
      }

      if (this.disposed || request !== this.modelRequest) {
        next.dispose();
        return false;
      }

      if (!loaded) this.modelUrl = null;
      this.scene.remove(this.car.root);
      this.car.dispose();
      this.mountCar(next);
      return loaded;
    })();
    return this.modelLoad;
  }

  setApart(apart: boolean) {
    if (apart === this.apart) return;
    this.apart = apart;
    const order = [...this.car.pieces].sort((a, b) => BUILD_ORDER.indexOf(a.part) - BUILD_ORDER.indexOf(b.part));
    if (apart) order.reverse();
    order.forEach((p, i) => {
      this.anim.set(p, { from: this.progress.get(p) ?? 0, to: apart ? 1 : 0, start: this.clock + i * STAGGER_S });
    });
    this.frame();
  }

  private focusOn(part: PartId | null) {
    this.focus = null;
    if (part && CORNER_PARTS.has(part)) {
      const v = new THREE.Vector3();
      let best: { group: THREE.Group; local: THREE.Vector3 } | null = null;
      let bestD = Infinity;
      for (const pt of this.anchorPoints.get(part) ?? []) {
        const d = pt.group.localToWorld(v.copy(pt.local)).distanceToSquared(this.camera.position);
        if (d < bestD) [bestD, best] = [d, pt];
      }
      if (best) this.focus = { points: [best], radius: 0.5 };
    } else if (part) {
      const list = this.partBounds.get(part) ?? [];
      if (list.length) this.focus = { points: list, radius: Math.max(...list.map((b) => b.radius)) };
    }
    this.camMoveUntil = this.clock + 1.6;
  }

  private frame() {
    this.camMoveUntil = this.clock + 1.6;
    this.camDist = this.apart ? Math.max(9, 4.6 + this.towerTop * 1.6) : 7.2;
    this.aimY = this.apart ? Math.max(AIM_Y_TOGETHER, this.towerTop * 0.45) : AIM_Y_TOGETHER;
  }

  private place(p: Piece, k: number) {
    const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
    p.group.position.lerpVectors(p.home, p.apart, e);
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.clock += dt;

    for (const [p, a] of this.anim) {
      const t = (this.clock - a.start) / FLY_S;
      if (t < 0) continue;
      const k = a.from + (a.to - a.from) * Math.min(1, t);
      this.progress.set(p, k);
      this.place(p, k);
      if (t >= 1) this.anim.delete(p);
    }

    if (this.clock < this.camMoveUntil) {
      const target = this.controls.target;
      const k = 1 - Math.exp(-dt / 0.35);
      const aim = new THREE.Vector3(0, this.aimY, 0);
      let want = this.camDist;
      if (this.focus) {
        aim.set(0, 0, 0);
        const v = new THREE.Vector3();
        for (const pt of this.focus.points) aim.add(pt.group.localToWorld(v.copy(pt.local)));
        aim.divideScalar(this.focus.points.length);
        want = THREE.MathUtils.clamp(this.focus.radius * 4.4, 2.2, 9);
      }
      const delta = aim.sub(target).multiplyScalar(k);
      target.add(delta);
      this.camera.position.add(delta);
      const offset = this.camera.position.clone().sub(target);
      offset.setLength(offset.length() + (want - offset.length()) * k);
      this.camera.position.copy(target).add(offset);
    }

    if (Math.abs(this.inset - this.insetTarget) > 0.5) {
      this.inset += (this.insetTarget - this.inset) * (1 - Math.exp(-dt / 0.3));
      this.applyInset();
    } else if (this.inset !== this.insetTarget) {
      this.inset = this.insetTarget;
      this.applyInset();
    }

    const k = 1 - Math.exp(-dt / 0.18);
    if (Math.abs(this.wing - this.wingTarget) > 1e-4) {
      this.wing += (this.wingTarget - this.wing) * k;
      this.car.setWingMode(this.wing);
    }
    if (this.streamlines) {
      const settings = { ...this.flow, load: 1 - this.wing };
      const key = `${settings.yawDeg}|${settings.load.toFixed(2)}`;
      if (key !== this.flowKey && now - this.flowBuiltAt > 120) {
        this.flowKey = key;
        this.flowBuiltAt = now;
        this.streamlines.rebuild(settings);
      }
      this.streamlines.update(dt, this.flow.kmh);
      const map = (this.road.material as THREE.MeshStandardMaterial).map;
      if (map) map.offset.x += dt * (this.flow.kmh / 3.6) * 0.06;
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    if (this.mode === "car") this.projectAnchors(dt);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener("pointermove", this.handleMove);
    el.removeEventListener("pointerleave", this.handleLeave);
    el.removeEventListener("click", this.handleClick);
    el.removeEventListener("pointerdown", this.stopAutoRotate);
    el.removeEventListener("wheel", this.stopGlide);
    this.controls.dispose();
    this.car.dispose();
    this.streamlines?.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
    el.remove();
  }
}

function surfaceBox(group: THREE.Object3D) {
  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  const v = new THREE.Vector3();
  group.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh) return;
    const mesh = o as THREE.Mesh;
    const pos = mesh.geometry.getAttribute("position");
    const index = mesh.geometry.getIndex();
    const count = index ? index.count : pos.count;
    const stride = Math.max(1, Math.floor(count / 4000));
    for (let i = 0; i < count; i += stride) {
      mesh.localToWorld(v.fromBufferAttribute(pos, index ? index.getX(i) : i));
      xs.push(v.x);
      ys.push(v.y);
      zs.push(v.z);
    }
  });
  const box = new THREE.Box3();
  if (!xs.length) return box;
  const range = (a: number[]) => {
    a.sort((p, q) => p - q);
    const cut = a.length > 50 ? Math.floor(a.length * 0.02) : 0;
    return [a[cut], a[a.length - 1 - cut]];
  };
  const [x0, x1] = range(xs);
  const [y0, y1] = range(ys);
  const [z0, z1] = range(zs);
  return box.set(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
}

function mean(points: THREE.Vector3[]) {
  const m = new THREE.Vector3();
  for (const p of points) m.add(p);
  return m.divideScalar(points.length);
}

function emptyCar(): CarModel {
  return {
    root: new THREE.Group(),
    pieces: [],
    meshes: [],
    setLivery: () => {},
    setXray: () => {},
    setHighlight: () => {},
    setWingMode: () => {},
    setCompound: () => {},
    dispose: () => {},
  };
}
