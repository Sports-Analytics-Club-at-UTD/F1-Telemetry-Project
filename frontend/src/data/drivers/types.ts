export type Series = "f1" | "f1academy";

export type Stat = { label: string; value: string; note?: string };

export interface Driver {
  id: string;
  photoId: string;
  number: number;
  name: string;
  short: string;
  team: string;
  nationality: string;
  flag: string;
  color: string;
  bio: string;
  /* ==================== 2026 Season ==================== */
  season: Stat[];
  standing: number;
  points: number;
  results: { round: string; name: string; points: number | null }[];
  /* ==================== Career ==================== */
  career: Stat[];
  /* ==================== F1 Only ==================== */
  moment?: { caption: string; year: string };
  eloRating?: number;
  /* ==================== F1 Academy Only ==================== */
  backer?: string;
}
