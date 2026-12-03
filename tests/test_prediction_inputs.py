"""
Tests for unknown prediction inputs (#77): an unknown circuit or compound is refused instead
of being predicted with made-up values, and drivers or teams the model has no data for are
flagged in the response.

Run from the repository root with the backend venv:
    backend/.venv/bin/python -m unittest tests.test_prediction_inputs
"""

import os
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend", "src"))

from fastapi.testclient import TestClient

import main

class PredictionInputTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(main.app)

    def test_current_grid_and_circuits_are_all_known(self):
        self.assertEqual([d["driver_ref"] for d in main.DRIVERS_2026 if main.unknown_inputs(d)], [])
        self.assertEqual([c for c in main.CIRCUIT_LOCATIONS if c not in main.CIRCUITS], [])

    def test_known_inputs_predict_with_nothing_flagged(self):
        r = self.client.get("/api/predict/lap", params={"circuit_ref": "monza", "lap": 5, "compound": "medium"})
        self.assertEqual(r.status_code, 200)
        rows = r.json()
        self.assertEqual(len(rows), len(main.DRIVERS_2026))
        self.assertTrue(all(row["unknown_inputs"] == [] for row in rows))

    def test_unknown_circuit_is_refused(self):
        for path, params in [
            ("/api/predict/lap", {"circuit_ref": "not_a_circuit", "lap": 1}),
            ("/api/predict/lap1", {"circuit_ref": "not_a_circuit"}),
            ("/api/predict/race", {"circuit_ref": "not_a_circuit", "total_laps": 3}),
        ]:
            r = self.client.get(path, params=params)
            self.assertEqual(r.status_code, 404, path)
            self.assertIn("not_a_circuit", r.json()["detail"])

    def test_unknown_compound_is_refused(self):
        for compound in ("C3", "UNKNOWN", "softest"):
            r = self.client.get("/api/predict/lap", params={"circuit_ref": "monza", "lap": 1, "compound": compound})
            self.assertEqual(r.status_code, 422, compound)

    def test_race_without_known_lap_count_needs_total_laps(self):
        # In the model's data but not in CIRCUIT_LOCATIONS
        ref = next(c for c in main.CIRCUITS if c not in main.CIRCUIT_LOCATIONS)
        self.assertEqual(self.client.get("/api/predict/race", params={"circuit_ref": ref}).status_code, 422)
        r = self.client.get("/api/predict/race", params={"circuit_ref": ref, "total_laps": 3})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.json()[0]["laps"]), 3)

    def test_unknown_driver_and_team_are_flagged(self):
        rookie = {"driver_ref": "new_rookie", "constructor_ref": "new_team", "constructor_id": "new_team",
                  "grid": 23, "quali": 23}
        with mock.patch.object(main, "DRIVERS_2026", main.DRIVERS_2026 + [rookie]):
            r = self.client.get("/api/predict/race", params={"circuit_ref": "monza", "total_laps": 2})
        self.assertEqual(r.status_code, 200)
        flagged = {row["driver"]: row["unknown_inputs"] for row in r.json() if row["unknown_inputs"]}
        self.assertEqual(flagged, {"new_rookie": ["driver", "constructor"]})

if __name__ == "__main__":
    unittest.main()
