
export const RED = "#D82B0D";
export const STEEL = "#7C989E";
export const SLATE = "#748386";
export const EGG_HEX = "#F0EBD8";
export const LAVENDER = "#9FA0C3";
export const GOLD = "#E8B84B";
export const GREEN = "#22c55e";
export const AMBER = "#f59e0b";
export const DANGER = "#ef4444";

/* ==================== Theme Vars ==================== */
export const t = {
  red: "var(--color-red)",
  steel: "var(--color-steel)",
  slate: "var(--color-slate)",
  egg: "var(--color-egg)",
  lav: "var(--color-lav)",
  gold: "var(--color-gold)",
  green: "var(--color-green)",
  amber: "var(--color-amber)",
  danger: "var(--color-danger)",
  deep: "var(--color-deep)",
  ink: "var(--color-deep)",
  base: "var(--color-base)",
  muted: "var(--color-wash)",
  panel: "var(--color-panel)",
  card: "var(--color-card)",
  surface: "var(--color-surface)",
  wash: "var(--color-wash)",
  steel05: "var(--color-steel-05)",
  steel08: "var(--color-steel-08)",
  steel12: "var(--color-steel-12)",
  steel15: "var(--color-steel-15)",
  steel20: "var(--color-steel-20)",
  steel25: "var(--color-steel-25)",
  steel35: "var(--color-steel-35)",
  red06: "var(--color-red-06)",
  red10: "var(--color-red-10)",
  red15: "var(--color-red-15)",
  red25: "var(--color-red-25)",
  red35: "var(--color-red-35)",
  red45: "var(--color-red-45)",
  red60: "var(--color-red-60)",
  lav08: "var(--color-lav-08)",
  lav20: "var(--color-lav-20)",
  lav50: "var(--color-lav-50)",
  lav60: "var(--color-lav-60)",
  egg06: "var(--color-egg-06)",
  egg20: "var(--color-egg-20)",
  egg25: "var(--color-egg-25)",
  wash40: "var(--color-wash-40)",
  wash45: "var(--color-wash-45)",
  wash50: "var(--color-wash-50)",
  wash65: "var(--color-wash-65)",
  card80: "var(--color-card-80)",
  card95: "var(--color-card-95)",
  surface80: "var(--color-surface-80)",
} as const;

/* ==================== Page Wrapper ==================== */
export const PAGE = "bg-deep min-h-screen";

/* ==================== Fit Page ==================== */
export const FIT_PAGE = "bg-deep flex h-[calc(100dvh-64px)] min-h-[820px] flex-col [&>header]:shrink-0";
export const FIT_INNER = "flex min-h-0 flex-1 flex-col pt-7 px-[52px] pb-10";

/* ==================== Inner Content Area ==================== */
export const INNER = "pt-7 px-[52px] pb-10 flex flex-col gap-5";

/* ==================== Page Header Banner ==================== */
export const PAGE_HEADER = "relative overflow-hidden py-8 px-[52px] tire-texture-dark border-b border-steel-20";

/* ==================== Panel ==================== */
export const PANEL = "relative bg-panel rounded-xl p-6 border border-steel-15 carbon-hex";

/* ==================== Card ==================== */
export const CARD = "relative bg-card rounded-xl p-5 border border-steel-12 carbon-hex";

/* ==================== Sub Card ==================== */
export const SUB_CARD = "bg-surface rounded-lg p-4 border border-steel-15 carbon-hex";

/* ==================== Race Replay ==================== */
export const REPLAY_CHROME = "relative overflow-hidden rounded-xl border border-steel-15 bg-panel carbon-hex";

export const REPLAY_INNER_TILE = "flex min-h-0 flex-col justify-center gap-0.5 rounded-lg border border-steel-12 bg-card px-2.5 py-2";

export const SIMULATION_SESSION_SURFACE = "relative rounded-xl border border-steel-12 bg-card p-6 carbon-hex";

/* ==================== Border Overlay ==================== */
export const BORDER = "absolute inset-0 border border-steel-20 rounded-[inherit] pointer-events-none";

/* ==================== Red Border ==================== */
export const BORDER_RED = "absolute inset-0 border border-red-45 rounded-[inherit] pointer-events-none";

/* ==================== Typography ==================== */
export const H1 = "font-zen-dots text-[32px] text-white font-normal mb-1";
export const H2 = "font-zen-dots text-lg text-white font-normal";
export const H3 = "font-zen-dots text-sm text-white font-normal";
export const SUBTITLE = "font-alumni-sans text-[17px] text-lav";
export const META = "font-alumni-sans text-[13px] text-lav";
export const BODY = "font-alumni-sans text-[17px] text-lav leading-relaxed";
export const BODY_SM = "font-alumni-sans text-[15px] text-lav leading-relaxed";
export const FINE = "font-alumni-sans text-[11px] text-lav";
export const NUM_LG = "font-alumni-sans-inline text-[52px] leading-none";
export const NUM_MD = "font-alumni-sans-inline text-[36px] leading-none";
export const EGG = "font-alumni-sans text-egg";

/* ==================== Detail Panels ==================== */
export const MONO_LABEL = "font-plex-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-mute";
export const PANEL_COPY = "font-chakra-petch text-[15px] leading-[1.65] text-[#c8c8cf]";
