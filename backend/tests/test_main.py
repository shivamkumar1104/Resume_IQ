import unittest
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient
from pymongo.errors import ServerSelectionTimeoutError

from app.main import app


class HealthCheckTests(unittest.TestCase):
    def test_mongodb_outage_keeps_api_available_and_reports_degraded_health(self):
        with (
            patch(
                "app.main.connect_to_mongodb",
                side_effect=ServerSelectionTimeoutError("unavailable"),
            ),
            patch("app.main.close_mongodb_connection", new_callable=AsyncMock),
            TestClient(app) as client,
        ):
            response = client.get("/api/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "degraded")
        self.assertEqual(response.json()["database"], "unavailable")
