import logging
import bisect
import threading
import time
from datetime import datetime, timedelta, timezone
from typing import TYPE_CHECKING, Any, Dict, List, Optional, Tuple
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree
from app.services.lap_breakdown import GRID_STEP_M, MINISECTORS

logger = logging.getLogger(__name__)

if TYPE_CHECKING:
    from app.services.openf1_service import OpenF1Service

UNIT_M = 0.1
LINE_STEP = 10
INGEST_S = 0.5
META_S = 1.0
KEEP_MS = 10 * 60 * 1000
BACKFILL_S = 8 * 60
IDLE_S = 60
BACKWARDS_M = 30.0
FUSE_STEP_MS = 100.0
FUSE_SIGMA_S = 1.5
SMOOTH_SIGMA_S = 0.4
LIVE_LAG_S = 10.0
OFF_LINE = 60.0

HUD_FLAG = {
    "YELLOW": "Yellow",
    "DOUBLE YELLOW": "Yellow",
    "SC": "Safety car",
    "VSC": "VSC",
    "RED": "Red flag",
    "CHEQUERED": "Chequered",
}

def ms(dt: datetime) -> float:
    return dt.timestamp() * 1000

def iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3]

def parse(ts: str) -> datetime:
    return datetime.fromisoformat(ts.replace("Z", "+00:00")).astimezone(timezone.utc)

# One car's position and car data samples
class Car:
    def __init__(self) -> None:
        self.pos_t: List[float] = []
        self.pos_s: List[float] = []
        self.pos_xy: List[Tuple[float, float]] = []
        self.fused_t: Optional[np.ndarray] = None
        self.fused_s: Optional[np.ndarray] = None
        self.car: List[List[float]] = []
        self.laps: List[Dict[str, Any]] = []
        self.done_lap = -1

    def trim(self, horizon: float) -> None:
        cut = int(np.searchsorted(self.pos_t, horizon))
        if cut > 0:
            del self.pos_t[:cut], self.pos_s[:cut], self.pos_xy[:cut]

        cut = next((i for i, r in enumerate(self.car) if r[0] >= horizon), len(self.car))
        if cut > 0:
            del self.car[:cut]

# Turns an OpenF1 session into Simulation frames
class LiveEngine:
    def __init__(self, service: "OpenF1Service", session_key: int, replay_from: Optional[datetime], speed: float) -> None:
        self.service = service
        self.session_key = session_key
        info = service.get_rows("sessions", f"session_key={session_key}", ttl=600)[0]
        self.start = parse(info["date_start"])
        self.end = parse(info["date_end"])
        self.racing = info.get("session_type") == "Race"
        self.replay_from = replay_from
        self.speed = speed
        self.opened = time.time()
        self.final = replay_from is None and datetime.now(timezone.utc) > self.end + timedelta(minutes=30)
        self.cars: Dict[int, Car] = {}
        self.codes: Dict[int, str] = {}
        self.meta: Dict[str, Any] = {}
        self.meta_at = 0.0
        self.since: Optional[datetime] = None
        self.used = time.time()
        self.lock = threading.Lock()
        self.ready = threading.Event()
        self.build_line()
        threading.Thread(target=self.run, daemon=True).start()

    # ==================== Clock ====================
    # Session time being followed, before the viewer delay
    def clock(self) -> datetime:
        if self.replay_from is not None:
            return self.replay_from + timedelta(seconds=(time.time() - self.opened) * self.speed)

        if self.final:
            return self.end

        return datetime.now(timezone.utc)

    # ==================== Track Line ====================
    def build_line(self) -> None:
        track = self.service.track(self.session_key)
        pts = np.column_stack([track["center"]["x"], track["center"]["y"]]).astype(float)
        # Finer points on the same line the page draws
        closed = np.vstack([pts, pts[:1]])
        seg = np.hypot(*np.diff(closed, axis=0).T)
        cum = np.concatenate([[0.0], np.cumsum(seg)])
        dense = np.arange(0.0, cum[-1], LINE_STEP)
        self.line = np.column_stack([np.interp(dense, cum, closed[:, 0]), np.interp(dense, cum, closed[:, 1])])
        self.line_s = dense * UNIT_M
        self.tree = cKDTree(self.line)
        self.lap_m = float(cum[-1] * UNIT_M)
        self.grid = np.arange(0.0, self.lap_m, GRID_STEP_M)
        self.edges = np.linspace(0, len(self.grid) - 1, MINISECTORS + 1).astype(int)

    # Distance along the lap for each point
    def project(self, xy: np.ndarray) -> np.ndarray:
        _, idx = self.tree.query(xy)
        return self.line_s[idx]

    def point(self, s_m: float) -> Tuple[float, float]:
        s = (s_m % self.lap_m) / UNIT_M
        cum = self.line_s / UNIT_M
        return float(np.interp(s, cum, self.line[:, 0], period=cum[-1] + LINE_STEP)), float(
            np.interp(s, cum, self.line[:, 1], period=cum[-1] + LINE_STEP)
        )

    # ==================== Ingest ====================
    def series_rows(self, path: str, since: datetime, until: datetime) -> List[Dict[str, Any]]:
        return self.service.get_series(path, self.session_key, since, until)

    def official_lap(self, number: int, at: datetime) -> int:
        laps = [l for l in self.service.session_list("laps", self.session_key, 8) if l["driver_number"] == number]
        started = [l["lap_number"] for l in laps if l.get("date_start") and parse(l["date_start"]) <= at]
        return max(started, default=1)

    def ingest(self) -> None:
        # Data ends at now, in replays too
        until = self.clock()
        # Overlap the last read, OpenF1 rows can arrive late
        since = (self.since - timedelta(seconds=10)) if self.since else until - timedelta(seconds=20)
        if until <= since:
            return

        if self.replay_from is None and not self.final:
            self.service.live_feed(self.session_key, until)

        backfill = self.since is None
        if backfill:
            # First read backfills the last few laps
            since = until - timedelta(seconds=BACKFILL_S)

        def fetch(path: str) -> List[Dict[str, Any]]:
            if backfill:
                return self.service.get_rows(path, f"session_key={self.session_key}&date>={iso(since)}&date<{iso(until)}")
            return self.series_rows(path, since, until)

        locations = sorted((r for r in fetch("location") if r.get("x") is not None and (r["x"] or r["y"])), key=lambda r: r["date"])
        car_rows = sorted((r for r in fetch("car_data") if r.get("date")), key=lambda r: r["date"])
        self.since = until
        if not self.codes:
            self.codes = {n: (d.get("name_acronym") or str(n)) for n, d in self.service.drivers(self.session_key).items()}

        by_car: Dict[int, List[Dict[str, Any]]] = {}
        for r in locations:
            by_car.setdefault(r["driver_number"], []).append(r)

        with self.lock:
            for number, rows in by_car.items():
                car = self.cars.setdefault(number, Car())
                xy = np.array([[r["x"], r["y"]] for r in rows], dtype=float)
                laps_s = self.project(xy)
                for r, s_mod, (px, py) in zip(rows, laps_s, xy):
                    t = ms(parse(r["date"]))
                    if car.pos_t and t <= car.pos_t[-1]:
                        continue

                    if not car.pos_s:
                        lap = self.official_lap(number, parse(r["date"]))
                        s = (lap - 1) * self.lap_m + float(s_mod)
                    else:
                        prev = car.pos_s[-1]
                        base = round((prev - s_mod) / self.lap_m)
                        s = base * self.lap_m + float(s_mod)
                        if s < prev - BACKWARDS_M:
                            continue

                        s = max(s, prev)

                    car.pos_t.append(t)
                    car.pos_s.append(s)
                    car.pos_xy.append((float(px), float(py)))

            for r in car_rows:
                car = self.cars.setdefault(r["driver_number"], Car())
                t = ms(parse(r["date"]))
                if car.car and t <= car.car[-1][0]:
                    continue

                brake = r.get("brake") or 0
                car.car.append([t, r.get("speed") or 0, r.get("throttle") or 0, 100 if brake > 0 else 0, r.get("n_gear") or 0, r.get("rpm") or 0, r.get("drs") or 0])

            for number, car in self.cars.items():
                self.close_laps(number, car)
                car.trim(ms(until) - KEEP_MS)
                self.fuse(car)

    # Smooth distance over time on a 100 ms grid
    def fuse(self, car: Car) -> None:
        if len(car.pos_t) < 4:
            car.fused_t = car.fused_s = None
            return

        t = np.asarray(car.pos_t)
        grid = np.arange(t[0], t[-1] + 1, FUSE_STEP_MS)
        measured = np.interp(grid, t, np.asarray(car.pos_s))
        cd = np.asarray(car.car) if len(car.car) >= 4 else None
        if cd is not None and cd[0, 0] <= grid[0] + 5000 and cd[-1, 0] >= grid[-1] - 5000:
            speed = np.interp(grid, cd[:, 0], cd[:, 1]) / 3.6
            added = np.concatenate(([0.0], np.cumsum((speed[1:] + speed[:-1]) / 2 * FUSE_STEP_MS / 1000)))
            drift = gaussian_filter1d(measured - added, FUSE_SIGMA_S * 1000 / FUSE_STEP_MS, mode="nearest")
            fused = added + drift
        else:
            fused = gaussian_filter1d(measured, SMOOTH_SIGMA_S * 1000 / FUSE_STEP_MS, mode="nearest")

        car.fused_t, car.fused_s = grid, np.maximum.accumulate(fused)

    # ==================== Laps ====================
    # Take apart each finished lap
    def close_laps(self, number: int, car: Car) -> None:
        if len(car.pos_s) < 2:
            return

        current = int(car.pos_s[-1] // self.lap_m)
        first = int(car.pos_s[0] // self.lap_m)
        for k in range(max(car.done_lap + 1, first + 1), current):
            entry = self.lap_entry(car, k, complete=True)
            if entry:
                car.laps.append(entry)

            car.done_lap = k

    def lap_entry(self, car: Car, k: int, complete: bool) -> Optional[Dict[str, Any]]:
        s = np.asarray(car.pos_s)
        t = np.asarray(car.pos_t)
        lo, hi = k * self.lap_m, (k + 1) * self.lap_m
        if s[0] > lo:
            return None

        t0 = float(np.interp(lo, s, t))
        reached = min(float(s[-1]), hi) - lo
        targets = lo + self.grid
        at_ms = np.interp(targets, s, t)
        # Points the car hasn't reached yet
        at = np.where(self.grid <= reached, (at_ms - t0) / 1000, 1e9)
        end_ms = float(np.interp(hi, s, t)) if complete else None
        cd = np.asarray(car.car) if car.car else np.zeros((1, 7))

        def channel(i: int, step: bool) -> List[float]:
            if step:
                idx = np.clip(np.searchsorted(cd[:, 0], at_ms, side="right") - 1, 0, len(cd) - 1)
                values = cd[idx, i]
            else:
                values = np.interp(at_ms, cd[:, 0], cd[:, i])

            last = int(np.searchsorted(self.grid, reached, side="right"))
            if last < len(values) and last > 0:
                values[last:] = values[last - 1]

            return [round(float(v)) for v in values]

        start_t = (t0 - ms(self.start)) / 1000
        pits = self.service.session_list("pit", self.session_key, 8)
        pit = any(
            p.get("date") and t0 <= ms(parse(p["date"])) <= (end_ms or t0 + 3e5)
            for p in pits
            if p["driver_number"] == next((n for n, c in self.cars.items() if c is car), None)
        )
        minis = [round(float(at[self.edges[m + 1]] - at[self.edges[m]]), 3) for m in range(MINISECTORS)]
        return {
            "lap": k + 1,
            "start_t": round(start_t, 2),
            "end_t": round((end_ms - ms(self.start)) / 1000, 2) if end_ms else 1e9,
            "time_s": round((end_ms - t0) / 1000, 3) if end_ms else None,
            "pit": bool(pit),
            "minis": minis,
            "at": [round(float(v), 2) for v in at],
            "speed": channel(1, False),
            "throttle": channel(2, False),
            "brake": channel(3, True),
            "gear": channel(4, True),
        }

    # Completed laps across the field
    def lap_count(self) -> int:
        with self.lock:
            return sum(len(c.laps) for c in self.cars.values())

    # Lap in progress for one driver
    def current_lap(self, code: str) -> Optional[Dict[str, Any]]:
        self.used = time.time()
        number = next((n for n, c in self.codes.items() if c == code), None)
        with self.lock:
            car = self.cars.get(number) if number is not None else None
            if not car or not car.pos_s:
                return None

            return self.lap_entry(car, int(car.pos_s[-1] // self.lap_m), complete=False)

    # Completed laps for one driver and the field
    def lap_analysis(self, code: str) -> Dict[str, Any]:
        self.used = time.time()
        number = next((n for n, c in self.codes.items() if c == code), None)
        with self.lock:
            car = self.cars.get(number) if number is not None else None
            laps = list(car.laps) if car else []
            field = {
                self.codes.get(n, str(n)): [{"lap": l["lap"], "end_t": l["end_t"], "minis": l["minis"], "pit": l["pit"]} for l in c.laps]
                for n, c in self.cars.items()
            }

        return {
            "code": code,
            "abbrev": code,
            "lap_length_m": round(self.lap_m, 1),
            "grid": [round(float(v)) for v in self.grid],
            "edges": [int(e) for e in self.edges],
            "laps": laps,
            "field": field,
        }

    # ==================== Frames ====================
    def refresh_meta(self, at: datetime) -> None:
        # Timing, tyres and weather rebuilt once a second
        if time.time() - self.meta_at < META_S:
            return

        self.meta = self.service.frame(self.session_key, at)
        self.meta_at = time.time()

    # Positions and car data at the viewer's time
    def kinematics(self, delay_s: float) -> Dict[str, Any]:
        self.used = time.time()
        at = self.clock() - timedelta(seconds=delay_s)
        at_ms = ms(at)
        out: Dict[str, Any] = {}
        with self.lock:
            for number, car in self.cars.items():
                if len(car.pos_t) < 1:
                    continue

                if car.fused_t is not None:
                    s = float(np.interp(at_ms, car.fused_t, car.fused_s))
                else:
                    s = float(np.interp(at_ms, car.pos_t, car.pos_s))

                x, y = self.point(s)
                j = min(max(1, bisect.bisect_left(car.pos_t, at_ms)), len(car.pos_t) - 1)
                (ax, ay), (bx, by) = car.pos_xy[max(0, j - 1)], car.pos_xy[j]
                span = car.pos_t[j] - car.pos_t[max(0, j - 1)]
                f = min(1.0, max(0.0, (at_ms - car.pos_t[max(0, j - 1)]) / span)) if span > 0 else 1.0
                rx, ry = ax + (bx - ax) * f, ay + (by - ay) * f
                if np.hypot(rx - x, ry - y) > OFF_LINE:
                    x, y = rx, ry

                row: Dict[str, Any] = {"x": round(x, 1), "y": round(y, 1), "dist": round(s, 1), "lap": int(s // self.lap_m) + 1}
                if car.car:
                    cd = car.car
                    i = int(np.searchsorted([r[0] for r in cd[-200:]], at_ms)) + max(0, len(cd) - 200)
                    a, b = cd[max(0, i - 1)], cd[min(len(cd) - 1, i)]
                    f = 0.0 if b[0] == a[0] else min(1.0, max(0.0, (at_ms - a[0]) / (b[0] - a[0])))
                    row.update(
                        speed=round(a[1] + (b[1] - a[1]) * f, 1),
                        throttle=round(a[2] + (b[2] - a[2]) * f, 1),
                        brake=a[3],
                        gear=int(a[4]),
                        rpm=round(a[5] + (b[5] - a[5]) * f),
                        drs=int(a[6]),
                    )

                out[self.codes.get(number, str(number))] = row

        return {"t": round((at_ms - ms(self.start)) / 1000, 3), "drivers": out}

    # Timing, tyres and session state for the frame
    def meta_frame(self, delay_s: float) -> Dict[str, Any]:
        at = self.clock() - timedelta(seconds=delay_s)
        self.refresh_meta(at)
        meta = self.meta
        drivers: Dict[str, Any] = {}
        for code, d in (meta.get("drivers") or {}).items():
            row = {k: v for k, v in d.items() if k not in ("samples", "car_samples")}
            row["pitting"] = bool(d.get("in_pit"))
            row["out"] = False
            row["finished"] = False
            row["pit_stops"] = d.get("pit_count") or 0
            row["tyre"] = d.get("tyre")
            drivers[code] = row

        flag = str((meta.get("track_status") or {}).get("status") or "GREEN").upper()
        wx = dict(meta.get("weather") or {})
        wx["rain_state"] = "Wet" if wx.get("rainfall") else "Dry"
        best = [(d.get("best_lap_s"), c, d.get("best_lap_n")) for c, d in drivers.items() if d.get("best_lap_s")]
        fastest = min(best, default=None)
        return {
            "lap": meta.get("lap"),
            "racing": self.racing,
            "drivers": drivers,
            "weather": wx,
            "track_status": {"status": flag, "message": HUD_FLAG.get(flag, "AllClear")},
            "fastest_lap": {"abbrev": fastest[1], "time_seconds": fastest[0], "lap": fastest[2]} if fastest else None,
            "race_control": meta.get("race_control") or [],
            "pits": meta.get("pits") or [],
        }

    # ==================== Run ====================
    def run(self) -> None:
        try:
            while time.time() - self.used < IDLE_S:
                started = time.time()
                try:
                    self.ingest()
                    self.ready.set()
                except Exception as exc:
                    logger.warning(f"Live engine {self.session_key}: {exc}")

                time.sleep(max(0.1, INGEST_S - (time.time() - started)))

        finally:
            self.ready.set()
            self.service.engines.pop((self.session_key, self.replay_from, self.speed), None)
