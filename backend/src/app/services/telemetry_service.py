import logging
import os
import pickle
import threading
from collections import OrderedDict
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Callable, Dict, Hashable, Iterator, Optional, Tuple
import fastf1
import numpy as np
import pandas as pd
from paths import FASTF1_CACHE_DIR, RACE_CACHE_DIR
from app.services.lap_breakdown import build_lap_breakdown, lap_breakdown_for
from processor import F1DataProcessor
from track import TRACK_WIDTH, detect_drs_zones, lap_track_geometry

logger = logging.getLogger(__name__)

def to_jsonable(obj: Any) -> Any:
    if obj is None:
        return None
    if isinstance(obj, np.ndarray):
        return to_jsonable(obj.tolist())
    if isinstance(obj, np.generic):
        return to_jsonable(obj.item())
    if isinstance(obj, dict):
        return {str(k) if not isinstance(k, str) else k: to_jsonable(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [to_jsonable(v) for v in obj]
    if isinstance(obj, float) and (np.isnan(obj) or np.isinf(obj)):
        return None
    return obj

SESSION_KEYS = {
    "Practice 1": "FP1",
    "Practice 2": "FP2",
    "Practice 3": "FP3",
    "Sprint Qualifying": "SQ",
    "Sprint Shootout": "SQ",
    "Sprint": "S",
    "Qualifying": "Q",
    "Race": "R",
}

NO_DATA_MESSAGE = (
    "No timing data for this session yet. FastF1 publishes it shortly after the session ends, "
    "and recent seasons need F1_USERNAME / F1_PASSWORD set for the backend."
)

class SessionDataUnavailable(RuntimeError):
    pass

class KeyedLocks:
    """One lock per key, so work on the same key runs once at a time while different keys run in parallel."""

    def __init__(self) -> None:
        self._guard = threading.Lock()
        self._locks: Dict[Hashable, threading.Lock] = {}
        self._users: Dict[Hashable, int] = {}

    @contextmanager
    def hold(self, key: Hashable) -> Iterator[None]:
        with self._guard:
            lock = self._locks.setdefault(key, threading.Lock())
            self._users[key] = self._users.get(key, 0) + 1
        try:
            with lock:
                yield
        finally:
            with self._guard:
                self._users[key] -= 1
                if self._users[key] == 0:
                    del self._users[key]
                    del self._locks[key]

REF_LAP_CACHE_SIZE = 32

class TelemetryService:
    def __init__(self) -> None:
        self.processor: Optional[F1DataProcessor] = None
        self.qualifying_data: Optional[Dict[str, Any]] = None
        self.active_session_type = "R"
        # Endpoints run in FastAPI's thread pool, so building a session is guarded per session
        # and swapping the active session is guarded by a short state lock.
        self._session_locks = KeyedLocks()
        self._state_lock = threading.Lock()
        self._ref_lap_cache: "OrderedDict[Tuple[int, int, str, int], Dict[str, Any]]" = OrderedDict()
        self._ref_lap_cache_lock = threading.Lock()

    def load_session(
        self,
        year: int,
        round_number: int,
        session_type: str = "R",
        refresh: bool = False,
        on_activate: Optional[Callable[[int], None]] = None,
    ) -> Dict[str, Any]:
        """Load a session and make it the active one.

        Blocks for minutes when the session isn't cached yet, so call it from a worker thread.
        `refresh` deletes the cached build first; it's for dev scripts only and isn't exposed by the API.
        `on_activate(total_frames)` runs in the same step that swaps in the new session, so state
        kept elsewhere (the replay frame count) can't end up paired with a different session.
        """
        with self._session_locks.hold((year, round_number, session_type)):
            if session_type in ("Q", "SQ"):
                try:
                    qualifying_data = self.load_qualifying(year, round_number, session_type, refresh=refresh)
                except Exception as exc:
                    if "not been loaded" in str(exc):
                        raise SessionDataUnavailable(NO_DATA_MESSAGE) from exc
                    raise
                total_frames = qualifying_data.get("summary", {}).get("max_frames", 0)
                with self._state_lock:
                    self.active_session_type = session_type
                    self.qualifying_data = qualifying_data
                    self.processor = None
                    if on_activate is not None:
                        on_activate(total_frames)
                return {
                    "mode": "qualifying",
                    "session_info": qualifying_data.get("session_info", {}),
                    "total_frames": total_frames,
                    "track_boundaries": qualifying_data.get("track_boundaries", {}),
                    "qualifying": qualifying_data,
                }

            # Build into a local so a slow load doesn't leave other requests looking at a half-built session
            processor = F1DataProcessor(year, round_number, session_type)
            if refresh:
                cache_file = processor.get_cache_filename()
                if os.path.exists(cache_file):
                    os.remove(cache_file)

            try:
                processor.load_session()
            except Exception as exc:
                if "not been loaded" in str(exc):
                    raise SessionDataUnavailable(NO_DATA_MESSAGE) from exc
                raise
            if not processor.frames:
                cache_file = processor.get_cache_filename()
                if os.path.exists(cache_file):
                    os.remove(cache_file)
                raise SessionDataUnavailable(NO_DATA_MESSAGE)

            with self._state_lock:
                self.active_session_type = session_type
                self.qualifying_data = None
                self.processor = processor
                if on_activate is not None:
                    on_activate(len(processor.frames))
            return {
                "mode": "race",
                "session_info": processor.get_session_info(),
                "total_frames": len(processor.frames),
                "circuit_info": processor.get_circuit_info(),
                "track_boundaries": processor.get_track_boundaries(),
            }

    def lap_breakdown(self, code: str) -> Dict[str, Any]:
        if self.processor is None or not self.processor.frames:
            raise SessionDataUnavailable("Load a race in the simulation first")
        cache = getattr(self.processor, "_lap_breakdown", None)
        if cache is None:
            cache = build_lap_breakdown(self.processor.frames)
            self.processor._lap_breakdown = cache
        return lap_breakdown_for(cache, code)

    def get_frame(self, frame_index: int) -> Dict[str, Any]:
        if self.processor is None:
            return {}

        raw = self.processor.get_frame(frame_index)
        return to_jsonable(raw)

    def list_rounds(self, year: int) -> list[Dict[str, Any]]:
        self.enable_cache()
        schedule = fastf1.get_event_schedule(year)
        items = []
        for _, event in schedule.iterrows():
            if event.is_testing():
                continue
            
            items.append(
                {
                    "round_number": int(event["RoundNumber"]),
                    "event_name": event["EventName"],
                    "date": str(event["EventDate"].date()),
                    "country": event["Country"],
                    "type": event["EventFormat"],
                }
            )
        
        return items

    def get_weekend(self, year: int, round_number: Optional[int] = None) -> Dict[str, Any]:
        self.enable_cache()
        schedule = fastf1.get_event_schedule(year)
        events = schedule[schedule["RoundNumber"] > 0]
        if round_number is None:
            now = pd.Timestamp.now(tz="UTC").tz_localize(None)
            upcoming = [
                e for _, e in events.iterrows()
                if pd.notna(e["Session5DateUtc"]) and e["Session5DateUtc"] + pd.Timedelta(hours=3) >= now
            ]
            event = upcoming[0] if upcoming else events.iloc[-1]
        else:
            match = events[events["RoundNumber"] == round_number]
            if match.empty:
                raise ValueError(f"No round {round_number} in {year}")
            event = match.iloc[0]

        sessions = []
        for i in range(1, 6):
            name = event.get(f"Session{i}")
            start = event.get(f"Session{i}DateUtc")
            if not isinstance(name, str) or not name or pd.isna(start):
                continue
            sessions.append({"key": SESSION_KEYS.get(name, name), "name": name, "start_utc": f"{start.isoformat()}Z"})

        return {
            "year": year,
            "round_number": int(event["RoundNumber"]),
            "event_name": event["EventName"],
            "official_name": event["OfficialEventName"],
            "location": event["Location"],
            "country": event["Country"],
            "format": event["EventFormat"],
            "total_rounds": int(events["RoundNumber"].max()),
            "sessions": sessions,
        }

    def enable_cache(self) -> None:
        FASTF1_CACHE_DIR.mkdir(parents=True, exist_ok=True)
        fastf1.Cache.enable_cache(str(FASTF1_CACHE_DIR))

    def load_qualifying(self, year: int, round_number: int, session_type: str, refresh: bool = False) -> Dict[str, Any]:
        self.enable_cache()
        event_key = f"{year}_R{round_number}_{session_type}"
        cache_file = RACE_CACHE_DIR / f"{event_key}_quali_web.pkl"
        cache_file.parent.mkdir(parents=True, exist_ok=True)

        if cache_file.exists() and not refresh:
            with open(cache_file, "rb") as handle:
                cached = pickle.load(handle)
            # Caches from before the track outline was built have no rotation key: rebuild those once
            if "rotation" in (cached.get("track_boundaries") or {}):
                return cached

        session = fastf1.get_session(year, round_number, session_type)
        session.load(telemetry=True, weather=True)
        results = session.results
        driver_payload: Dict[str, Any] = {}
        max_frames = 0

        for _, row in results.iterrows():
            code = row.get("Abbreviation")
            if not code:
                continue
            
            driver_payload[code] = {"full_name": row.get("FullName"), "segments": {}}
            for segment in ("Q1", "Q2", "Q3"):
                segment_frames = self.driver_segment_frames(session, code, segment)
                driver_payload[code]["segments"][segment] = segment_frames
                max_frames = max(max_frames, len(segment_frames))

        qualifying_results = []
        for _, row in results.iterrows():
            if pd.isna(row.get("Position")):
                continue
            
            qualifying_results.append(
                {
                    "code": row.get("Abbreviation"),
                    "full_name": row.get("FullName"),
                    "position": int(row.get("Position")),
                    "Q1": str(row.get("Q1").total_seconds()) if pd.notna(row.get("Q1")) else None,
                    "Q2": str(row.get("Q2").total_seconds()) if pd.notna(row.get("Q2")) else None,
                    "Q3": str(row.get("Q3").total_seconds()) if pd.notna(row.get("Q3")) else None,
                }
            )

        summary = {
            "session_info": {
                "event_name": session.event["EventName"],
                "round": int(session.event["RoundNumber"]),
                "country": session.event["Country"],
                "location": session.event["Location"],
                "date": str(session.event["EventDate"]),
            },
            "results": qualifying_results,
            "telemetry": driver_payload,
            "summary": {"max_frames": max_frames},
            "track_boundaries": self.qualifying_track_boundaries(session, driver_payload),
        }

        with open(cache_file, "wb") as handle:
            pickle.dump(summary, handle, protocol=pickle.HIGHEST_PROTOCOL)
        
        return summary

    @staticmethod
    def qualifying_track_boundaries(session: Any, driver_payload: Dict[str, Any]) -> Dict[str, Any]:
        """Track outline for a qualifying session, in the same shape as a race's track_boundaries."""
        boundaries: Dict[str, Any] = {
            "inner": {"x": [], "y": []},
            "outer": {"x": [], "y": []},
            "center": {"x": [], "y": []},
            "corridor_width_m": 0.0,
            "drs_zones": [],
            "sector_splits": [],
            "finish_line": {"x": [], "y": []},
            "pit_lane": {"x": [], "y": []},
            "rotation": None,
            "corners": [],
        }

        try:
            geometry = lap_track_geometry(session.laps.pick_fastest())
        except Exception as exc:
            logger.warning(f"Qualifying track outline unavailable: {exc}")
            geometry = None
        if geometry is not None:
            x_ref, y_ref, x_inner, y_inner, x_outer, y_outer, sector_splits = geometry
            boundaries.update({
                "inner": {"x": x_inner.tolist(), "y": y_inner.tolist()},
                "outer": {"x": x_outer.tolist(), "y": y_outer.tolist()},
                "center": {"x": x_ref.tolist(), "y": y_ref.tolist()},
                "corridor_width_m": TRACK_WIDTH,
                "sector_splits": sector_splits,
                "finish_line": {
                    "x": [float(x_inner[0]), float(x_outer[0])],
                    "y": [float(y_inner[0]), float(y_outer[0])],
                },
            })

        # Every driver's fastest lap in every segment; DRS is free to use in qualifying
        rel, drs = [], []
        for driver in driver_payload.values():
            for frames in driver["segments"].values():
                for frame in frames:
                    rel.append(frame["telemetry"]["rel_dist"])
                    drs.append(frame["telemetry"]["drs"])
        boundaries["drs_zones"] = detect_drs_zones(np.asarray(rel), np.asarray(drs))

        try:
            info = session.get_circuit_info()
            if info is not None:
                boundaries["rotation"] = float(info.rotation)
                boundaries["corners"] = [
                    {
                        "number": int(row["Number"]),
                        "letter": str(row["Letter"] or ""),
                        "x": float(row["X"]),
                        "y": float(row["Y"]),
                        "angle": float(row["Angle"]),
                    }
                    for _, row in info.corners.iterrows()
                ]
        except Exception as exc:
            logger.warning(f"Qualifying circuit info unavailable: {exc}")

        return boundaries

    def get_ref_lap_profile(
        self,
        year: int,
        round_number: int,
        session_type: str = "R",
        num_samples: int = 480,
    ) -> Dict[str, Any]:
        """Fastest-lap profile, cached in memory since building it loads the whole session."""
        key = (year, round_number, session_type, int(num_samples))
        with self._ref_lap_cache_lock:
            if key in self._ref_lap_cache:
                self._ref_lap_cache.move_to_end(key)
                return self._ref_lap_cache[key]

        # Same lock as load_session, so a profile and a full load of one race don't hit FastF1 together
        with self._session_locks.hold((year, round_number, session_type)):
            with self._ref_lap_cache_lock:
                if key in self._ref_lap_cache:
                    return self._ref_lap_cache[key]

            profile = self._build_ref_lap_profile(year, round_number, session_type, num_samples)

            # Only keep real profiles, so a temporary FastF1 failure gets retried next time
            if profile.get("samples"):
                with self._ref_lap_cache_lock:
                    self._ref_lap_cache[key] = profile
                    while len(self._ref_lap_cache) > REF_LAP_CACHE_SIZE:
                        self._ref_lap_cache.popitem(last=False)
            return profile

    def _build_ref_lap_profile(
        self,
        year: int,
        round_number: int,
        session_type: str,
        num_samples: int,
    ) -> Dict[str, Any]:
        self.enable_cache()
        try:
            session = fastf1.get_session(year, round_number, session_type)
            session.load()
        except Exception:
            logger.exception("Reference lap: could not load %s round %s %s", year, round_number, session_type)
            return {
                "samples": [],
                "reference_lap_seconds": None,
                "driver_abbrev": None,
                "detail": "session_unavailable",
            }

        laps = getattr(session, "laps", None)
        if laps is None or len(laps) == 0:
            return {"samples": [], "reference_lap_seconds": None, "driver_abbrev": None}

        try:
            fastest = laps.pick_fastest()
        except Exception:
            fastest = None

        if fastest is None:
            return {"samples": [], "reference_lap_seconds": None, "driver_abbrev": None}

        try:
            tel = fastest.get_telemetry()
        except Exception:
            logger.exception("Reference lap: no telemetry for %s round %s %s", year, round_number, session_type)
            return {
                "samples": [],
                "reference_lap_seconds": None,
                "driver_abbrev": None,
                "detail": "telemetry_unavailable",
            }

        if tel is None or len(tel) < 4:
            return {"samples": [], "reference_lap_seconds": None, "driver_abbrev": None}

        lt_sec = None
        try:
            lt = fastest["LapTime"] if hasattr(fastest, "__getitem__") else getattr(fastest, "LapTime", None)
            if lt is not None and not pd.isna(lt):
                if hasattr(lt, "total_seconds"):
                    lt_sec = float(lt.total_seconds())
                else:
                    lt_sec = float(pd.Timedelta(lt).total_seconds())
        except Exception:
            lt_sec = None

        drv = None
        try:
            drv = fastest["Driver"] if hasattr(fastest, "__getitem__") else getattr(fastest, "Driver", None)
        except Exception:
            drv = None

        abbrev = None
        if drv is not None:
            try:
                info = session.get_driver(drv)
                abbrev = str(info.get("Abbreviation", drv))
            except Exception:
                abbrev = str(drv)

        d = tel["Distance"].to_numpy(dtype=float)
        span = float(np.max(d) - np.min(d))
        if span < 5.0:
            return {
                "samples": [],
                "reference_lap_seconds": lt_sec,
                "driver_abbrev": abbrev,
                "detail": "distance_span_too_small",
            }

        rel = (d - float(np.min(d))) / span

        def col(name: str, default: float = 0.0) -> np.ndarray:
            if name not in tel.columns:
                return np.full(len(rel), default, dtype=float)
            return tel[name].to_numpy(dtype=float)

        speed = col("Speed", 0.0)
        gear = col("nGear", 1.0)
        throttle = col("Throttle", 0.0)
        brake = col("Brake", 0.0)
        drs = col("DRS", 0.0)

        if np.nanmax(np.abs(throttle)) <= 1.5:
            throttle = throttle * 100.0
        if np.nanmax(np.abs(brake)) <= 1.5:
            brake = brake * 100.0

        rs_grid = np.linspace(0.0, 1.0, int(num_samples))

        def resample_channel(values: np.ndarray) -> np.ndarray:
            df = pd.DataFrame({"r": rel, "v": values})
            df["r"] = df["r"].round(9)
            df = df.groupby("r", as_index=False)["v"].mean().sort_values("r")
            r_u = df["r"].to_numpy(dtype=float)
            v_u = df["v"].to_numpy(dtype=float)
            if len(r_u) < 2:
                return np.full(len(rs_grid), float(np.nanmean(values)))
            return np.interp(rs_grid, r_u, v_u)

        sp = resample_channel(speed)
        gr = resample_channel(gear)
        th = np.clip(resample_channel(throttle), 0.0, 100.0)
        br = np.clip(resample_channel(brake), 0.0, 100.0)
        dr = resample_channel(drs)

        out_samples = []
        for i in range(len(rs_grid)):
            out_samples.append(
                {
                    "rel": float(rs_grid[i]),
                    "speed": float(sp[i]),
                    "gear": int(max(0, min(8, round(gr[i])))),
                    "throttle": float(th[i]),
                    "brake": float(br[i]),
                    "drs": int(max(0, min(14, round(dr[i])))),
                }
            )

        return {
            "samples": out_samples,
            "reference_lap_seconds": lt_sec,
            "driver_abbrev": abbrev,
        }

    def driver_segment_frames(self, session: Any, driver_code: str, segment: str) -> list[Dict[str, Any]]:
        q1, q2, q3 = session.laps.split_qualifying_sessions()
        seg_map = {"Q1": q1, "Q2": q2, "Q3": q3}
        laps = seg_map.get(segment)
        if laps is None:
            return []
        
        driver_laps = laps.pick_drivers(driver_code)
        if driver_laps.empty:
            return []
        
        fastest = driver_laps.pick_fastest()
        if fastest is None:
            return []
        
        tel = fastest.get_telemetry()
        if tel is None or tel.empty:
            return []
        
        frames = []
        start = tel["Time"].dt.total_seconds().min()
        for _, point in tel.iterrows():
            frames.append(
                {
                    "t": float(point["Time"].total_seconds() - start),
                    "telemetry": {
                        "x": float(point.get("X", 0.0)),
                        "y": float(point.get("Y", 0.0)),
                        "dist": float(point.get("Distance", 0.0)),
                        "rel_dist": float(point.get("RelativeDistance", 0.0)),
                        "speed": float(point.get("Speed", 0.0)),
                        "gear": int(point.get("nGear", 0)),
                        "throttle": float(point.get("Throttle", 0.0)),
                        "brake": float(point.get("Brake", 0.0)) * 100.0,
                        "drs": int(point.get("DRS", 0)),
                    },
                }
            )
        
        return frames