import * as THREE from "three";

/* ==================== Surface Textures ==================== */
export type SurfaceTextures = {
  weave: THREE.Texture;
  weaveBump: THREE.Texture;
  kevlar: THREE.Texture;
  brushed: THREE.Texture;
  foil: THREE.Texture;
  braid: THREE.Texture;
};

let cache: SurfaceTextures | null = null;

export function surfaceTextures(): SurfaceTextures {
  if (cache) return cache;
  cache = {
    weave: canvasTexture(256, (g, s) => twill(g, s, "#060709", "#26282e"), true),
    weaveBump: canvasTexture(256, (g, s) => twill(g, s, "#303030", "#d0d0d0"), false),
    kevlar: canvasTexture(256, (g, s) => twill(g, s, "#4a3a17", "#a8883f"), true),
    brushed: canvasTexture(256, brushed, false),
    foil: canvasTexture(256, crinkle, true),
    braid: canvasTexture(128, braid, true),
  };
  return cache;
}

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, size: number) => void, colour: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d")!, size);
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function twill(g: CanvasRenderingContext2D, size: number, dark: string, light: string) {
  const n = 8;
  const c = size / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const across = (((i - j) % 4) + 4) % 4 < 2;
      const x = i * c;
      const y = j * c;
      const grad = across ? g.createLinearGradient(x, y, x, y + c) : g.createLinearGradient(x, y, x + c, y);
      grad.addColorStop(0, dark);
      grad.addColorStop(0.5, light);
      grad.addColorStop(1, dark);
      g.fillStyle = grad;
      g.fillRect(x, y, c, c);
      g.strokeStyle = "rgba(0,0,0,0.18)";
      g.lineWidth = 1;
      for (let k = 1; k < 6; k++) {
        g.beginPath();
        if (across) {
          g.moveTo(x, y + (k * c) / 6);
          g.lineTo(x + c, y + (k * c) / 6);
        } else {
          g.moveTo(x + (k * c) / 6, y);
          g.lineTo(x + (k * c) / 6, y + c);
        }
        g.stroke();
      }
    }
  }
}

function brushed(g: CanvasRenderingContext2D, size: number) {
  g.fillStyle = "#707070";
  g.fillRect(0, 0, size, size);
  const rand = seeded(7);
  for (let i = 0; i < 2600; i++) {
    const v = rand() < 0.5 ? 255 : 0;
    g.strokeStyle = `rgba(${v},${v},${v},${0.05 + rand() * 0.08})`;
    g.lineWidth = 0.5 + rand();
    const y = rand() * size;
    const x = rand() * size;
    const len = 20 + rand() * 160;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + len, y);
    g.stroke();
    if (x + len > size) {
      g.beginPath();
      g.moveTo(x - size, y);
      g.lineTo(x + len - size, y);
      g.stroke();
    }
  }
}

function crinkle(g: CanvasRenderingContext2D, size: number) {
  g.fillStyle = "#d8d8d8";
  g.fillRect(0, 0, size, size);
  const rand = seeded(3);
  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 16;
    const v = Math.round(150 + rand() * 105);
    g.fillStyle = `rgba(${v},${v},${v},0.55)`;
    g.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = rand() * Math.PI * 2;
      g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
  }
}

function braid(g: CanvasRenderingContext2D, size: number) {
  g.fillStyle = "#26272b";
  g.fillRect(0, 0, size, size);
  const step = size / 8;
  g.lineCap = "round";
  for (const dir of [1, -1]) {
    for (let k = -8; k < 16; k++) {
      for (let s = 0; s < 3; s++) {
        g.strokeStyle = s === 1 ? "#e4e6ea" : "#9a9da4";
        g.lineWidth = s === 1 ? 2.4 : 1.4;
        const off = k * step + (s - 1) * 3;
        g.beginPath();
        if (dir === 1) {
          g.moveTo(off, 0);
          g.lineTo(off + size, size);
        } else {
          g.moveTo(off + size, 0);
          g.lineTo(off, size);
        }
        g.stroke();
      }
    }
  }
}

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function projectUV(g: THREE.BufferGeometry, scale = 22) {
  const pos = g.getAttribute("position");
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  const nor = g.getAttribute("normal");
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nor.getX(i));
    const ay = Math.abs(nor.getY(i));
    const az = Math.abs(nor.getZ(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const [u, v] = ax >= ay && ax >= az ? [z, y] : ay >= az ? [x, z] : [x, y];
    uv[i * 2] = u * scale;
    uv[i * 2 + 1] = v * scale;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}
