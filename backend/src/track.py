from typing import Dict, List, Tuple
import numpy as np
import pandas as pd
from scipy.ndimage import gaussian_filter1d, uniform_filter1d

TRACK_WIDTH = 220.0

def clean_lap_xy(x: np.ndarray, y: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
    x = np.asarray(x, dtype=float).ravel()
    y = np.asarray(y, dtype=float).ravel()
    keep = np.isfinite(x) & np.isfinite(y) & ~((x == 0.0) & (y == 0.0))
    x, y = x[keep], y[keep]
    if len(x) < 4:
        return x, y

    step = np.hypot(np.diff(x), np.diff(y))
    med = float(np.median(step)) or 1.0
    cuts = np.where(step > med * 25)[0] + 1
    pieces = np.split(np.arange(len(x)), cuts)
    min_len = max(8, int(len(x) * 0.05))
    kept = [p for p in pieces if len(p) >= min_len]
    if not kept:
        return x, y
    if len(pieces) > 1:
        trim = max(1, int(len(x) * 0.008))
        kept = [p[trim if p[0] > 0 else 0 : len(p) - (trim if p[-1] < len(x) - 1 else 0)] for p in kept]
        kept = [p for p in kept if len(p) >= min_len]
    idx = np.concatenate(kept)
    return x[idx], y[idx]

def resample_closed_xy(x: np.ndarray, y: np.ndarray, spacing: float = 5.0, max_pts: int = 9000) -> Tuple[np.ndarray, np.ndarray]:
    seg = np.hypot(np.diff(x), np.diff(y))
    s = np.concatenate(([0.0], np.cumsum(seg)))
    total = float(s[-1] + np.hypot(x[0] - x[-1], y[0] - y[-1]))
    n = int(np.clip(total / spacing, 400, max_pts))
    t = np.linspace(0.0, total, n, endpoint=False)
    xs = np.concatenate((x, [x[0]]))
    ys = np.concatenate((y, [y[0]]))
    ss = np.concatenate((s, [total]))
    return np.interp(t, ss, xs), np.interp(t, ss, ys)

def build_track_lines(x: np.ndarray, y: np.ndarray, width: float = TRACK_WIDTH):
    x, y = clean_lap_xy(x, y)
    if len(x) < 4:
        return None
    x, y = resample_closed_xy(x, y)
    spacing = float(np.mean(np.hypot(np.diff(x), np.diff(y)))) or 1.0

    sigma = max(1.0, 30.0 / spacing)
    x = gaussian_filter1d(x, sigma, mode="wrap")
    y = gaussian_filter1d(y, sigma, mode="wrap")

    dx = np.gradient(np.concatenate((x[-2:], x, x[:2])))[2:-2]
    dy = np.gradient(np.concatenate((y[-2:], y, y[:2])))[2:-2]
    ddx = np.gradient(np.concatenate((dx[-2:], dx, dx[:2])))[2:-2]
    ddy = np.gradient(np.concatenate((dy[-2:], dy, dy[:2])))[2:-2]
    speed = np.hypot(dx, dy)
    speed[speed == 0] = 1.0
    nx, ny = -dy / speed, dx / speed

    curv = (dx * ddy - dy * ddx) / speed**3
    curv = gaussian_filter1d(curv, max(1.0, 40.0 / spacing), mode="wrap")
    half = width / 2
    with np.errstate(divide="ignore"):
        radius = np.where(np.abs(curv) > 1e-9, 0.85 / np.abs(curv), np.inf)
    left = np.where(curv > 0, np.minimum(half, radius), half)
    right = np.where(curv < 0, np.minimum(half, radius), half)

    x_inner, y_inner = x + nx * left, y + ny * left
    x_outer, y_outer = x - nx * right, y - ny * right
    return x, y, x_inner, y_inner, x_outer, y_outer

def smooth_closed_xy(x: np.ndarray, y: np.ndarray, size: int) -> Tuple[np.ndarray, np.ndarray]:
    n = len(x)
    if n < 3 or size < 3:
        return x, y
    
    k = int(size) | 1
    k = min(k, n if (n % 2 == 1) else n - 1)
    if k < 3:
        return x, y
    
    return (
        uniform_filter1d(np.asarray(x, dtype=float), size=k, mode="wrap"),
        uniform_filter1d(np.asarray(y, dtype=float), size=k, mode="wrap"),
    )

class TrackMixin:
    def build_track(self) -> None:
        try:
            from scipy.spatial import cKDTree
            if self.x_ref is None or self.y_ref is None:
                self._track_ref_tree = None
                self._ref_arc_lengths = None
                self._ref_total_length = 0.0
                return
            
            xr = np.asarray(self.x_ref, dtype=float).ravel()
            yr = np.asarray(self.y_ref, dtype=float).ravel()
            if len(xr) < 3:
                self._track_ref_tree = None
                self._ref_arc_lengths = None
                self._ref_total_length = 0.0
                return
            
            self._track_ref_tree = cKDTree(np.column_stack((xr, yr)))
            seg = np.hypot(np.diff(xr), np.diff(yr))
            self._ref_arc_lengths = np.concatenate(([0.0], np.cumsum(seg)))
            self._ref_total_length = float(self._ref_arc_lengths[-1]) if len(self._ref_arc_lengths) else 0.0
        except Exception:
            self._track_ref_tree = None
            self._ref_arc_lengths = None
            self._ref_total_length = 0.0

    def calculate_rotation(self, telemetry) -> float:
        if len(telemetry) == 0:
            return 0.0

        x_coords = telemetry['X'].values
        y_coords = telemetry['Y'].values

        dx = x_coords[-1] - x_coords[0]
        dy = y_coords[-1] - y_coords[0]
        angle = np.degrees(np.arctan2(dy, dx))

        return angle

    def calculate_bounds(self, driver_telemetry: Dict) -> Dict:
        all_x, all_y = [], []

        for tel in driver_telemetry.values():
            all_x.extend(tel['X'].values)
            all_y.extend(tel['Y'].values)

        return {
            "min_x": float(np.min(all_x)),
            "max_x": float(np.max(all_x)),
            "min_y": float(np.min(all_y)),
            "max_y": float(np.max(all_y))
        }

    def extract_track_geometry(self, example_lap):
        try:
            tel = example_lap.get_telemetry()

            if tel is None or len(tel) == 0:
                print("No telemetry data for track geometry")
                return None, None, None, None, None, None, None, []

            x_ref = np.asarray(tel["X"].values, dtype=float)
            y_ref = np.asarray(tel["Y"].values, dtype=float)
            if len(x_ref) < 4:
                print("Not enough points for track geometry")
                return None, None, None, None, None, None, None, []

            sector_splits: List[float] = []
            try:
                if "Time" in tel.columns and "Distance" in tel.columns:
                    time_s = tel["Time"].dt.total_seconds().to_numpy(dtype=float)
                    dist_v = tel["Distance"].to_numpy(dtype=float)
                    if len(time_s) > 0 and len(dist_v) > 0:
                        lap_dist = float(np.nanmax(dist_v))
                        s1 = example_lap.get("Sector1Time")
                        s2 = example_lap.get("Sector2Time")
                        if lap_dist > 0 and s1 is not None and pd.notna(s1):
                            s1_end = float(s1.total_seconds() if hasattr(s1, "total_seconds") else pd.Timedelta(s1).total_seconds())
                            i1 = int(np.searchsorted(time_s, s1_end, side="left"))
                            i1 = int(np.clip(i1, 0, len(dist_v) - 1))
                            f1 = float(np.clip(dist_v[i1] / lap_dist, 0.0, 1.0))
                            if 0.0 < f1 < 1.0:
                                sector_splits.append(f1)
                        
                        if lap_dist > 0 and s1 is not None and pd.notna(s1) and s2 is not None and pd.notna(s2):
                            s1s = float(s1.total_seconds() if hasattr(s1, "total_seconds") else pd.Timedelta(s1).total_seconds())
                            s2s = float(s2.total_seconds() if hasattr(s2, "total_seconds") else pd.Timedelta(s2).total_seconds())
                            s2_end = s1s + s2s
                            i2 = int(np.searchsorted(time_s, s2_end, side="left"))
                            i2 = int(np.clip(i2, 0, len(dist_v) - 1))
                            f2 = float(np.clip(dist_v[i2] / lap_dist, 0.0, 1.0))
                            if 0.0 < f2 < 1.0:
                                sector_splits.append(f2)
                
                sector_splits = sorted(set(sector_splits))
                if len(sector_splits) > 2:
                    sector_splits = sector_splits[:2]
            except Exception:
                sector_splits = []

            lines = build_track_lines(x_ref, y_ref, TRACK_WIDTH)
            if lines is None:
                print("Not enough clean points for track geometry")
                return None, None, None, None, None, None, None, []
            x_ref, y_ref, x_inner, y_inner, x_outer, y_outer = lines
            self.track_corridor_width_m = TRACK_WIDTH

            drs_zones = []
            if hasattr(self.session, 'drs_zones') and self.session.drs_zones:
                for zone in self.session.drs_zones:
                    drs_zones.append({
                        "start": float(zone['Start']),
                        "end": float(zone['End'])
                    })

            return x_ref, y_ref, x_inner, y_inner, x_outer, y_outer, drs_zones, sector_splits

        except Exception as e:
            print(f"Error extracting track geometry: {e}")
            return None, None, None, None, None, None, None, []
