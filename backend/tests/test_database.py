import unittest
from unittest.mock import AsyncMock, patch

from app.core.database import connect_to_mongodb, save_screening_report


class FakeCollection:
    def __init__(self):
        self.document = None

    async def insert_one(self, document):
        self.document = document


class FakeDatabase:
    def __init__(self, collection):
        self.collection = collection

    def __getitem__(self, name):
        if name != "screening_reports":
            raise AssertionError(f"Unexpected collection: {name}")
        return self.collection


class SaveScreeningReportTests(unittest.IsolatedAsyncioTestCase):
    async def test_missing_uri_disables_database_connection(self):
        with patch.dict("os.environ", {"MONGODB_URI": ""}):
            self.assertFalse(await connect_to_mongodb())

    async def test_configured_connection_checks_mongodb_ping(self):
        database = AsyncMock()
        with (
            patch.dict("os.environ", {"MONGODB_URI": "mongodb://configured"}),
            patch("app.core.database.get_database", return_value=database),
        ):
            self.assertTrue(await connect_to_mongodb())

        database.command.assert_awaited_once_with("ping")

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
            await save_screening_report(result)

        self.assertIsNotNone(collection.document)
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
