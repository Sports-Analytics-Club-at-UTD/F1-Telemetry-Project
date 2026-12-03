"""
Tests for error handling (#75): clients get generic messages, the details go to the log,
and failures are no longer swallowed silently.

Run from the repository root with the backend venv:
    backend/.venv/bin/python -m unittest tests.test_error_handling
"""

import os
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend", "src"))

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import replay as replay_api
from app.api import session as session_api
from app.api import standings as standings_api
from app.api import ws as ws_api
from app.services.telemetry_service import SessionDataUnavailable

SECRET = "/Users/someone/.venv/lib/python3.13/site-packages/fastf1/core.py: KeyError 'Meeting'"

def client_for(*routers):
    app = FastAPI()
    for router in routers:
        app.include_router(router)
    return TestClient(app)

class SessionEndpointTests(unittest.TestCase):
    def setUp(self):
        self.client = client_for(session_api.router)
        self.telemetry = mock.Mock()
        patcher = mock.patch.object(session_api, "telemetry_service", self.telemetry)
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_load_failure_is_generic_and_logged(self):
        self.telemetry.load_session.side_effect = RuntimeError(SECRET)
        with self.assertLogs("app.api.session", level="ERROR") as logs:
            r = self.client.post("/api/simulation/load-session", json={"year": 2024, "round_number": 11})
        self.assertEqual(r.status_code, 500)
        self.assertEqual(r.json()["detail"], "Could not load the session")
        self.assertNotIn("site-packages", r.text)
        self.assertIn(SECRET, "\n".join(logs.output))

    def test_no_data_message_still_reaches_the_user(self):
        self.telemetry.load_session.side_effect = SessionDataUnavailable("No timing data for this session yet.")
        r = self.client.post("/api/simulation/load-session", json={"year": 2026, "round_number": 1})
        self.assertEqual(r.status_code, 404)
        self.assertEqual(r.json()["detail"], "No timing data for this session yet.")

    def test_other_endpoints_are_generic(self):
        self.telemetry.get_ref_lap_profile.side_effect = RuntimeError(SECRET)
        self.telemetry.get_weekend.side_effect = RuntimeError(SECRET)
        self.telemetry.list_rounds.side_effect = RuntimeError(SECRET)
        with self.assertLogs("app.api.session", level="ERROR"):
            responses = [
                self.client.get("/api/simulation/ref-lap-profile", params={"year": 2024, "round_number": 11}),
                self.client.get("/api/simulation/weekend", params={"year": 2024}),
                self.client.get("/api/simulation/sessions/2024"),
            ]
        for r in responses:
            self.assertEqual(r.status_code, 500)
            self.assertNotIn("site-packages", r.text)

class OtherEndpointTests(unittest.TestCase):
    def test_lap_analysis_hides_unexpected_errors(self):
        telemetry = mock.Mock()
        telemetry.lap_breakdown.side_effect = RuntimeError(SECRET)
        with mock.patch.object(replay_api, "telemetry_service", telemetry), \
                self.assertLogs("app.api.replay", level="ERROR"):
            r = client_for(replay_api.router).get("/api/simulation/lap-analysis", params={"code": "44"})
        self.assertEqual(r.status_code, 500)
        self.assertNotIn("site-packages", r.text)

    def test_lap_analysis_without_a_race_is_404(self):
        telemetry = mock.Mock()
        telemetry.lap_breakdown.side_effect = SessionDataUnavailable("Load a race in the simulation first")
        with mock.patch.object(replay_api, "telemetry_service", telemetry):
            r = client_for(replay_api.router).get("/api/simulation/lap-analysis", params={"code": "44"})
        self.assertEqual(r.status_code, 404)
        self.assertEqual(r.json()["detail"], "Load a race in the simulation first")

    def test_standings_failure_is_generic(self):
        standings = mock.Mock()
        standings.season.side_effect = RuntimeError(SECRET)
        with mock.patch.object(standings_api, "standings_service", standings), \
                self.assertLogs("app.api.standings", level="ERROR"):
            r = client_for(standings_api.router).get("/api/standings/drivers", params={"year": 2024})
        self.assertEqual(r.status_code, 502)
        self.assertEqual(r.json()["detail"], "Standings source unavailable")

class ReplayWebSocketTests(unittest.TestCase):
    def test_errors_are_logged(self):
        replay = mock.Mock()
        replay.tick.side_effect = RuntimeError("tick broke")
        manager = mock.AsyncMock()

        async def accept(websocket):
            await websocket.accept()

        manager.connect.side_effect = accept
        with mock.patch.object(ws_api, "replay_service", replay), \
                mock.patch.object(ws_api, "stream_manager", manager), \
                self.assertLogs("app.api.ws", level="ERROR") as logs:
            client = client_for(ws_api.router)
            with client.websocket_connect("/ws/replay"):
                pass
        self.assertIn("tick broke", "\n".join(logs.output))
        manager.disconnect.assert_awaited()

if __name__ == "__main__":
    unittest.main()
