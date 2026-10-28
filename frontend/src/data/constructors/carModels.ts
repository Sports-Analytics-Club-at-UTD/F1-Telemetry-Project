/* ==================== Car Models ==================== */
export type CarModelFile = { url: string; credit?: string; source?: string; flip?: boolean; yawDeg?: number };

export const INTERIOR_CREDIT = "Interior from F1 2022 Generic by TheoDevF12 · CC BY 4.0";

export const CAR_MODELS: Record<string, CarModelFile> = {
  Mercedes: {
    url: "/models/mercedes.glb",
    credit: `2026 Mercedes W17`,
    source: "https://sketchfab.com/3d-models/b806f1e70aa343219e7158169549b97b",
  },
  Ferrari: {
    url: "/models/ferrari.glb",
    credit: `2026 Ferrari SF-26`,
    source: "https://sketchfab.com/3d-models/e5ca6cecdc42449283f4bed27360f2a7",
  },
  McLaren: {
    url: "/models/mclaren.glb",
    credit: `2026 McLaren MCL40`,
    source: "https://sketchfab.com/3d-models/96214ad5624f42a0861f77008f8d29e7",
  },
  "Red Bull Racing": {
    url: "/models/redbull.glb",
    credit: `2026 Redbull RB22`,
    source: "https://sketchfab.com/3d-models/0a3d24a58e0549d591a5a48c22eec383",
  },
  "Aston Martin": {
    url: "/models/astonmartin.glb",
    credit: `2026 Aston Martin AMR26`,
    source: "https://sketchfab.com/3d-models/a50d1c7bc086455c9412470d93fc3fc7",
  },
  Williams: {
    url: "/models/williams.glb",
    credit: `2026 Williams FW48`,
    source: "https://sketchfab.com/3d-models/4efa51e6d64a4192a83418f1b715c671",
  },
  "Haas F1 Team": {
    url: "/models/haas.glb",
    credit: `2026 Haas VF-26`,
    source: "https://sketchfab.com/3d-models/1f41e03886724bc6acd16c92402989bc",
  },
  Audi: {
    url: "/models/audi.glb",
    credit: `2026 Audi R26`,
    source: "https://sketchfab.com/3d-models/32bf228264b047669b100b0f1b8769ac",
  },
  Cadillac: {
    url: "/models/cadillac.glb",
    credit: `2026 Cadillac MAC-26`,
    source: "https://sketchfab.com/3d-models/95bcd37aa7c649779efc33b90b6c023e",
  },
};
