"""Shared asynchronous MongoDB connection helpers."""

from datetime import datetime, timezone
import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from pymongo import AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase

load_dotenv(Path(__file__).resolve().parents[2] / ".env")

_client: AsyncMongoClient | None = None


def get_database() -> AsyncDatabase:
    """Return the configured MongoDB database."""
    global _client

    uri = os.getenv("MONGODB_URI", "").strip()
    if not uri:
        raise RuntimeError("MONGODB_URI must be set to connect to MongoDB.")

    database_name = os.getenv("MONGODB_DATABASE", "resumeiq").strip()
    if not database_name:
        raise RuntimeError("MONGODB_DATABASE cannot be empty.")

    if _client is None:
        _client = AsyncMongoClient(uri, serverSelectionTimeoutMS=5000)

    return _client[database_name]


async def connect_to_mongodb() -> bool:
    """Check that MongoDB is reachable using the configured connection."""
    if not os.getenv("MONGODB_URI", "").strip():
        return False

    await get_database().command("ping")
    return True


async def save_screening_report(result: dict[str, Any]) -> None:
    """Persist an analysis report without resume text or identifying details."""
    skills = result["skills"]
    skill_fields = ("skill", "category", "match_type", "confidence")

    document = {
        "created_at": datetime.now(timezone.utc),
        "scores": result["scores"],
        "skills": {
            "matched": [
                {key: item[key] for key in skill_fields if key in item}
                for item in skills["matched"]
            ],
            "missing": [
                {key: item[key] for key in skill_fields if key in item}
                for item in skills["missing"]
            ],
        },
        "ats_report": result["ats_report"],
        "improvements": result["improvements"],
        "recommended_templates": result["recommended_templates"],
        "processing_time_ms": result["processing_time_ms"],
    }

    await get_database()["screening_reports"].insert_one(document)


async def close_mongodb_connection() -> None:
    """Close the shared MongoDB client when the application shuts down."""
    global _client

    if _client is not None:
        await _client.close()
        _client = None
