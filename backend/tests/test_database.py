import unittest
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock, patch

from app.core.database import (
    connect_to_mongodb,
    get_screening_history,
    save_screening_report,
    upsert_google_user,
)


class FakeCollection:
    def __init__(self):
        self.document = None
        self.update_filter = None
        self.update_document = None

    async def insert_one(self, document):
        self.document = document

    async def update_one(self, filter_document, update_document, upsert=False):
        self.update_filter = filter_document
        self.update_document = update_document
        self.upsert = upsert

    def find(self, filter_document, projection):
        self.find_filter = filter_document
        self.projection = projection
        return FakeCursor(self)


class FakeCursor:
    def __init__(self, collection):
        self.collection = collection

    def sort(self, key, direction):
        self.sort_options = (key, direction)
        return self

    def limit(self, count):
        self.limit_count = count
        return self

    def __aiter__(self):
        async def documents():
            if self.collection.document:
                yield self.collection.document

        return documents()


class FakeDatabase:
    def __init__(self, collection):
        self.collection = collection

    def __getitem__(self, name):
        if name not in {"screening_reports", "users"}:
            raise AssertionError(f"Unexpected collection: {name}")
        return self.collection


class SaveScreeningReportTests(unittest.IsolatedAsyncioTestCase):
    async def test_missing_uri_disables_database_connection(self):
        with patch.dict("os.environ", {"MONGODB_URI": ""}):
            self.assertFalse(await connect_to_mongodb())

    async def test_configured_connection_checks_mongodb_ping(self):
        collection = MagicMock()
        collection.create_index = AsyncMock()
        database = MagicMock()
        database.command = AsyncMock()
        database.__getitem__.return_value = collection
        with (
            patch.dict("os.environ", {"MONGODB_URI": "mongodb://configured"}),
            patch("app.core.database.get_database", return_value=database),
        ):
            self.assertTrue(await connect_to_mongodb())

        database.command.assert_awaited_once_with("ping")
        collection.create_index.assert_awaited_once_with(
            [("user_id", 1), ("created_at", -1)],
            name="screening_history_owner_created",
        )

    async def test_saves_analysis_without_resume_identifiers_or_evidence(self):
        collection = FakeCollection()
        result = {
            "filename": "candidate.pdf",
            "contact": {"email": "candidate@example.com"},
            "job_description": "Private job description",
            "resume_text": "Private resume text",
            "scores": {"final_score": 80},
            "skills": {
                "matched": [
                    {
                        "skill": "Python",
                        "category": "Programming",
                        "match_type": "EXACT",
                        "confidence": 0.98,
                        "evidence": "Private resume excerpt",
                    }
                ],
                "missing": [],
                "all_candidate_skills": [{"skill": "Secret skill"}],
            },
            "ats_report": {"overall_score": 90},
            "improvements": [],
            "recommended_templates": [],
            "processing_time_ms": 100,
        }

        with patch("app.core.database.get_database", return_value=FakeDatabase(collection)):
            await save_screening_report(result, user_id="google-sub-123")

        self.assertIsNotNone(collection.document)
        self.assertEqual(collection.document["user_id"], "google-sub-123")
        self.assertNotIn("filename", collection.document)
        self.assertNotIn("contact", collection.document)
        self.assertNotIn("job_description", collection.document)
        self.assertNotIn("resume_text", collection.document)
        self.assertEqual(
            collection.document["skills"]["matched"],
            [
                {
                    "skill": "Python",
                    "category": "Programming",
                    "match_type": "EXACT",
                    "confidence": 0.98,
                }
            ],
        )
        self.assertEqual(collection.document["skills"]["missing"], [])
        self.assertIn("created_at", collection.document)

    async def test_upserts_google_user_by_verified_subject(self):
        collection = FakeCollection()
        with patch("app.core.database.get_database", return_value=FakeDatabase(collection)):
            user = await upsert_google_user(
                subject="google-sub-123",
                email="person@example.com",
                name="Example Person",
                picture="https://example.com/avatar.png",
            )

        self.assertEqual(collection.update_filter, {"_id": "google-sub-123"})
        self.assertTrue(collection.upsert)
        self.assertEqual(collection.update_document["$set"]["email"], "person@example.com")
        self.assertEqual(user["id"], "google-sub-123")

    async def test_screening_history_filters_to_owner_and_returns_minimized_reports(self):
        collection = FakeCollection()
        collection.document = {
            "user_id": "google-sub-123",
            "created_at": datetime(2026, 12, 6, tzinfo=timezone.utc),
            "scores": {"final_score": 82},
        }
        with patch("app.core.database.get_database", return_value=FakeDatabase(collection)):
            reports = await get_screening_history("google-sub-123", limit=10)

        self.assertEqual(collection.find_filter, {"user_id": "google-sub-123"})
        self.assertEqual(collection.projection["_id"], 0)
        self.assertNotIn("user_id", collection.projection)
        self.assertEqual(reports[0]["created_at"], "2026-12-06T00:00:00+00:00")
