"""
Tests for the track map fixes (#74): DRS zones found from telemetry, rotation from FastF1's
circuit info, a track outline for qualifying, and geometry failures handled.

Run from the repository root with the backend venv:
    backend/.venv/bin/python -m unittest tests.test_track_map
"""

import os
import sys
import unittest
from unittest import mock

import numpy as np
import pandas as pd

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend", "src"))

from processor import F1DataProcessor
from track import detect_drs_zones, lap_track_geometry
from app.services.telemetry_service import TelemetryService

def drs_laps(zones, laps=40, points=1000, drs_laps_share=0.5, seed=0):
    """Made-up laps: DRS open inside `zones` on some laps, eligible or off elsewhere."""
    rng = np.random.default_rng(seed)
    rel, drs = [], []
    for lap in range(laps):
        r = np.sort(rng.uniform(0.0, 1.0, points))
        d = np.where(rng.uniform(size=points) < 0.5, 0, 8).astype(float)
        if lap < laps * drs_laps_share:
            for start, end in zones:
                inside = (r >= start) & (r < end) if start < end else (r >= start) | (r < end)
                d[inside] = 12
        rel.append(r)
        drs.append(d)
    return np.concatenate(rel), np.concatenate(drs)

def circle_lap(n=600, radius=3000.0):
    t = np.linspace(0, 2 * np.pi, n, endpoint=False)
    tel = pd.DataFrame({"X": radius * np.cos(t), "Y": radius * np.sin(t)})
    lap = mock.Mock()
    lap.get_telemetry.return_value = tel
    lap.get.return_value = None
    return lap

class DrsZoneTests(unittest.TestCase):
    def test_finds_zones(self):
        rel, drs = drs_laps([(0.2, 0.3), (0.6, 0.72)])
        zones = detect_drs_zones(rel, drs)
        self.assertEqual(len(zones), 2)
        for zone, (start, end) in zip(zones, [(0.2, 0.3), (0.6, 0.72)]):
            self.assertAlmostEqual(zone["start"], start, delta=0.01)
            self.assertAlmostEqual(zone["end"], end, delta=0.01)

    def test_zone_across_the_line_stays_whole(self):
        rel, drs = drs_laps([(0.9, 0.05), (0.4, 0.5)])
        zones = detect_drs_zones(rel, drs)
        self.assertEqual(len(zones), 2)
        across = [z for z in zones if z["start"] > z["end"]]
        self.assertEqual(len(across), 1)
        self.assertAlmostEqual(across[0]["start"], 0.9, delta=0.01)
        self.assertAlmostEqual(across[0]["end"], 0.05, delta=0.01)

    def test_works_when_few_laps_had_drs(self):
        rel, drs = drs_laps([(0.2, 0.3)], drs_laps_share=0.1)
        self.assertEqual(len(detect_drs_zones(rel, drs)), 1)

    def test_no_drs_means_no_zones(self):
        rel, drs = drs_laps([(0.2, 0.3)], drs_laps_share=0.0)
        self.assertEqual(detect_drs_zones(rel, drs), [])
        self.assertEqual(detect_drs_zones(np.array([]), np.array([])), [])

    def test_ignores_bad_samples(self):
        rel, drs = drs_laps([(0.2, 0.3)])
        rel = np.concatenate([rel, [np.nan, -1.0, 2.0]])
        drs = np.concatenate([drs, [12, 12, 12]])
        self.assertEqual(len(detect_drs_zones(rel, drs)), 1)

class TrackGeometryTests(unittest.TestCase):
    def test_failure_returns_none(self):
        lap = mock.Mock()
        lap.get_telemetry.return_value = pd.DataFrame({"X": [], "Y": []})
        self.assertIsNone(lap_track_geometry(lap))
        lap.get_telemetry.side_effect = RuntimeError("no data")
        self.assertIsNone(lap_track_geometry(lap))

    def test_good_lap_gives_lines(self):
        result = lap_track_geometry(circle_lap())
        self.assertIsNotNone(result)
        self.assertEqual(len(result), 7)

class RotationTests(unittest.TestCase):
    def test_rotation_comes_from_circuit_info(self):
        with mock.patch("processor.fastf1.Cache.enable_cache"):
            p = F1DataProcessor(2024, 11, "R")
        # An older cache stored the first-to-last-sample bearing
        p.circuit_info = {"rotation": 37.2, "bounds": {"min_x": 0}}
        p.circuit_rotation = 90.0
        self.assertEqual(p.get_circuit_info(), {"rotation": 90.0, "bounds": {"min_x": 0}})

class QualifyingOutlineTests(unittest.TestCase):
    def test_qualifying_has_outline_drs_and_rotation(self):
        session = mock.Mock()
        session.laps.pick_fastest.return_value = circle_lap()
        info = mock.Mock()
        info.rotation = 92.0
        info.corners = pd.DataFrame([{"Number": 1, "Letter": "", "X": 10.0, "Y": 20.0, "Angle": 45.0}])
        session.get_circuit_info.return_value = info

        rel, drs = drs_laps([(0.1, 0.2)], laps=10)
        frames = [{"telemetry": {"rel_dist": r, "drs": d}} for r, d in zip(rel, drs)]
        payload = {"VER": {"segments": {"Q1": frames, "Q2": [], "Q3": []}}}

        tb = TelemetryService.qualifying_track_boundaries(session, payload)
        self.assertGreater(len(tb["inner"]["x"]), 100)
        self.assertEqual(len(tb["inner"]["x"]), len(tb["outer"]["x"]))
        self.assertGreater(tb["corridor_width_m"], 0)
        self.assertEqual(len(tb["drs_zones"]), 1)
        self.assertEqual(tb["rotation"], 92.0)
        self.assertEqual(tb["corners"][0]["number"], 1)

    def test_missing_circuit_info_still_gives_outline(self):
        session = mock.Mock()
        session.laps.pick_fastest.return_value = circle_lap()
        session.get_circuit_info.side_effect = KeyError("Meeting")
        tb = TelemetryService.qualifying_track_boundaries(session, {})
        self.assertGreater(len(tb["center"]["x"]), 100)
        self.assertIsNone(tb["rotation"])
        self.assertEqual(tb["drs_zones"], [])

if __name__ == "__main__":
    unittest.main()
