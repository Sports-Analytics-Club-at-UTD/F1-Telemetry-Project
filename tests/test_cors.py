"""
Tests for CORS origins from the CORS_ORIGINS environment variable (#76).

Run from the repository root with the backend venv:
    backend/.venv/bin/python -m unittest tests.test_cors
"""

import importlib
import os
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend", "src"))

from fastapi.testclient import TestClient

from app.core.cors import DEV_ORIGINS, parse_cors_origins

class ParseCorsOriginsTests(unittest.TestCase):
    def test_unset_or_blank_means_dev_servers(self):
        self.assertEqual(parse_cors_origins(None), DEV_ORIGINS)
        self.assertEqual(parse_cors_origins(""), DEV_ORIGINS)
        self.assertEqual(parse_cors_origins("  , "), DEV_ORIGINS)

    def test_comma_separated_list_is_cleaned(self):
        value = " https://f1.example.com/ ,http://localhost:3000,,https://f1.example.com"
        self.assertEqual(parse_cors_origins(value), ["https://f1.example.com", "http://localhost:3000"])

class AppCorsTests(unittest.TestCase):
    def load_app(self, origins):
        env = {"CORS_ORIGINS": origins} if origins is not None else {}
        with mock.patch.dict(os.environ, env, clear=False), \
                mock.patch("dotenv.load_dotenv"):
            if origins is None:
                os.environ.pop("CORS_ORIGINS", None)
            import main
            main = importlib.reload(main)
        return TestClient(main.app)

    def preflight(self, client, origin):
        return client.options("/", headers={"Origin": origin, "Access-Control-Request-Method": "GET"})

    def test_deployed_origin_is_allowed(self):
        client = self.load_app("https://f1.example.com")
        r = self.preflight(client, "https://f1.example.com")
        self.assertEqual(r.headers.get("access-control-allow-origin"), "https://f1.example.com")
        self.assertNotEqual(self.preflight(client, "http://localhost:3000").status_code, 200)

    def test_localhost_is_the_default(self):
        client = self.load_app(None)
        r = self.preflight(client, "http://localhost:3000")
        self.assertEqual(r.headers.get("access-control-allow-origin"), "http://localhost:3000")
        self.assertNotEqual(self.preflight(client, "https://evil.example.com").status_code, 200)

if __name__ == "__main__":
    unittest.main()
