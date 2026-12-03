"""
Tests for the driver insights endpoint (#73): drivers can be asked for by car number or
3-letter code, and the response carries real tyre life instead of a made-up degradation.

Run from the repository root with the backend venv:
    backend/.venv/bin/python -m unittest tests.test_driver_insights
"""

import os
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend", "src"))

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import insights as insights_api
from app.services.insights_service import InsightsService

FRAME = {
    "drivers": {
        "44": {"abbrev": "HAM", "speed": 301.5, "gear": 8, "throttle": 100.0, "brake": 0.0,
               "drs": 12, "compound": "MEDIUM", "tyre_life": 14, "x": 1.0, "y": 2.0, "lap": 20, "position": 2},
        "1": {"abbrev": "VER", "speed": 298.0, "gear": 7, "throttle": 95.0, "brake": 0.0,
              "drs": 0, "compound": "HARD", "tyre_life": None, "x": 3.0, "y": 4.0, "lap": 20, "position": 1},
    }
}

class DriverInsightServiceTests(unittest.TestCase):
    def setUp(self):
        self.service = InsightsService()

    def test_finds_driver_by_code(self):
        out = self.service.build_driver_insight(FRAME, "ham")
        self.assertEqual(out["driver"], "HAM")
        self.assertEqual(out["number"], "44")
        self.assertEqual(out["telemetry"]["speed"], 301.5)

    def test_finds_driver_by_number_including_single_digit(self):
        out = self.service.build_driver_insight(FRAME, "1")
        self.assertEqual(out["driver"], "VER")
        self.assertEqual(out["number"], "1")

    def test_unknown_driver_has_no_telemetry(self):
        out = self.service.build_driver_insight(FRAME, "XYZ")
        self.assertIsNone(out["telemetry"])
        self.assertIsNone(out["number"])

    def test_no_frame_has_no_telemetry(self):
        self.assertIsNone(self.service.build_driver_insight(None, "HAM")["telemetry"])

    def test_tyre_life_is_passed_through_and_degradation_is_gone(self):
        telemetry = self.service.build_driver_insight(FRAME, "HAM")["telemetry"]
        self.assertEqual(telemetry["tyre_life"], 14)
        self.assertEqual(telemetry["compound"], "MEDIUM")
        self.assertNotIn("estimated_degradation", telemetry)

    def test_missing_tyre_life_is_none_not_zero(self):
        self.assertIsNone(self.service.build_driver_insight(FRAME, "VER")["telemetry"]["tyre_life"])

    def test_track_positions_include_code(self):
        drivers = self.service.build_track_positions(FRAME)["drivers"]
        self.assertEqual([d["abbrev"] for d in drivers], ["VER", "HAM"])

class DriverInsightEndpointTests(unittest.TestCase):
    def setUp(self):
        app = FastAPI()
        app.include_router(insights_api.router)
        self.client = TestClient(app)
        replay = mock.Mock()
        replay.snapshot.return_value = {"current_frame": 0, "total_frames": 1}
        telemetry = mock.Mock()
        telemetry.get_frame.return_value = FRAME
        patches = [
            mock.patch.object(insights_api, "replay_service", replay),
            mock.patch.object(insights_api, "telemetry_service", telemetry),
        ]
        for p in patches:
            p.start()
            self.addCleanup(p.stop)

    def test_single_digit_number_is_accepted(self):
        r = self.client.get("/api/insights/driver", params={"driver": "1"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["driver"], "VER")

    def test_code_is_accepted(self):
        r = self.client.get("/api/insights/driver", params={"driver": "HAM"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["number"], "44")

    def test_bad_input_is_rejected(self):
        for bad in ("", "HAMI", "H-1"):
            r = self.client.get("/api/insights/driver", params={"driver": bad})
            self.assertEqual(r.status_code, 422, bad)

if __name__ == "__main__":
    unittest.main()
