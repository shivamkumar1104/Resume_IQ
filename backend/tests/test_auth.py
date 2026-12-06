import unittest
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app.main import app
from app.routes.auth import create_session_token


class GoogleAuthRouteTests(unittest.TestCase):
    def setUp(self):
        self.env = patch.dict(
            "os.environ",
            {
                "GOOGLE_CLIENT_ID": "test-client-id.apps.googleusercontent.com",
                "JWT_SECRET": "test-only-secret-with-at-least-32-bytes",
                "AUTH_COOKIE_SECURE": "false",
                "AUTH_COOKIE_SAMESITE": "lax",
            },
        )
        self.env.start()
        self.addCleanup(self.env.stop)
        self.google_verification = patch(
            "app.routes.auth.id_token.verify_oauth2_token",
            return_value={
                "sub": "google-user-123",
                "email": "user@example.com",
                "email_verified": True,
                "name": "Example User",
                "picture": "https://example.com/avatar.png",
            },
        )
        self.google_verification.start()
        self.addCleanup(self.google_verification.stop)
        self.user_upsert = patch(
            "app.routes.auth.upsert_google_user",
            new_callable=AsyncMock,
            return_value={
                "id": "google-user-123",
                "email": "user@example.com",
                "name": "Example User",
                "picture": "https://example.com/avatar.png",
            },
        )
        self.user_upsert_mock = self.user_upsert.start()
        self.addCleanup(self.user_upsert.stop)

    def test_google_login_sets_http_only_cookie_and_me_returns_profile(self):
        with (
            patch("app.main.connect_to_mongodb", new_callable=AsyncMock, return_value=False),
            patch("app.main.close_mongodb_connection", new_callable=AsyncMock),
            TestClient(app) as client,
        ):
            response = client.post("/auth/google", json={"credential": "google-id-token"})
            profile_response = client.get("/auth/me")
            logout_response = client.post("/auth/logout")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["user"]["id"], "google-user-123")
        self.assertIn("access_token=", response.headers["set-cookie"])
        self.assertIn("httponly", response.headers["set-cookie"].lower())
        self.assertEqual(profile_response.status_code, 200)
        self.assertEqual(profile_response.json()["user"]["email"], "user@example.com")
        self.assertEqual(logout_response.status_code, 200)
        self.assertIn("max-age=0", logout_response.headers["set-cookie"].lower())

    def test_profile_and_history_require_authentication(self):
        with (
            patch("app.main.connect_to_mongodb", new_callable=AsyncMock, return_value=False),
            patch("app.main.close_mongodb_connection", new_callable=AsyncMock),
            TestClient(app) as client,
        ):
            profile_response = client.get("/auth/me")
            history_response = client.get("/api/history")

        self.assertEqual(profile_response.status_code, 401)
        self.assertEqual(profile_response.json()["detail"], "Not authenticated")
        self.assertEqual(history_response.status_code, 401)

    def test_unverified_google_email_is_rejected(self):
        self.google_verification.stop()
        self.google_verification = patch(
            "app.routes.auth.id_token.verify_oauth2_token",
            return_value={
                "sub": "google-user-123",
                "email": "user@example.com",
                "email_verified": False,
            },
        )
        self.google_verification.start()
        self.addCleanup(self.google_verification.stop)

        with (
            patch("app.main.connect_to_mongodb", new_callable=AsyncMock, return_value=False),
            patch("app.main.close_mongodb_connection", new_callable=AsyncMock),
            TestClient(app) as client,
        ):
            response = client.post("/auth/google", json={"credential": "google-id-token"})

        self.assertEqual(response.status_code, 401)
        self.user_upsert_mock.assert_not_awaited()

    def test_invalid_session_cookie_is_rejected(self):
        with (
            patch("app.main.connect_to_mongodb", new_callable=AsyncMock, return_value=False),
            patch("app.main.close_mongodb_connection", new_callable=AsyncMock),
            TestClient(app) as client,
        ):
            client.cookies.set("access_token", "invalid-token")
            response = client.get("/auth/me")

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json()["detail"], "Invalid or expired session")

    def test_authenticated_history_is_scoped_to_the_session_user(self):
        user = {
            "id": "google-user-123",
            "email": "user@example.com",
            "name": "Example User",
            "picture": "",
        }
        token = create_session_token(user)
        with (
            patch("app.main.connect_to_mongodb", new_callable=AsyncMock, return_value=False),
            patch("app.main.close_mongodb_connection", new_callable=AsyncMock),
            patch("app.main.get_screening_history", new_callable=AsyncMock, return_value=[]) as history,
            TestClient(app) as client,
        ):
            app.state.database_status = "connected"
            client.cookies.set("access_token", token)
            response = client.get("/api/history?limit=10")

        self.assertEqual(response.status_code, 200)
        history.assert_awaited_once_with("google-user-123", limit=10)


if __name__ == "__main__":
    unittest.main()
