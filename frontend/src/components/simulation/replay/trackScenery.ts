import {
  BARRIER_AT,
  CHUNK_PTS,
  GRASS_W,
  GRAVEL_W,
  GRID_FIRST_DM,
  GRID_PITCH_DM,
  GRID_SLOTS,
  KERB_W,
  RUNOFF_W,
} from "@/data/simulation/track";
import { offsetPath, pointAt, type Line, type Pt, type TrackGeometry } from "./trackGeometry";

export type Box = { minX: number; minY: number; maxX: number; maxY: number };
type Piece = { box: Box; road: Path2D; barrier: Path2D };
type Corner = { box: Box; runoff: Path2D; gravel: Path2D; tecpro: Path2D; kerbs: Path2D };

export type Scenery = { pieces: Piece[]; corners: Corner[]; grid: Path2D };

export const overlaps = (a: Box, b: Box) =>
  a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY;

// Box around a wrapping run of centre points, grown by pad
function boxOf(pts: Pt[], from: number, to: number, pad: number): Box {
  const n = pts.length;
  const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (let k = from; k <= to; k++) {
    const p = pts[((k % n) + n) % n];
    box.minX = Math.min(box.minX, p.x - pad);
    box.minY = Math.min(box.minY, p.y - pad);
    box.maxX = Math.max(box.maxX, p.x + pad);
    box.maxY = Math.max(box.maxY, p.y + pad);
  }
  return box;
}

/* ==================== Build Scenery ==================== */
// Run off, gravel, barriers, kerbs and grid boxes around the road
export function buildScenery(g: TrackGeometry, line: Line, road: number, poleSide: number): Scenery {
  const { centre, normals } = g;
  const n = centre.length;
  const half = road / 2;
  const pad = road * Math.max(GRASS_W / 2, BARRIER_AT) + road;

  const pieces: Piece[] = [];
  for (let a = 0; a < n; a += CHUNK_PTS) {
    const b = Math.min(a + CHUNK_PTS, n);
    // Barriers keep their distance except inside tight bends
    const barrier = offsetPath(centre, normals, (i) => Math.min(BARRIER_AT * road, g.room[i][0]), a, b);
    barrier.addPath(offsetPath(centre, normals, (i) => -Math.min(BARRIER_AT * road, g.room[i][1]), a, b));
    pieces.push({ box: boxOf(centre, a, b, pad), road: offsetPath(centre, normals, 0, a, b), barrier });
  }

  const reach = Math.max(2, Math.round(n * 0.012));
  const corners = g.kerbs.map(([a, b], k): Corner => {
    // Cars run wide on the outside, and furthest on the exit
    const out = -g.kerbSides[k];
    const kerb = half + (KERB_W * road) / 2;
    const kerbs = offsetPath(centre, normals, kerb, a, b);
    kerbs.addPath(offsetPath(centre, normals, -kerb, a, b));
    return {
      box: boxOf(centre, a - reach, b + reach * 2, pad),
      runoff: offsetPath(centre, normals, out * (half + (RUNOFF_W * road) / 2), a - reach, b + reach * 2),
      gravel: offsetPath(centre, normals, out * (half + RUNOFF_W * road + (GRAVEL_W * road) / 2), a, b + reach),
      tecpro: offsetPath(centre, normals, out * BARRIER_AT * road, a, b + reach),
      kerbs,
    };
  });

  // Each box is a bar across the slot front with two short legs back
  const grid = new Path2D();
  const slotW = road * 0.36;
  const leg = GRID_PITCH_DM * 0.35;
  for (let k = 0; k < GRID_SLOTS; k++) {
    const p = pointAt(line, -(GRID_FIRST_DM + k * GRID_PITCH_DM));
    const side = (k % 2 === 0 ? poleSide : -poleSide) * road * 0.25;
    const nx = -p.hy;
    const ny = p.hx;
    const cx = p.x + nx * side;
    const cy = p.y + ny * side;
    const l = { x: cx + (nx * slotW) / 2, y: cy + (ny * slotW) / 2 };
    const r = { x: cx - (nx * slotW) / 2, y: cy - (ny * slotW) / 2 };
    grid.moveTo(l.x - p.hx * leg, l.y - p.hy * leg);
    grid.lineTo(l.x, l.y);
    grid.lineTo(r.x, r.y);
    grid.lineTo(r.x - p.hx * leg, r.y - p.hy * leg);
  }

  return { pieces, corners, grid };
}
