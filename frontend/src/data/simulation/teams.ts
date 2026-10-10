/* ==================== Team Logos ==================== */
export const TEAM_LOGO_SLUG: Record<string, string> = {
  "oracle red bull racing": "redbull",
  "red bull racing": "redbull",
  mercedes: "mercedes",
  ferrari: "ferrari",
  mclaren: "mclaren",
  "aston martin": "astonmartin",
  alpine: "alpine",
  williams: "williams",
  "haas f1 team": "haas",
  "moneygram haas f1 team": "haas",
  rb: "racingbulls",
  "visa cash app rb": "racingbulls",
  "racing bulls": "racingbulls",
  sauber: "audi",
  "stake f1 team kick sauber": "audi",
  "kick sauber": "audi",
  audi: "audi",
  cadillac: "cadillac",
};

/* ==================== Team Colors ==================== */
export const TEAM_COLOR_BG: Record<string, string> = {
  "oracle red bull racing": "#0038c2",
  "red bull racing": "#142948",
  mercedes: "#067e6a",
  ferrari: "#DC0000",
  mclaren: "#804000",
  "aston martin": "#0f4331",
  alpine: "#004e70",
  williams: "#082145",
  "haas f1 team": "#667175",
  "moneygram haas f1 team": "#B6BABD",
  rb: "#6692FF",
  "visa cash app rb": "#6692FF",
  "racing bulls": "#6692FF",
  sauber: "#BB0A21",
  "stake f1 team kick sauber": "#BB0A21",
  "kick sauber": "#BB0A21",
  audi: "#BB0A21",
  cadillac: "#58585b",
};

/* ==================== Team Logo Slug ==================== */
export function teamLogoSlug(team: string): string | null {
  const k = team.trim().toLowerCase();
  return TEAM_LOGO_SLUG[k] ?? null;
}

/* ==================== Team Color Bg ==================== */
export function teamColorBg(team: string): string {
  return TEAM_COLOR_BG[team.trim().toLowerCase()] ?? "#1c1c1e";
}
