import logging
import json
import os
import threading
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple
import httpx
import numpy as np
from app.services.openf1_stream import OpenF1Stream
from paths import FASTF1_CACHE_DIR, RACE_CACHE_DIR

logger = logging.getLogger(__name__)

BASE_URL = "https://api.openf1.org"
MIN_GAP_S = 0.35
CHUNK_S = 30
CORRIDOR_WIDTH = 220
# Pit lane tracing in tenths of a metre
PIT_SPLIT = 60
PIT_JOIN = 20
PIT_MIN_LENGTH = 1500
PIT_STEP = 20
# Centre line resampled every 2 m
TRACK_STEP = 20
TRACK_NOISE = 8

# Live feed, one background poller per running session
FEED_CYCLE_S = 4.0
FEED_KEEP_S = 40
FEED_IDLE_S = 90
FEED_SERIES = ("location", "car_data")
FEED_LISTS = ("position", "intervals", "laps", "stints", "race_control", "pit", "weather")
# Lists that only fetch new rows
FEED_INCREMENTAL = ("position", "intervals", "race_control", "pit", "weather")
FEED_ROTATION = ("position", "intervals", "laps", "race_control", "position", "intervals", "stints", "pit", "weather")
# Rows that change in place are matched on these
FEED_ROW_KEY = {"laps": ("driver_number", "lap_number"), "stints": ("driver_number", "stint_number")}
# Laps and stints read again while streaming
FEED_REPAIR_S = 60

# Smooth a coarse lap into an evenly spaced line
def smooth_line(pts: np.ndarray, closed: bool) -> np.ndarray:
    from scipy.interpolate import splev, splprep

    keep = np.concatenate(([True], np.hypot(*np.diff(pts, axis=0).T) > 1.0))
    pts = pts[keep]
    if closed:
        # Drop the overlap so the loop closes
        while len(pts) > 10 and np.hypot(*(pts[-1] - pts[0])) < 60:
            pts = pts[:-1]

    if len(pts) < 10:
        return pts

    try:
        tck, _ = splprep([pts[:, 0], pts[:, 1]], s=len(pts) * TRACK_NOISE**2, per=1 if closed else 0)
    except Exception:
        return pts

    u = np.linspace(0, 1, len(pts) * 20, endpoint=not closed)
    x, y = splev(u, tck)
    dense = np.column_stack([x, y])
    ring = np.vstack([dense, dense[:1]]) if closed else dense
    cum = np.concatenate(([0.0], np.cumsum(np.hypot(*np.diff(ring, axis=0).T))))
    at = np.arange(0.0, cum[-1], TRACK_STEP)
    return np.column_stack([np.interp(at, cum, ring[:, 0]), np.interp(at, cum, ring[:, 1])])

class OpenF1Unavailable(RuntimeError):
    pass

# Polls one live session in the background
class LiveFeed:
    def __init__(self, service: "OpenF1Service", session_key: int) -> None:
        self.service = service
        self.session_key = session_key
        self.rows: Dict[str, List[Dict[str, Any]]] = {path: [] for path in FEED_SERIES}
        self.lists: Dict[str, List[Dict[str, Any]]] = {}
        self.since: Dict[str, datetime] = {}
        self.index: Dict[str, Dict[Tuple[Any, ...], int]] = {}
        self.used = time.time()
        self.ready = threading.Event()
        self.lock = threading.Lock()
        threading.Thread(target=self.run, daemon=True).start()

    def fetch(self, path: str, since: Optional[datetime] = None) -> List[Dict[str, Any]]:
        query = f"session_key={self.session_key}" + (f"&date>{iso(since)}" if since else "")
        return self.service.get_rows(path, query)

    def pull_series(self, path: str) -> None:
        since = self.since.get(path) or datetime.now(timezone.utc) - timedelta(seconds=10)
        fresh = [r for r in self.fetch(path, since) if r.get("date")]
        horizon = datetime.now(timezone.utc) - timedelta(seconds=FEED_KEEP_S)
        with self.lock:
            kept = [r for r in self.rows[path] if parse(r["date"]) >= horizon]
            self.rows[path] = kept + fresh

        if fresh:
            self.since[path] = max(parse(r["date"]) for r in fresh)

    def pull_list(self, path: str) -> None:
        if path in FEED_INCREMENTAL and path in self.lists:
            fresh = [r for r in self.fetch(path, self.since.get(path)) if r.get("date")]
            if path == "intervals":
                # Only the latest gaps matter
                horizon = datetime.now(timezone.utc) - timedelta(seconds=FEED_KEEP_S)
                rows = [r for r in self.lists[path] if parse(r["date"]) >= horizon] + fresh
            else:
                rows = self.lists[path] + fresh
        else:
            since = datetime.now(timezone.utc) - timedelta(seconds=FEED_KEEP_S) if path == "intervals" else None
            rows = self.fetch(path, since)
            fresh = [r for r in rows if r.get("date")]

        with self.lock:
            self.lists[path] = rows
            if path in FEED_ROW_KEY:
                fields = FEED_ROW_KEY[path]
                self.index[path] = {tuple(r.get(f) for f in fields): i for i, r in enumerate(rows)}

        if fresh:
            self.since[path] = max(parse(r["date"]) for r in fresh)

    # A row pushed by the stream
    def ingest(self, path: str, row: Dict[str, Any]) -> None:
        if not row.get("date") and path not in FEED_ROW_KEY:
            return

        with self.lock:
            if path in FEED_SERIES:
                self.rows[path].append(row)
            elif path in FEED_ROW_KEY:
                rows = self.lists.setdefault(path, [])
                index = self.index.setdefault(path, {})
                key = tuple(row.get(f) for f in FEED_ROW_KEY[path])
                if key in index:
                    rows[index[key]] = row
                else:
                    index[key] = len(rows)
                    rows.append(row)
            elif path in FEED_LISTS:
                since = self.since.get(path)
                # Skip rows already held
                if since is None or parse(row["date"]) > since:
                    self.lists.setdefault(path, []).append(row)
                    self.since[path] = parse(row["date"])

    def prune(self) -> None:
        horizon = datetime.now(timezone.utc) - timedelta(seconds=FEED_KEEP_S)
        with self.lock:
            for path in FEED_SERIES:
                self.rows[path] = [r for r in self.rows[path] if parse(r["date"]) >= horizon]

            if "intervals" in self.lists:
                self.lists["intervals"] = [r for r in self.lists["intervals"] if parse(r["date"]) >= horizon]

    def run(self) -> None:
        try:
            for path in FEED_LISTS:
                self.safely(self.pull_list, path)

            # Streaming first, polling is the fallback
            stream = self.service.stream
            streaming = stream.listen(self.session_key, self.ingest)
            for path in FEED_SERIES:
                self.safely(self.pull_series, path)

            self.ready.set()
            repaired = time.time()
            k = 0
            while time.time() - self.used < FEED_IDLE_S:
                if streaming and stream.healthy():
                    time.sleep(2)
                    self.prune()
                    if time.time() - repaired > FEED_REPAIR_S:
                        repaired = time.time()
                        for path in FEED_ROW_KEY:
                            self.safely(self.pull_list, path)

                    continue

                streaming = stream.listen(self.session_key, self.ingest) if streaming else False
                started = time.time()
                for path in FEED_SERIES:
                    self.safely(self.pull_series, path)

                self.safely(self.pull_list, FEED_ROTATION[k % len(FEED_ROTATION)])
                k += 1
                self.ready.set()
                time.sleep(max(0.5, FEED_CYCLE_S - (time.time() - started)))

        finally:
            self.ready.set()
            self.service.stream.forget(self.session_key)
            self.service.feeds.pop(self.session_key, None)

    @staticmethod
    def safely(pull: Any, path: str) -> None:
        # A failed pull keeps the last data
        try:
            pull(path)
        except (OpenF1Unavailable, httpx.HTTPError) as exc:
            logger.warning(f"OpenF1 live feed {path}: {exc}")

    def series(self, path: str, since: datetime, until: datetime) -> List[Dict[str, Any]]:
        self.used = time.time()
        with self.lock:
            rows = self.rows[path] if path in self.rows else self.lists.get(path, [])
            return [r for r in rows if r.get("date") and since <= parse(r["date"]) <= until]

    def listing(self, path: str) -> List[Dict[str, Any]]:
        self.used = time.time()
        return self.lists.get(path, [])

def iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3]

def parse(ts: str) -> datetime:
    return datetime.fromisoformat(ts.replace("Z", "+00:00")).astimezone(timezone.utc)

def latest_by_driver(rows: List[Dict[str, Any]], until: datetime) -> Dict[int, Dict[str, Any]]:
    out: Dict[int, Dict[str, Any]] = {}
    for row in rows:
        if row.get("date") and parse(row["date"]) <= until:
            out[row["driver_number"]] = row

    return out

class OpenF1Service:
    def __init__(self) -> None:
        self.client = httpx.Client(base_url=BASE_URL, timeout=10)
        self.token: Optional[str] = os.environ.get("OPENF1_TOKEN") or None
        self.token_expiry = float("inf") if self.token else 0.0
        self.cache: Dict[str, Tuple[float, Any]] = {}
        self.last_request = 0.0
        self.recent: List[float] = []
        self.lock = threading.Lock()
        self.feeds: Dict[int, LiveFeed] = {}
        self.engines: Dict[Tuple[int, Optional[datetime], float], Any] = {}
        self.stream = OpenF1Stream(self.stream_token)
        self.tracks: Dict[int, Tuple[float, Dict[str, Any]]] = {}

    # ==================== Auth ====================
    def configured(self) -> bool:
        return bool(os.environ.get("OPENF1_TOKEN") or (os.environ.get("OPENF1_USERNAME") and os.environ.get("OPENF1_PASSWORD")))

    # Access token for the stream
    def stream_token(self) -> Optional[str]:
        try:
            header = self.auth_header()
        except OpenF1Unavailable as exc:
            logger.warning(f"OpenF1 stream: {exc}")
            return None

        return header.get("Authorization", "").removeprefix("Bearer ") or None

    def auth_header(self) -> Dict[str, str]:
        if os.environ.get("OPENF1_TOKEN"):
            return {"Authorization": f"Bearer {os.environ['OPENF1_TOKEN']}"}

        username, password = os.environ.get("OPENF1_USERNAME"), os.environ.get("OPENF1_PASSWORD")
        if not (username and password):
            return {}

        if not self.token or time.time() > self.token_expiry - 60:
            resp = self.client.post("/token", data={"username": username, "password": password})
            if resp.status_code != 200:
                logger.error("OpenF1 sign-in failed (%s): %s", resp.status_code, resp.text[:200])
                raise OpenF1Unavailable("OpenF1 sign-in failed")

            body = resp.json()
            self.token = body["access_token"]
            self.token_expiry = time.time() + float(body.get("expires_in", 3600))

        return {"Authorization": f"Bearer {self.token}"}

    # ==================== Requests ====================
    def get_rows(self, path: str, query: str, ttl: float = 0, key: Optional[str] = None) -> List[Dict[str, Any]]:
        key = key or f"{path}?{query}"
        hit = self.cache.get(key)
        if ttl and hit and time.time() - hit[0] < ttl:
            return hit[1]

        resp = self.request(f"/v1/{path}?{query}")
        # OpenF1 answers an empty window with a 404
        if resp.status_code == 404 and "no results" in resp.text.lower():
            if ttl:
                self.cache[key] = (time.time(), [])

            return []

        if resp.status_code != 200:
            detail = resp.text[:300]
            try:
                detail = resp.json().get("detail", detail)
            except ValueError:
                pass

            logger.warning("OpenF1 %s?%s failed (%s): %s", path, query, resp.status_code, detail)
            raise OpenF1Unavailable(f"OpenF1 {path} request failed")

        data = resp.json()
        if ttl:
            self.cache[key] = (time.time(), data)

        return data

    def request(self, url: str) -> httpx.Response:
        with self.lock:
            budget = int(os.environ.get("OPENF1_MAX_PER_MIN") or (55 if self.configured() else 28))
            self.recent = [t for t in self.recent if time.time() - t < 60]
            if len(self.recent) >= budget:
                raise OpenF1Unavailable("OpenF1 request budget used up for this minute; retrying shortly")

            self.recent.append(time.time())
            for attempt in range(2):
                wait = MIN_GAP_S - (time.time() - self.last_request)
                if wait > 0:
                    time.sleep(wait)

                resp = self.client.get(url, headers=self.auth_header())
                self.last_request = time.time()
                if resp.status_code != 429 or attempt:
                    return resp

                time.sleep(1.0)

        return resp

    def get_series(self, path: str, session_key: int, since: datetime, until: datetime, extra: str = "") -> List[Dict[str, Any]]:
        feed = self.feeds.get(session_key)
        if feed and feed.ready.is_set() and not extra and (path in FEED_SERIES or path in FEED_LISTS):
            return feed.series(path, since, until)

        rows: List[Dict[str, Any]] = []
        now = datetime.now(timezone.utc)
        first, last = int(since.timestamp() // CHUNK_S), int(until.timestamp() // CHUNK_S)
        for k in range(first, last + 1):
            start = datetime.fromtimestamp(k * CHUNK_S, timezone.utc)
            end = start + timedelta(seconds=CHUNK_S)
            filling = end > now - timedelta(seconds=10)
            rows += self.get_rows(
                path,
                f"session_key={session_key}{extra}&date>={iso(start)}&date<{iso(end)}",
                ttl=2 if filling else 3600,
                key=f"{path}:{session_key}{extra}:{k}",
            )

        return [r for r in rows if r.get("date") and since <= parse(r["date"]) <= until]

    def session_list(self, path: str, session_key: int, live_ttl: float) -> List[Dict[str, Any]]:
        feed = self.feeds.get(session_key)
        if feed and feed.ready.is_set() and path in FEED_LISTS:
            return feed.listing(path)

        # Session lists barely change once a session is over
        return self.get_rows(path, f"session_key={session_key}", ttl=live_ttl if self.is_running(session_key) else 600)

    def is_running(self, session_key: int) -> bool:
        info = self.get_rows("sessions", f"session_key={session_key}", ttl=600)
        return bool(info) and parse(info[0]["date_end"]) + timedelta(minutes=30) > datetime.now(timezone.utc)

    # ==================== Session ====================
    def find_session(self, year: int, location: str, session_name: str) -> Dict[str, Any]:
        sessions = self.get_rows("sessions", f"year={year}&session_name={session_name}", ttl=600)
        loc = location.lower()
        for s in sessions:
            if loc in (s.get("location") or "").lower() or loc in (s.get("circuit_short_name") or "").lower():
                return s

        raise OpenF1Unavailable(f"No OpenF1 {session_name} session for {location} {year}")

    def drivers(self, session_key: int) -> Dict[int, Dict[str, Any]]:
        rows = self.get_rows("drivers", f"session_key={session_key}", ttl=600)
        return {r["driver_number"]: r for r in rows}

    # ==================== Live Engine ====================
    # One frame engine per session and replay start
    def engine(self, session_key: int, replay_from: Optional[datetime] = None, speed: float = 1.0) -> Any:
        from app.services.live_engine import LiveEngine

        key = (session_key, replay_from, speed)
        engine = self.engines.get(key)
        if engine is None:
            engine = self.engines[key] = LiveEngine(self, session_key, replay_from, speed)

        engine.used = time.time()
        engine.ready.wait(30)
        return engine

    # ==================== Track ====================
    # Centre line from one full lap, or the first few minutes
    def outline(self, session_key: int) -> Tuple[Optional[np.ndarray], bool]:
        laps = self.session_list("laps", session_key, 30)
        starts: Dict[int, List[Tuple[int, datetime]]] = {}
        for lap in laps:
            if lap.get("date_start"):
                starts.setdefault(lap["driver_number"], []).append((lap["lap_number"], parse(lap["date_start"])))

        window: Optional[Tuple[int, datetime, datetime]] = None
        for number, items in starts.items():
            items.sort()
            for (n1, t1), (n2, t2) in zip(items, items[1:]):
                if n2 == n1 + 1 and n1 >= 2 and (window is None or n1 > window[0]):
                    window = (number, t1, t2)

        if window is not None:
            number, t1, t2 = window
            pts = self.lap_points(session_key, number, t1, t2)
            if pts is not None:
                return pts, True

        # No full lap yet, try cars that left the garage
        session = self.get_rows("sessions", f"session_key={session_key}", ttl=600)[0]
        start = parse(session["date_start"])
        end = min(datetime.now(timezone.utc), start + timedelta(minutes=6))
        if end <= start:
            return None, False

        candidates = list(starts) + [n for n in self.drivers(session_key) if n not in starts]
        for number in candidates[:4]:
            pts = self.lap_points(session_key, number, start, end)
            if pts is not None:
                return pts, False

        return None, False

    def lap_points(self, session_key: int, number: int, t1: datetime, t2: datetime) -> Optional[np.ndarray]:
        rows = self.get_rows("location", f"session_key={session_key}&driver_number={number}&date>={iso(t1)}&date<{iso(t2)}")
        pts = np.array([[r["x"], r["y"]] for r in rows if r.get("x") is not None and (r["x"] or r["y"])], dtype=float)
        if len(pts) < 20:
            return None

        # A car parked in the garage is no track
        span = np.ptp(pts, axis=0)
        return pts if max(span) > 500 else None

    # A full lap from another session at this circuit
    def borrowed_lap(self, session_key: int) -> Optional[np.ndarray]:
        session = self.get_rows("sessions", f"session_key={session_key}", ttl=600)[0]
        weekend = self.get_rows("sessions", f"meeting_key={session['meeting_key']}", ttl=600)
        earlier = [s for s in weekend if s["session_key"] != session_key and parse(s["date_start"]) < parse(session["date_start"])]
        last_year = self.get_rows("sessions", f"circuit_key={session['circuit_key']}&year={session['year'] - 1}", ttl=3600)
        for other in sorted(earlier, key=lambda s: s["date_start"], reverse=True) + last_year:
            try:
                pts, complete = self.outline(other["session_key"])
            except OpenF1Unavailable:
                continue

            if pts is not None and complete:
                return pts

        return None

    # ==================== Pit Lane ====================
    # Path one car took through the pit lane
    def lane_from_stop(self, session_key: int, stop: Dict[str, Any], tree: Any) -> Optional[np.ndarray]:
        t = parse(stop["date"])
        lane = float(stop.get("lane_duration") or 30)
        rows = self.get_rows(
            "location",
            f"session_key={session_key}&driver_number={stop['driver_number']}"
            f"&date>={iso(t - timedelta(seconds=40))}&date<{iso(t + timedelta(seconds=lane + 30))}",
        )
        xy = np.array([[r["x"], r["y"]] for r in rows if r.get("x") is not None and (r["x"] or r["y"])], dtype=float)
        if len(xy) < 40:
            return None

        dist, _ = tree.query(xy)
        off = np.concatenate(([0], (dist > PIT_SPLIT).astype(int), [0]))
        edges = np.flatnonzero(np.diff(off))
        if not len(edges):
            return None

        a, b = max(zip(edges[::2], edges[1::2]), key=lambda e: e[1] - e[0])
        # Follow the car back to where it joins the line
        while a > 0 and dist[a - 1] > PIT_JOIN:
            a -= 1

        while b < len(dist) and dist[b] > PIT_JOIN:
            b += 1

        path = xy[max(0, a - 1) : b + 1]
        keep = [0]
        for i in range(1, len(path)):
            if np.hypot(*(path[i] - path[keep[-1]])) >= PIT_STEP:
                keep.append(i)

        path = path[keep]
        if len(path) < 8 or np.hypot(*np.diff(path, axis=0).T).sum() < PIT_MIN_LENGTH:
            return None

        k = 2
        padded = np.vstack([path[:1].repeat(k, 0), path, path[-1:].repeat(k, 0)])
        kernel = np.ones(2 * k + 1) / (2 * k + 1)
        smooth = np.column_stack([np.convolve(padded[:, i], kernel, mode="valid") for i in (0, 1)])
        # Join both ends onto the track
        ends = tree.data[tree.query([smooth[0], smooth[-1]])[1]]
        return np.vstack([ends[:1], smooth, ends[1:]])

    # Pit lane from a real stop
    def pit_lane(self, session_key: int, centre: np.ndarray) -> Optional[np.ndarray]:
        from scipy.spatial import cKDTree

        session = self.get_rows("sessions", f"session_key={session_key}", ttl=600)[0]
        cache = RACE_CACHE_DIR / f"live_pit_{session['circuit_key']}_{session['year']}.json"
        if cache.exists():
            data = json.loads(cache.read_text())
            return np.column_stack([data["x"], data["y"]])

        tree = cKDTree(centre)
        weekend = self.get_rows("sessions", f"meeting_key={session['meeting_key']}", ttl=600)
        earlier = sorted(
            (s for s in weekend if s["session_key"] != session_key and parse(s["date_start"]) < parse(session["date_start"])),
            key=lambda s: s["date_start"],
            reverse=True,
        )
        for other in [session, *earlier]:
            stops = [p for p in self.session_list("pit", other["session_key"], 30) if p.get("date")]
            # Ordinary stops trace the lane best
            stops.sort(key=lambda p: abs(float(p.get("lane_duration") or 60) - 25))
            for stop in stops[:2]:
                lane = self.lane_from_stop(other["session_key"], stop, tree)
                if lane is not None:
                    cache.parent.mkdir(parents=True, exist_ok=True)
                    cache.write_text(json.dumps({"x": lane[:, 0].tolist(), "y": lane[:, 1].tolist()}))
                    return lane

        return None

    # ==================== Circuit ====================
    # Corner numbers and map rotation
    def circuit_details(self, session_key: int) -> Dict[str, Any]:
        session = self.get_rows("sessions", f"session_key={session_key}", ttl=600)[0]
        cache = RACE_CACHE_DIR / f"live_circuit_{session['circuit_key']}_{session['year']}.json"
        if cache.exists():
            return json.loads(cache.read_text())

        try:
            import fastf1
            from fastf1 import mvapi

            fastf1.Cache.enable_cache(str(FASTF1_CACHE_DIR))
            info = mvapi.get_circuit_info(year=session["year"], circuit_key=session["circuit_key"])

        except Exception as exc:
            logger.warning(f"Circuit details unavailable: {exc}")
            return {}

        if info is None:
            return {}

        data = {
            "rotation": float(info.rotation),
            "corners": [
                {"number": int(c["Number"]), "letter": str(c["Letter"] or ""), "x": float(c["X"]), "y": float(c["Y"]), "angle": float(c["Angle"])}
                for c in info.corners.to_dict("records")
            ],
        }
        cache.parent.mkdir(parents=True, exist_ok=True)
        cache.write_text(json.dumps(data))
        return data

    def track(self, session_key: int) -> Dict[str, Any]:
        # Retry each minute until the outline is complete
        hit = self.tracks.get(session_key)
        if hit and (hit[1]["complete"] or time.time() - hit[0] < 60):
            return hit[1]

        result = self.build_track(session_key)
        self.tracks[session_key] = (time.time(), result)
        return result

    def build_track(self, session_key: int) -> Dict[str, Any]:
        pts, complete = self.outline(session_key)
        if not complete:
            borrowed = self.borrowed_lap(session_key)
            if borrowed is not None:
                # Same coordinates across a weekend
                pts, complete = borrowed, True

        if pts is None:
            raise OpenF1Unavailable("Not enough location samples to draw the track yet")

        pts = smooth_line(pts, closed=complete)

        d = np.roll(pts, -1, axis=0) - np.roll(pts, 1, axis=0)
        n = np.stack([-d[:, 1], d[:, 0]], axis=1)
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        half = CORRIDOR_WIDTH / 2
        inner, outer = pts - n * half, pts + n * half
        pit = self.pit_lane(session_key, pts) if complete else None
        if pit is not None:
            from scipy.spatial import cKDTree

            pit = smooth_line(pit, closed=False)
            pit[[0, -1]] = pts[cKDTree(pts).query(pit[[0, -1]])[1]]

        circuit = self.circuit_details(session_key)
        return {
            "complete": complete and pit is not None,
            "pit_lane": {"x": pit[:, 0].tolist(), "y": pit[:, 1].tolist()} if pit is not None else {"x": [], "y": []},
            "rotation": circuit.get("rotation"),
            "corners": circuit.get("corners") or [],
            "center": {"x": pts[:, 0].tolist(), "y": pts[:, 1].tolist()},
            "inner": {"x": inner[:, 0].tolist(), "y": inner[:, 1].tolist()},
            "outer": {"x": outer[:, 0].tolist(), "y": outer[:, 1].tolist()},
            "corridor_width_m": CORRIDOR_WIDTH,
            "finish_line": {
                "x": [float(pts[0, 0] - n[0, 0] * half * 1.2), float(pts[0, 0] + n[0, 0] * half * 1.2)],
                "y": [float(pts[0, 1] - n[0, 1] * half * 1.2), float(pts[0, 1] + n[0, 1] * half * 1.2)],
            },
        }

    # ==================== Frame ====================
    # Sectors and minisectors done so far on the current lap
    @staticmethod
    def lap_so_far(row: Optional[Dict[str, Any]], at: datetime) -> Dict[str, Any]:
        if not row or not row.get("date_start") or parse(row["date_start"]) > at:
            return {"lap_start": None, "current_sectors_s": [None, None, None], "current_minisectors": [[], [], []]}

        elapsed = (at - parse(row["date_start"])).total_seconds()
        sectors: List[Optional[float]] = []
        segments: List[List[Optional[int]]] = []
        spent = 0.0
        for i in (1, 2, 3):
            codes = [c or None for c in (row.get(f"segments_sector_{i}") or [])]
            duration = row.get(f"duration_sector_{i}")
            if duration is None or spent is None:
                sectors.append(None)
                segments.append(codes if spent is not None else [None] * len(codes))
                spent = None
            elif spent + duration <= elapsed:
                sectors.append(duration)
                segments.append(codes)
                spent += duration
            else:
                shown = int(len(codes) * max(0.0, (elapsed - spent) / duration))
                sectors.append(None)
                segments.append(codes[:shown] + [None] * (len(codes) - shown))
                spent = None

        return {
            "lap_start": parse(row["date_start"]).timestamp() * 1000,
            "current_sectors_s": sectors,
            "current_minisectors": segments,
        }

    # Start or keep alive the background feed
    def live_feed(self, session_key: int, at: datetime) -> None:
        if not self.is_running(session_key) or at < datetime.now(timezone.utc) - timedelta(minutes=2):
            return

        feed = self.feeds.get(session_key)
        if feed is None:
            feed = self.feeds[session_key] = LiveFeed(self, session_key)

        feed.used = time.time()
        # First frame waits for the feed
        feed.ready.wait(20)

    def frame(self, session_key: int, at: datetime, window_s: float = 6.0) -> Dict[str, Any]:
        self.live_feed(session_key, at)
        drivers = self.drivers(session_key)
        locations = self.get_series("location", session_key, at - timedelta(seconds=window_s), at)
        car = self.get_series("car_data", session_key, at - timedelta(seconds=window_s), at)
        intervals = self.get_series("intervals", session_key, at - timedelta(seconds=30), at)
        # Slower state is cached a few seconds live, minutes after
        positions = latest_by_driver(self.session_list("position", session_key, 4), at)
        laps = self.session_list("laps", session_key, 8)
        stints = self.session_list("stints", session_key, 20)
        weather = self.session_list("weather", session_key, 60)
        control = self.session_list("race_control", session_key, 6)
        pits = [p for p in self.session_list("pit", session_key, 8) if p.get("date") and parse(p["date"]) <= at]
        # A stopped car is only in the garage outside races
        racing = (self.get_rows("sessions", f"session_key={session_key}", ttl=600) or [{}])[0].get("session_type") == "Race"

        samples: Dict[int, List[List[float]]] = {}
        for row in locations:
            if row.get("x") is None or not (row["x"] or row["y"]):
                continue

            samples.setdefault(row["driver_number"], []).append([parse(row["date"]).timestamp() * 1000, row["x"], row["y"]])

        # Car data as a short series too
        car_samples: Dict[int, List[List[float]]] = {}
        for row in sorted(car, key=lambda r: r["date"]):
            car_samples.setdefault(row["driver_number"], []).append(
                [
                    parse(row["date"]).timestamp() * 1000,
                    row.get("speed") or 0,
                    row.get("throttle") or 0,
                    row.get("brake") or 0,
                    row.get("n_gear") or 0,
                    row.get("rpm") or 0,
                    row.get("drs") or 0,
                ]
            )

        # The lap a car is on is the last finished one plus 1
        done: Dict[int, List[Dict[str, Any]]] = {}
        for lap in laps:
            start, duration = lap.get("date_start"), lap.get("lap_duration")
            if start and duration and parse(start) + timedelta(seconds=duration) <= at:
                done.setdefault(lap["driver_number"], []).append(lap)

        for rows in done.values():
            rows.sort(key=lambda r: r["lap_number"])

        current_lap = {number: rows[-1]["lap_number"] + 1 for number, rows in done.items()}
        lap_rows = {(lap["driver_number"], lap["lap_number"]): lap for lap in laps}

        car_now = latest_by_driver(car, at)
        gaps = latest_by_driver(intervals, at)
        stops: Dict[int, List[Dict[str, Any]]] = {}
        for p in pits:
            stops.setdefault(p["driver_number"], []).append(p)

        out: Dict[str, Any] = {}
        for number, info in drivers.items():
            code = info.get("name_acronym") or str(number)
            lap = current_lap.get(number, 1)
            stint = next(
                (s for s in stints if s["driver_number"] == number and s.get("lap_start", 0) <= max(lap, 1) <= (s.get("lap_end") or 999)),
                None,
            )
            c = car_now.get(number, {})
            g = gaps.get(number, {})
            gap = g.get("gap_to_leader")
            finished = done.get(number, [])
            last = finished[-1] if finished else {}
            timed = [r["lap_duration"] for r in finished if r.get("lap_duration") and not r.get("is_pit_out_lap")]
            best_sectors = [
                min((v for r in finished if (v := r.get(f"duration_sector_{i}")) and not r.get("is_pit_out_lap")), default=None)
                for i in (1, 2, 3)
            ]
            own_stops = stops.get(number, [])
            # In the pit lane until the lane time runs out
            entry = own_stops[-1] if own_stops else None
            lane = (entry or {}).get("lane_duration") or (entry or {}).get("pit_duration") or 25
            in_pit = bool(entry) and parse(entry["date"]) <= at <= parse(entry["date"]) + timedelta(seconds=float(lane))
            # Practice has no pit records, a still car is in the garage
            own = samples.get(number, [])
            moved = max((abs(a[1] - b[1]) + abs(a[2] - b[2]) for a, b in zip(own, own[1:])), default=0)
            if not racing and not in_pit and (c.get("speed") or 0) < 5 and (not own or moved < 10):
                in_pit = True

            history = [
                {
                    "compound": st.get("compound"),
                    "lap_start": st.get("lap_start"),
                    "lap_end": min(st.get("lap_end") or lap, lap),
                    "age_start": st.get("tyre_age_at_start") or 0,
                }
                for st in sorted((x for x in stints if x["driver_number"] == number), key=lambda x: x.get("stint_number", 0))
                if (st.get("lap_start") or 1) <= lap
            ]
            out[code] = {
                "driver_number": number,
                "abbrev": code,
                "team": info.get("team_name"),
                "color": f"#{info['team_colour']}" if info.get("team_colour") else "#9ca3af",
                "position": positions.get(number, {}).get("position"),
                "lap": lap,
                "samples": samples.get(number, []),
                "car_samples": car_samples.get(number, []),
                "speed": c.get("speed", 0),
                "gear": c.get("n_gear", 0),
                "drs": c.get("drs", 0),
                "rpm": c.get("rpm", 0),
                "throttle": c.get("throttle", 0),
                "brake": c.get("brake", 0),
                "gap_to_leader_s": gap if isinstance(gap, (int, float)) else None,
                "interval_s": g.get("interval") if isinstance(g.get("interval"), (int, float)) else None,
                "compound": (stint or {}).get("compound"),
                "tyre": (lap - stint["lap_start"] + (stint.get("tyre_age_at_start") or 0)) if stint else None,
                "last_lap_s": last.get("lap_duration"),
                "best_lap_s": min(timed) if timed else None,
                "best_lap_n": min(
                    (r for r in finished if r.get("lap_duration") and not r.get("is_pit_out_lap")),
                    key=lambda r: r["lap_duration"],
                    default={},
                ).get("lap_number"),
                "sectors_s": [last.get(f"duration_sector_{i}") for i in (1, 2, 3)],
                # Segment status codes for the last finished lap
                "minisectors": [last.get(f"segments_sector_{i}") or [] for i in (1, 2, 3)],
                **self.lap_so_far(lap_rows.get((number, lap)), at),
                "pit_out": bool(last.get("is_pit_out_lap")),
                "best_sectors_s": best_sectors,
                "laps_done": len(finished),
                "in_pit": in_pit,
                "pit_count": len(own_stops),
                "stints": history,
            }

        codes = {number: info.get("name_acronym") or str(number) for number, info in drivers.items()}
        wx = latest_by_driver([{**w, "driver_number": 0} for w in weather], at).get(0, {})
        past = [m for m in control if m.get("date") and parse(m["date"]) <= at]
        flags = [m for m in past if m.get("flag") and m.get("scope") == "Track"]
        safety = [m for m in past if m.get("category") == "SafetyCar"]
        flag = (flags[-1].get("flag") if flags else None) or "GREEN"
        if safety and "DEPLOYED" in (safety[-1].get("message") or "") and (
            not flags or parse(safety[-1]["date"]) > parse(flags[-1]["date"])
        ):
            flag = "VSC" if "VIRTUAL" in safety[-1]["message"] else "SC"
            flags = [safety[-1]]

        return {
            "t": at.timestamp() * 1000,
            "lap": max(current_lap.values(), default=0),
            "drivers": out,
            "weather": {
                "air_temp": wx.get("air_temperature"),
                "track_temp": wx.get("track_temperature"),
                "humidity": wx.get("humidity"),
                "pressure": wx.get("pressure"),
                "wind_speed": wx.get("wind_speed"),
                "wind_direction": wx.get("wind_direction"),
                "rainfall": wx.get("rainfall"),
            },
            "track_status": {"status": flag, "message": flags[-1].get("message", "") if flags else ""},
            "race_control": [
                {
                    "date": m["date"],
                    "category": m.get("category"),
                    "flag": m.get("flag"),
                    "scope": m.get("scope"),
                    "sector": m.get("sector"),
                    "lap": m.get("lap_number"),
                    "driver": codes.get(m.get("driver_number")),
                    "message": m.get("message") or "",
                }
                for m in reversed(past[-80:])
            ],
            "pits": [
                {
                    "date": p["date"],
                    "driver": codes.get(p["driver_number"], str(p["driver_number"])),
                    "color": out.get(codes.get(p["driver_number"], ""), {}).get("color", "#9ca3af"),
                    "team": drivers.get(p["driver_number"], {}).get("team_name"),
                    "lap": p.get("lap_number"),
                    "lane_s": p.get("lane_duration") or p.get("pit_duration"),
                    "stop_s": p.get("stop_duration"),
                }
                for p in reversed(pits)
            ],
        }

    # ==================== Driver Laps ====================
    def driver_number_for(self, session_key: int, code: str) -> int:
        for number, info in self.drivers(session_key).items():
            if (info.get("name_acronym") or "").upper() == code.upper() or str(number) == code:
                return number

        raise OpenF1Unavailable(f"No driver {code} in this session")

    def driver_laps(self, session_key: int, code: str, at: datetime) -> Dict[str, Any]:
        number = self.driver_number_for(session_key, code)
        stints = [s for s in self.session_list("stints", session_key, 20) if s["driver_number"] == number]
        laps = []
        for lap in self.session_list("laps", session_key, 8):
            start, duration = lap.get("date_start"), lap.get("lap_duration")
            if lap["driver_number"] != number or not start or not duration or parse(start) + timedelta(seconds=duration) > at:
                continue

            stint = next((st for st in stints if st.get("lap_start", 0) <= lap["lap_number"] <= (st.get("lap_end") or 999)), {})
            laps.append(
                {
                    "lap": lap["lap_number"],
                    "time_s": duration,
                    "sectors_s": [lap.get(f"duration_sector_{i}") for i in (1, 2, 3)],
                    "segments": [lap.get(f"segments_sector_{i}") or [] for i in (1, 2, 3)],
                    "pit_out": bool(lap.get("is_pit_out_lap")),
                    "compound": stint.get("compound"),
                }
            )

        laps.sort(key=lambda r: r["lap"])
        # The lap before a new stint ends in the pit lane
        starts = {st.get("lap_start") for st in stints}
        for lap in laps:
            lap["pit_in"] = (lap["lap"] + 1) in starts and lap["lap"] > 1

        return {"driver": code.upper(), "laps": laps}

    # ==================== Lap Trace ====================
    def lap_trace(self, session_key: int, code: str, lap_number: int, points: int = 240) -> Dict[str, Any]:
        number = self.driver_number_for(session_key, code)
        lap = next(
            (r for r in self.session_list("laps", session_key, 8) if r["driver_number"] == number and r["lap_number"] == lap_number),
            None,
        )
        if not lap or not lap.get("date_start") or not lap.get("lap_duration"):
            raise OpenF1Unavailable(f"Lap {lap_number} of {code} is not complete yet")

        start = parse(lap["date_start"])
        end = start + timedelta(seconds=lap["lap_duration"])
        # Finished laps never change
        rows = self.get_rows(
            "car_data",
            f"session_key={session_key}&driver_number={number}&date>={iso(start)}&date<{iso(end)}",
            ttl=3600,
        )
        rows = [r for r in rows if r.get("date")]
        if len(rows) < 10:
            raise OpenF1Unavailable(f"Not enough car data for lap {lap_number}")

        t = np.array([(parse(r["date"]) - start).total_seconds() for r in rows])
        speed = np.array([r.get("speed") or 0 for r in rows], dtype=float)
        # Distance from integrating speed
        dist = np.concatenate([[0.0], np.cumsum(np.diff(t) * (speed[1:] + speed[:-1]) / 2 / 3.6)])
        grid = np.linspace(0, dist[-1], points)

        def resample(values: List[float]) -> List[float]:
            return [round(float(v), 1) for v in np.interp(grid, dist, np.array(values, dtype=float))]

        return {
            "driver": code.upper(),
            "lap": lap_number,
            "time_s": lap["lap_duration"],
            "distance": [round(float(d), 1) for d in grid],
            "speed": resample(list(speed)),
            "throttle": resample([r.get("throttle") or 0 for r in rows]),
            "brake": resample([100 if (r.get("brake") or 0) > 0 else 0 for r in rows]),
            "gear": resample([r.get("n_gear") or 0 for r in rows]),
        }

    # ==================== Car Samples ====================
    # Raw car data for one driver over a window
    def car_samples(self, session_key: int, code: str, since: datetime, until: datetime) -> List[List[float]]:
        number = self.driver_number_for(session_key, code)
        rows = self.get_rows(
            "car_data",
            f"session_key={session_key}&driver_number={number}&date>={iso(since)}&date<{iso(until)}",
        )
        return [
            [
                parse(r["date"]).timestamp() * 1000,
                r.get("speed") or 0,
                r.get("throttle") or 0,
                r.get("brake") or 0,
                r.get("n_gear") or 0,
                r.get("rpm") or 0,
                r.get("drs") or 0,
            ]
            for r in sorted((r for r in rows if r.get("date")), key=lambda r: r["date"])
        ]

    # ==================== Team Radio ====================
    def radio(self, session_key: int, at: datetime, driver: Optional[str] = None) -> List[Dict[str, Any]]:
        drivers = self.drivers(session_key)
        clips = self.session_list("team_radio", session_key, 30)
        out = []
        for clip in clips:
            if not clip.get("date") or parse(clip["date"]) > at or not clip.get("recording_url"):
                continue

            info = drivers.get(clip["driver_number"], {})
            code = info.get("name_acronym") or str(clip["driver_number"])
            if driver and code != driver:
                continue

            out.append(
                {
                    "date": clip["date"],
                    "driver": code,
                    "name": info.get("full_name"),
                    "team": info.get("team_name"),
                    "color": f"#{info['team_colour']}" if info.get("team_colour") else "#9ca3af",
                    "url": clip["recording_url"],
                }
            )

        return list(reversed(out))[:40]
