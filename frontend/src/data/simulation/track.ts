/* ==================== Track Colors ==================== */
export const SECTOR_LINE_COLORS: readonly [string, string, string] = ["#D82B0D", "#c8c8cf", "#7C989E"];
export const ASPHALT = "#2b2c34";
export const PIT_ASPHALT = "#25262d";
export const TRACK_WALL = "#121318";
export const TRACK_EDGE = "rgba(245, 245, 243, 0.78)";
export const KERB_RED = "#D82B0D";
export const KERB_WHITE = "#f5f5f3";

/* ==================== Track Geometry ==================== */
// A real track is 12 to 15 m wide, true width keeps close stretches apart
export const ROAD_WIDTH_DM = 150;
export const ROAD_MIN_PX = 7;
export const ROAD_MAX_PX = 18;
export const KERB_WINDOW_DM = 400;
export const KERB_TURN_RAD = 0.5;

/* ==================== Scenery ==================== */
export const GRASS = "#0e1912";
export const RUNOFF = "#1d1f25";
export const GRAVEL = "#383124";
export const BARRIER = "#6c6e76";
export const PIT_WALL = "#9a9ca5";
export const GARAGE = "#15161c";
export const RUBBER = "#24252c";
// Grass, gravel and barriers fade in from this zoom over SCENERY_FADE_ZOOM
export const SCENERY_FROM_ZOOM = 1.3;
export const SCENERY_FADE_ZOOM = 1.5;
// Widths as multiples of the road's width
export const GRASS_W = 4.6;
export const RUNOFF_W = 0.6;
export const GRAVEL_W = 1;
export const BARRIER_AT = 2.15;
export const KERB_W = 0.14;
export const RUBBER_W = 0.32;
// Grid boxes at the cars' scale, staggered 8 m apart
export const GRID_SLOTS = 20;
export const GRID_PITCH_DM = 80 * 1.5;
export const GRID_FIRST_DM = 60;
// Track pieces this many centre points long, so a close up only draws what is on screen
export const CHUNK_PTS = 16;

/* ==================== Camera ==================== */
export const TILT = 0.62;
export const SLAB_DEPTH_PX = 7;
export const FOLLOW_ZOOM = 3.2;
export const FOLLOW_ROAD_PX = 110;

/* ==================== Cars ==================== */
export const CAR_LENGTH_DM = 56;
// Cars are drawn this much larger than life, in step with the widened road
export const CAR_SCALE = 1.5;
export const CAR_MIN_PX = 19;
export const CAR_MAX_PX = 72;
export const CAR_EASE_S = 0.09;
export const CAR_SNAP_DM = 600;
// Live playback delay behind the newest frame and how many frames are kept
export const PLAYBACK_DELAY_S = 0.2;
export const PLAYBACK_FRAMES = 50;

/* ==================== Lanes ==================== */
export const LANE_PAIR_DM = 70;
export const LANE_RELEASE_DM = 110;
export const LANE_EASE_S = 0.45;
export const LANE_TURN_SCAN_DM = 15000;
export const GRID_HOLD_M = 150;
