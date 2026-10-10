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
  stats: { label: string; value: string }[];
  moment: { caption: string; year: string };
  eloRating: number;
}
