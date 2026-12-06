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

    def test_cors_allows_explicit_local_frontend_with_credentials(self):
        with (
            patch("app.main.connect_to_mongodb", new_callable=AsyncMock, return_value=False),
            patch("app.main.close_mongodb_connection", new_callable=AsyncMock),
            TestClient(app) as client,
        ):
            response = client.options(
                "/auth/google",
                headers={
                    "Origin": "http://localhost:5173",
                    "Access-Control-Request-Method": "POST",
                    "Access-Control-Request-Headers": "content-type",
                },
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.headers["access-control-allow-origin"],
            "http://localhost:5173",
        )
        self.assertEqual(response.headers["access-control-allow-credentials"], "true")

    def test_tailoring_applies_only_user_confirmed_missing_skills(self):
        resume_text = (
            "Skills\nPython\n\nExperience\n"
            "Worked on a data pipeline for 4 internal teams.\n"
        )
        with (
            patch("app.main.connect_to_mongodb", new_callable=AsyncMock, return_value=False),
            patch("app.main.close_mongodb_connection", new_callable=AsyncMock),
            patch("app.main.extract_text", return_value=resume_text),
            TestClient(app) as client,
        ):
            response = client.post(
                "/api/tailor",
                files={"resume": ("resume.txt", b"resume bytes", "text/plain")},
                data={
                    "job_description": "Python and Kubernetes experience is required.",
                    "confirmed_keywords": '["Kubernetes"]',
                },
            )

        self.assertEqual(response.status_code, 200)
        tailored = response.json()
        self.assertIn("Contributed to a data pipeline", tailored["tailored_text"])
        self.assertIn("Verified skills: Kubernetes", tailored["tailored_text"])
        self.assertEqual(tailored["keywords_added"], ["Kubernetes"])
        self.assertGreater(tailored["projected_score"], tailored["original_score"])
