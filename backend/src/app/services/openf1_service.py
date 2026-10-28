import os
import threading
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

import httpx
import numpy as np

BASE_URL = "https://api.openf1.org"
MIN_GAP_S = 0.35
CHUNK_S = 30
CORRIDOR_WIDTH = 220

class OpenF1Unavailable(RuntimeError):
    pass

def _iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3]


def _parse(ts: str) -> datetime:
    return datetime.fromisoformat(ts.replace("Z", "+00:00")).astimezone(timezone.utc)


def _latest_by_driver(rows: List[Dict[str, Any]], until: datetime) -> Dict[int, Dict[str, Any]]:
    out: Dict[int, Dict[str, Any]] = {}
    for row in rows:
        if row.get("date") and _parse(row["date"]) <= until:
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

    # ==================== Auth ====================
    def configured(self) -> bool:
        return bool(os.environ.get("OPENF1_TOKEN") or (os.environ.get("OPENF1_USERNAME") and os.environ.get("OPENF1_PASSWORD")))

    def _auth_header(self) -> Dict[str, str]:
        if os.environ.get("OPENF1_TOKEN"):
            return {"Authorization": f"Bearer {os.environ['OPENF1_TOKEN']}"}
        username, password = os.environ.get("OPENF1_USERNAME"), os.environ.get("OPENF1_PASSWORD")
        if not (username and password):
            return {}
        if not self.token or time.time() > self.token_expiry - 60:
            resp = self.client.post("/token", data={"username": username, "password": password})
            if resp.status_code != 200:
                raise OpenF1Unavailable(f"OpenF1 sign-in failed ({resp.status_code}): {resp.text[:200]}")
            body = resp.json()
            self.token = body["access_token"]
            self.token_expiry = time.time() + float(body.get("expires_in", 3600))
        return {"Authorization": f"Bearer {self.token}"}

    # ==================== Requests ====================
    def _get(self, path: str, query: str, ttl: float = 0, key: Optional[str] = None) -> List[Dict[str, Any]]:
        key = key or f"{path}?{query}"
        hit = self.cache.get(key)
        if ttl and hit and time.time() - hit[0] < ttl:
            return hit[1]
        resp = self._request(f"/v1/{path}?{query}")
        # OpenF1 answers an empty window (e.g. intervals before lights out) with 404 "No results found"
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
            raise OpenF1Unavailable(f"OpenF1 {path}: {detail}")
        data = resp.json()
        if ttl:
            self.cache[key] = (time.time(), data)
        return data

    def _request(self, url: str) -> httpx.Response:
        with self.lock:
            budget = int(os.environ.get("OPENF1_MAX_PER_MIN") or (300 if self.configured() else 28))
            self.recent = [t for t in self.recent if time.time() - t < 60]
            if len(self.recent) >= budget:
                raise OpenF1Unavailable("OpenF1 request budget used up for this minute; retrying shortly")
            self.recent.append(time.time())
            for attempt in range(2):
                wait = MIN_GAP_S - (time.time() - self.last_request)
                if wait > 0:
                    time.sleep(wait)
                resp = self.client.get(url, headers=self._auth_header())
                self.last_request = time.time()
                if resp.status_code != 429 or attempt:
                    return resp
                time.sleep(1.0)
        return resp

    def _series(self, path: str, session_key: int, since: datetime, until: datetime, extra: str = "") -> List[Dict[str, Any]]:
        rows: List[Dict[str, Any]] = []
        now = datetime.now(timezone.utc)
        first, last = int(since.timestamp() // CHUNK_S), int(until.timestamp() // CHUNK_S)
        for k in range(first, last + 1):
            start = datetime.fromtimestamp(k * CHUNK_S, timezone.utc)
            end = start + timedelta(seconds=CHUNK_S)
            filling = end > now - timedelta(seconds=10)
            rows += self._get(
                path,
                f"session_key={session_key}{extra}&date>={_iso(start)}&date<{_iso(end)}",
                ttl=2 if filling else 3600,
                key=f"{path}:{session_key}{extra}:{k}",
            )
        return [r for r in rows if r.get("date") and since <= _parse(r["date"]) <= until]

    def _session_list(self, path: str, session_key: int, live_ttl: float) -> List[Dict[str, Any]]:
        # Whole-session lists barely change once a session is over
        return self._get(path, f"session_key={session_key}", ttl=live_ttl if self._is_running(session_key) else 600)

    def _is_running(self, session_key: int) -> bool:
        info = self._get("sessions", f"session_key={session_key}", ttl=600)
        return bool(info) and _parse(info[0]["date_end"]) + timedelta(minutes=30) > datetime.now(timezone.utc)

    # ==================== Session ====================
    def find_session(self, year: int, location: str, session_name: str) -> Dict[str, Any]:
        sessions = self._get("sessions", f"year={year}&session_name={session_name}", ttl=600)
        loc = location.lower()
        for s in sessions:
            if loc in (s.get("location") or "").lower() or loc in (s.get("circuit_short_name") or "").lower():
                return s
        raise OpenF1Unavailable(f"No OpenF1 {session_name} session for {location} {year}")

    def drivers(self, session_key: int) -> Dict[int, Dict[str, Any]]:
        rows = self._get("drivers", f"session_key={session_key}", ttl=600)
        return {r["driver_number"]: r for r in rows}

    # ==================== Track ====================
    def track(self, session_key: int) -> Dict[str, Any]:
        laps = self._session_list("laps", session_key, 30)
        starts: Dict[int, List[Tuple[int, datetime]]] = {}
        for lap in laps:
            if lap.get("date_start"):
                starts.setdefault(lap["driver_number"], []).append((lap["lap_number"], _parse(lap["date_start"])))

        window: Optional[Tuple[int, datetime, datetime]] = None
        for number, items in starts.items():
            items.sort()
            for (n1, t1), (n2, t2) in zip(items, items[1:]):
                if n2 == n1 + 1 and n1 >= 2 and (window is None or n1 > window[0]):
                    window = (number, t1, t2)
        complete = window is not None
        if window is None:
            session = self._get("sessions", f"session_key={session_key}", ttl=600)[0]
            start = _parse(session["date_start"])
            number = next(iter(self.drivers(session_key)), None)
            if number is None:
                raise OpenF1Unavailable("OpenF1 has no drivers for this session yet")
            window = (number, start, min(datetime.now(timezone.utc), start + timedelta(minutes=3)))

        number, t1, t2 = window
        rows = self._get("location", f"session_key={session_key}&driver_number={number}&date>={_iso(t1)}&date<{_iso(t2)}")
        pts = np.array([[r["x"], r["y"]] for r in rows if r.get("x") is not None and (r["x"] or r["y"])], dtype=float)
        if len(pts) < 20:
            raise OpenF1Unavailable("Not enough location samples to draw the track yet")

        d = np.roll(pts, -1, axis=0) - np.roll(pts, 1, axis=0)
        n = np.stack([-d[:, 1], d[:, 0]], axis=1)
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        half = CORRIDOR_WIDTH / 2
        inner, outer = pts - n * half, pts + n * half
        return {
            "complete": complete,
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
    def frame(self, session_key: int, at: datetime, window_s: float = 6.0) -> Dict[str, Any]:
        drivers = self.drivers(session_key)
        locations = self._series("location", session_key, at - timedelta(seconds=window_s), at)
        car = self._series("car_data", session_key, at - timedelta(seconds=3), at)
        intervals = self._series("intervals", session_key, at - timedelta(seconds=30), at)
        # Slower-changing state is cached for a few seconds live, minutes once the session is over
        positions = _latest_by_driver(self._session_list("position", session_key, 4), at)
        laps = self._session_list("laps", session_key, 8)
        stints = self._session_list("stints", session_key, 20)
        weather = self._session_list("weather", session_key, 60)
        control = self._session_list("race_control", session_key, 6)

        samples: Dict[int, List[List[float]]] = {}
        for row in locations:
            if row.get("x") is None or not (row["x"] or row["y"]):
                continue
            samples.setdefault(row["driver_number"], []).append([_parse(row["date"]).timestamp() * 1000, row["x"], row["y"]])

        # OpenF1 posts a lap once it is complete, so the lap a car is on is the last finished one + 1
        done: Dict[int, List[Dict[str, Any]]] = {}
        for lap in laps:
            start, duration = lap.get("date_start"), lap.get("lap_duration")
            if start and duration and _parse(start) + timedelta(seconds=duration) <= at:
                done.setdefault(lap["driver_number"], []).append(lap)
        for rows in done.values():
            rows.sort(key=lambda r: r["lap_number"])
        current_lap = {number: rows[-1]["lap_number"] + 1 for number, rows in done.items()}

        car_now = _latest_by_driver(car, at)
        gaps = _latest_by_driver(intervals, at)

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
            out[code] = {
                "driver_number": number,
                "abbrev": code,
                "team": info.get("team_name"),
                "color": f"#{info['team_colour']}" if info.get("team_colour") else "#9ca3af",
                "position": positions.get(number, {}).get("position"),
                "lap": lap,
                "samples": samples.get(number, []),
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
                "sectors_s": [last.get(f"duration_sector_{i}") for i in (1, 2, 3)],
                # Per-segment status codes for the last finished lap: 2048 yellow, 2049 green, 2051 purple, 2064 pit lane
                "minisectors": [last.get(f"segments_sector_{i}") or [] for i in (1, 2, 3)],
                "pit_out": bool(last.get("is_pit_out_lap")),
            }

        wx = _latest_by_driver([{**w, "driver_number": 0} for w in weather], at).get(0, {})
        past = [m for m in control if m.get("date") and _parse(m["date"]) <= at]
        flags = [m for m in past if m.get("flag") and m.get("scope") == "Track"]
        safety = [m for m in past if m.get("category") == "SafetyCar"]
        flag = (flags[-1].get("flag") if flags else None) or "GREEN"
        if safety and "DEPLOYED" in (safety[-1].get("message") or "") and (
            not flags or _parse(safety[-1]["date"]) > _parse(flags[-1]["date"])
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
        }
