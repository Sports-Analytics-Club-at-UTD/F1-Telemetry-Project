import json
import fastf1
import numpy as np
import pickle
import os
import pandas as pd
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import Any, Dict, List, Optional, Tuple
from frames import FramesMixin
from paths import FASTF1_CACHE_DIR, RACE_CACHE_DIR, RACE_PARQUET_DIR
from replay_parquet import ParquetFrames
from track import TRACK_WIDTH, TrackMixin, build_track_lines

# Main processor
class F1DataProcessor(TrackMixin, FramesMixin):
    def __init__(self, year: int, round_number: int, session_type: str = "R"):
        self.year = year
        self.round_number = round_number
        self.session_type = session_type
        self.session = None
        self.frames = []
        self.cache_format: Optional[str] = None
        self.drivers = []
        self.circuit_info = {}
        self.x_ref = None
        self.y_ref = None
        self.track_corridor_width_m = 220.0
        self._track_ref_tree = None
        self._ref_arc_lengths: Optional[np.ndarray] = None
        self._ref_total_length: float = 0.0
        self.sector_splits: List[float] = []
        self.pit_lane: Optional[Dict[str, List[float]]] = None
        self.circuit_rotation: Optional[float] = None
        self.corners: List[Dict[str, Any]] = []
        self.grid_positions: Dict[str, int] = {}
        self.pit_stops: Dict[str, int] = {}
        self.pit_out_times: Dict[str, List[float]] = {}
        self.fastest_lap: Optional[Dict[str, Any]] = None
        self._session_info_cache: Optional[Dict[str, Any]] = None
        
        self.timing_stream_arrays: Dict[str, Tuple[np.ndarray, np.ndarray]] = {}
        self.race_finishers: Dict[str, bool] = {}

        FASTF1_CACHE_DIR.mkdir(parents=True, exist_ok=True)
        fastf1.Cache.enable_cache(str(FASTF1_CACHE_DIR))

    def load_session(self, refresh: bool = False):
        print(f"Loading session: {self.year} Round {self.round_number}")

        cache_file = Path(self.get_cache_filename())
        parquet_file = RACE_PARQUET_DIR / cache_file.with_suffix(".parquet").name
        if not refresh and parquet_file.is_file() and (
            not cache_file.is_file() or parquet_file.stat().st_mtime_ns >= cache_file.stat().st_mtime_ns
        ):
            try:
                frames = ParquetFrames(parquet_file)
                frames[0]  # Validate the first row group before installing the replay.
                self.restore_cache_metadata(frames.metadata)
            except Exception as exc:
                print(f"Parquet cache error: {exc}")
            else:
                self.frames = frames
                self.cache_format = "parquet"
                print(f"Loaded {len(self.frames)} frames from {parquet_file}")
                return

        if not refresh and cache_file.is_file():
            print("Loading from cache...")
            try:
                with open(cache_file, 'rb') as f:
                    data = pickle.load(f)
                self.frames = data['frames']
                if not self.frames:
                    raise ValueError("Pickle cache contains no replay frames")
                self.restore_cache_metadata(data)
                if data.get('track_geom'):
                    lines = build_track_lines(self.x_ref, self.y_ref, TRACK_WIDTH)
                    if lines is not None:
                        self.x_ref, self.y_ref, self.x_inner, self.y_inner, self.x_outer, self.y_outer = lines
                        self.track_corridor_width_m = TRACK_WIDTH
                    self.build_track()
                    self.repair_frames()

                if self.fastest_lap is None:
                    try:
                        self.session = fastf1.get_session(self.year, self.round_number, self.session_type)
                        self.session.load(telemetry=False, weather=False, messages=False)
                        self.compute_fastest_lap()
                        self._session_info_cache = self.get_session_info()
                        self.save_cache()
                    except Exception as exc:
                        print(f"Could not backfill fastest lap from cache load: {exc}")
                self.cache_format = "pickle"
                print(f"Loaded {len(self.frames)} frames from cache")
                if not self.corners:
                    self.load_circuit_details()
                return
            
            except Exception as e:
                self.frames = []
                print(f"Cache error: {e}, reloading from FastF1...")

        self.session = fastf1.get_session(self.year, self.round_number, self.session_type)
        self.session.load()
        print("Processing telemetry data...")
        self.process_telemetry()
        if self.frames:
            self.save_cache()
        self.load_circuit_details()

    def restore_cache_metadata(self, data):
        self.drivers = data["drivers"]
        self.circuit_info = data["circuit_info"]
        self.grid_positions = data.get("grid_positions") or {}
        self.pit_stops = data.get("pit_stops") or {}
        self.pit_out_times = data.get("pit_out_times") or {}
        self._session_info_cache = data.get("session_info") or {}
        self.fastest_lap = data.get("fastest_lap") or self._session_info_cache.get("fastest_lap")
        self.circuit_rotation = data.get("circuit_rotation")
        self.corners = data.get("corners") or []
        track_geom = data.get("track_geom")
        if track_geom:
            self.x_ref = np.asarray(track_geom["x_ref"], dtype=float)
            self.y_ref = np.asarray(track_geom["y_ref"], dtype=float)
            self.x_inner = np.asarray(track_geom["x_inner"], dtype=float)
            self.y_inner = np.asarray(track_geom["y_inner"], dtype=float)
            self.x_outer = np.asarray(track_geom["x_outer"], dtype=float)
            self.y_outer = np.asarray(track_geom["y_outer"], dtype=float)
            self.drs_zones = track_geom.get("drs_zones", [])
            self.sector_splits = track_geom.get("sector_splits") or []
            self.track_corridor_width_m = float(track_geom.get("corridor_width_m", TRACK_WIDTH))
            self.pit_lane = track_geom.get("pit_lane")

    def compute_fastest_lap(self) -> None:
        self.fastest_lap = None
        if self.session is None:
            return
        
        try:
            laps = self.session.laps
            if laps is None or len(laps) == 0:
                return
            
            fastest = laps.pick_fastest()
            if fastest is None:
                return
            
            if isinstance(fastest, pd.Series):
                row = fastest
            elif hasattr(fastest, "iloc"):
                if len(fastest) == 0:
                    return
                row = fastest.iloc[0]
            else:
                row = fastest
            
            lt = row.get("LapTime")
            if lt is None or pd.isna(lt):
                return
            
            if hasattr(lt, "total_seconds"):
                secs = float(lt.total_seconds())
            else:
                secs = float(pd.Timedelta(lt).total_seconds())
            
            drv = row.get("Driver")
            if drv is None:
                return
            
            info = self.session.get_driver(drv)
            abbrev = str(info.get("Abbreviation", drv))
            lap_n = int(row.get("LapNumber", 0) or 0)
            self.fastest_lap = {"abbrev": abbrev, "time_seconds": secs, "lap": lap_n}
       
        except Exception as exc:
            print(f"Fastest lap unavailable: {exc}")

    def load_session_sync(self):
        self.session = fastf1.get_session(self.year, self.round_number, self.session_type)
        self.session.load()

    def process_telemetry(self):
        print("Detailing per driver telemetry")

        self.drivers = sorted(self.session.drivers)
        print(f"Found {len(self.drivers)} drivers: {self.drivers}")

        driver_colors = {}
        driver_abbrevs: Dict[str, str] = {}
        driver_teams: Dict[str, str] = {}
        for drv in self.drivers:
            try:
                info = self.session.get_driver(drv)
                driver_abbrevs[str(drv)] = str(info.get('Abbreviation', drv))
                driver_teams[str(drv)] = str(info.get('TeamName', 'Unknown'))
            
            except Exception:
                driver_abbrevs[str(drv)] = str(drv)
                driver_teams[str(drv)] = 'Unknown'

        driver_telemetry = {}
        example_lap = None # Lap used for track outline

        for idx, driver in enumerate(self.drivers):
            print(f"Processing driver {idx+1}/{len(self.drivers)}: {driver}")

            driver_laps = self.session.laps.pick_drivers(driver)
            print(f"   Found {len(driver_laps)} laps")

            if len(driver_laps) == 0:
                print(f"   No laps found for driver {driver}, skipping")
                continue

            if example_lap is None and len(driver_laps) > 0:
                example_lap = driver_laps.iloc[0]

            driver_info = self.session.get_driver(driver)
            team = driver_info.get('TeamName', 'Unknown')
            team_color = driver_info.get('TeamColor', 'FFFFFF')
            driver_colors[driver] = f"#{team_color}"
            print(f"   Team: {team}, Color: {driver_colors[driver]}")

            telemetry_segments = []
            total_distance_offset = 0.0
            for lap_idx, (_, lap) in enumerate(driver_laps.iterrows()):
                if lap_idx % 10 == 0:
                    print(f"   Processing lap {lap_idx+1}/{len(driver_laps)}")
                
                try:
                    tel = lap.get_telemetry()
                    if tel is not None and len(tel) > 0:
                        if "SessionTime" not in tel.columns:
                            continue
                        
                        lap_tel = tel.copy()
                        session_seconds = lap_tel["SessionTime"].dt.total_seconds()
                        comp_raw = lap.get("Compound", "")
                        if pd.isna(comp_raw):
                            comp_cell = ""
                        else:
                            comp_cell = str(comp_raw).strip()
                        
                        lap_tel = lap_tel.assign(
                            session_seconds=session_seconds,
                            lap_number=float(lap.get("LapNumber", 0) or 0),
                            race_distance=lap_tel.get("Distance", 0.0) + total_distance_offset,
                            Compound=comp_cell,
                        )
                        
                        telemetry_segments.append(lap_tel)
                        if "Distance" in lap_tel.columns and len(lap_tel["Distance"]) > 0:
                            total_distance_offset += float(lap_tel["Distance"].max())
                
                except Exception as e:
                    continue

            if telemetry_segments:
                combined = pd.concat(telemetry_segments, ignore_index=True)
                combined = combined.sort_values("session_seconds").drop_duplicates("session_seconds")
                driver_telemetry[driver] = combined
                print(f"   Collected {len(driver_telemetry[driver])} telemetry points for {driver}")

        try:
            fastest = self.session.laps.pick_fastest()
            if fastest is not None and len(fastest) > 0:
                example_lap = fastest
        except Exception:
            pass
        if example_lap is not None:
            print("Extracting track geometry...")
            result = self.extract_track_geometry(example_lap)
            if result:
                (self.x_ref, self.y_ref,
                self.x_inner, self.y_inner,
                self.x_outer, self.y_outer,
                self.drs_zones,
                self.sector_splits) = result
                print(f"   Track geometry extracted: inner={len(self.x_inner)}, outer={len(self.x_outer)} points")
                print(f"   Sample inner point: x={self.x_inner[0] if len(self.x_inner) > 0 else 'N/A'}, y={self.y_inner[0] if len(self.y_inner) > 0 else 'N/A'}")
                self.build_track()
            else:
                print("   Could not extract track geometry")
                self.sector_splits = []

        print("Calculating circuit bounds...")
        example_driver = self.drivers[0] if self.drivers else None
        if example_driver and example_driver in driver_telemetry:
            tel = driver_telemetry[example_driver]
            self.circuit_info = {
                "rotation": self.calculate_rotation(tel),
                "bounds": self.calculate_bounds(driver_telemetry)
            }

            print(f"   Circuit bounds: {self.circuit_info['bounds']}")

        self.grid_positions = self.extract_grid_positions()
        print(f"   Starting grid positions: {len(self.grid_positions)} drivers")
        self.pit_stops = self.extract_pit_stops()
        self.pit_out_times = self.extract_pit_out_times()
        print(f"   Pit stop counts extracted for {len(self.pit_stops)} drivers")
        self.race_finishers = self.extract_race_finishers()
        self.timing_stream_arrays = self.extract_timing_position_stream()

        print("Generating animation frames...")
        self.generate_frames(driver_telemetry, driver_colors, driver_abbrevs, driver_teams)
        self.repair_frames()
        self.compute_fastest_lap()

    def get_frame(self, frame_index: int) -> Dict:
        if 0 <= frame_index < len(self.frames):
            return self.frames[frame_index]
        return {}

    def get_session_info(self) -> Dict:
        info: Dict[str, Any] = {}
        if self.session:
            info = {
                "event_name": self.session.event["EventName"],
                "round": self.session.event["RoundNumber"],
                "country": self.session.event["Country"],
                "location": self.session.event["Location"],
                "date": str(self.session.event["EventDate"]),
            }
        elif getattr(self, "_session_info_cache", None):
            info = dict(self._session_info_cache)

        # Total laps(lap X/Y)
        total_laps = info.get("total_laps")
        if not isinstance(total_laps, (int, float)) or int(total_laps) <= 0:
            total_laps = None
            if self.session is not None:
                try:
                    raw_total = getattr(self.session, "total_laps", None)
                    if raw_total is not None:
                        total_laps = int(raw_total)
                except Exception:
                    total_laps = None

            if (total_laps is None or total_laps <= 0) and self.frames:
                try:
                    last = self.frames[-1] if self.frames else {}
                    drivers = (last or {}).get("drivers", {}) or {}
                    from_last = max(
                        (int((d or {}).get("lap") or 0) for d in drivers.values()),
                        default=0,
                    )
                    if from_last > 0:
                        total_laps = from_last
                except Exception:
                    total_laps = None

            if total_laps is not None and int(total_laps) > 0:
                info["total_laps"] = int(total_laps)
        
        fl = getattr(self, "fastest_lap", None)
        if fl is not None:
            info["fastest_lap"] = fl
        elif "fastest_lap" not in info:
            info["fastest_lap"] = None
        
        return info

    def load_circuit_details(self) -> None:
        sidecar = RACE_CACHE_DIR / f"{self.year}_R{self.round_number}_circuit.json"
        try:
            if sidecar.exists():
                data = json.loads(sidecar.read_text())
            else:
                from fastf1 import mvapi

                session = self.session or fastf1.get_session(self.year, self.round_number, self.session_type)
                try:
                    key = session.session_info["Meeting"]["Circuit"]["Key"]
                except Exception:
                    session.load(laps=False, telemetry=False, weather=False, messages=False)
                    key = session.session_info["Meeting"]["Circuit"]["Key"]
                info = mvapi.get_circuit_info(year=self.year, circuit_key=key)
                if info is None:
                    return
                data = {
                    "rotation": float(info.rotation),
                    "corners": [
                        {
                            "number": int(row["Number"]),
                            "letter": str(row["Letter"] or ""),
                            "x": float(row["X"]),
                            "y": float(row["Y"]),
                            "angle": float(row["Angle"]),
                        }
                        for _, row in info.corners.iterrows()
                    ],
                }
                RACE_CACHE_DIR.mkdir(parents=True, exist_ok=True)
                sidecar.write_text(json.dumps(data))
            self.circuit_rotation = data.get("rotation")
            self.corners = data.get("corners") or []
        except Exception as exc:
            print(f"Circuit details unavailable: {exc}")

    def get_circuit_info(self) -> Dict:
        return self.circuit_info

    def get_track_boundaries(self):
        empty = {
            "inner": {"x": [], "y": []},
            "outer": {"x": [], "y": []},
            "center": {"x": [], "y": []},
            "corridor_width_m": 0.0,
            "drs_zones": [],
            "sector_splits": [],
            "finish_line": {"x": [], "y": []},
            "pit_lane": {"x": [], "y": []},
        }

        if hasattr(self, 'x_inner') and self.x_inner is not None and len(self.x_inner) > 0:
            cw = float(getattr(self, "track_corridor_width_m", 220.0))
            xi = self.x_inner.tolist() if hasattr(self.x_inner, 'tolist') else list(self.x_inner)
            yi = self.y_inner.tolist() if hasattr(self.y_inner, 'tolist') else list(self.y_inner)
            xo = self.x_outer.tolist() if hasattr(self.x_outer, 'tolist') else list(self.x_outer)
            yo = self.y_outer.tolist() if hasattr(self.y_outer, 'tolist') else list(self.y_outer)
            finish = {"x": [float(xi[0]), float(xo[0])], "y": [float(yi[0]), float(yo[0])]}
            return {
                "inner": {"x": xi, "y": yi},
                "outer": {"x": xo, "y": yo},
                "center": {
                    "x": self.x_ref.tolist() if hasattr(self.x_ref, 'tolist') else list(self.x_ref),
                    "y": self.y_ref.tolist() if hasattr(self.y_ref, 'tolist') else list(self.y_ref),
                },
                "corridor_width_m": cw,
                "drs_zones": getattr(self, 'drs_zones', []),
                "sector_splits": getattr(self, 'sector_splits', []) or [],
                "finish_line": finish,
                "pit_lane": getattr(self, 'pit_lane', None) or {"x": [], "y": []},
                "rotation": getattr(self, 'circuit_rotation', None),
                "corners": getattr(self, 'corners', []) or [],
            }
        
        return empty

    def get_cache_filename(self) -> str:
        RACE_CACHE_DIR.mkdir(parents=True, exist_ok=True)
        return str(RACE_CACHE_DIR / f"{self.year}_R{self.round_number}_{self.session_type}.pkl")

    def save_cache(self):
        cache_file = self.get_cache_filename()
        track_geom = None
        if hasattr(self, 'x_inner') and self.x_inner is not None and len(self.x_inner) > 0:
            track_geom = {
                'x_ref': np.asarray(self.x_ref, dtype=float).tolist(),
                'y_ref': np.asarray(self.y_ref, dtype=float).tolist(),
                'x_inner': np.asarray(self.x_inner, dtype=float).tolist(),
                'y_inner': np.asarray(self.y_inner, dtype=float).tolist(),
                'x_outer': np.asarray(self.x_outer, dtype=float).tolist(),
                'y_outer': np.asarray(self.y_outer, dtype=float).tolist(),
                'drs_zones': getattr(self, 'drs_zones', []),
                'sector_splits': getattr(self, 'sector_splits', []) or [],
                'pit_lane': self.pit_lane,
                'corridor_width_m': float(getattr(self, 'track_corridor_width_m', 220.0)),
            }
        
        temporary_path = None
        try:
            with NamedTemporaryFile(dir=RACE_CACHE_DIR, delete=False) as f:
                temporary_path = Path(f.name)
                pickle.dump({
                    'frames': self.frames,
                    'drivers': self.drivers,
                    'circuit_info': self.circuit_info,
                    'session_info': self.get_session_info(),
                    'track_geom': track_geom,
                    'grid_positions': getattr(self, 'grid_positions', {}) or {},
                    'pit_stops': getattr(self, 'pit_stops', {}) or {},
                    'pit_out_times': getattr(self, 'pit_out_times', {}) or {},
                    'fastest_lap': getattr(self, 'fastest_lap', None),
                    'circuit_rotation': self.circuit_rotation,
                    'corners': self.corners,
                }, f, protocol=pickle.HIGHEST_PROTOCOL)
            os.replace(temporary_path, cache_file)
        finally:
            if temporary_path is not None:
                temporary_path.unlink(missing_ok=True)

        print(f"Saved cache to {cache_file}")
