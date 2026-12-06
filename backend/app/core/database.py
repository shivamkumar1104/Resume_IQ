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

    database = get_database()
    await database.command("ping")
    await database["screening_reports"].create_index(
        [("user_id", 1), ("created_at", -1)],
        name="screening_history_owner_created",
    )
    return True


async def save_screening_report(result: dict[str, Any], user_id: str) -> None:
    """Persist a minimized screening report associated with its authenticated owner."""
    skills = result["skills"]
    skill_fields = ("skill", "category", "match_type", "confidence")

    document = {
        "user_id": user_id,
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


async def upsert_google_user(
    subject: str,
    email: str,
    name: str = "",
    picture: str = "",
) -> dict[str, str]:
    """Create or refresh a user keyed by Google's verified immutable subject."""
    database = get_database()
    now = datetime.now(timezone.utc)
    await database["users"].update_one(
        {"_id": subject},
        {
            "$set": {
                "email": email,
                "name": name,
                "picture": picture,
                "updated_at": now,
            },
            "$setOnInsert": {"created_at": now},
        },
        upsert=True,
    )
    return {"id": subject, "email": email, "name": name, "picture": picture}


async def get_screening_history(user_id: str, limit: int = 50) -> list[dict[str, Any]]:
    """Read only the requesting user's minimized history, newest first."""
    cursor = (
        get_database()["screening_reports"]
        .find(
            {"user_id": user_id},
            {
                "_id": 0,
                "scores": 1,
                "skills": 1,
                "ats_report": 1,
                "improvements": 1,
                "recommended_templates": 1,
                "processing_time_ms": 1,
                "created_at": 1,
            },
        )
        .sort("created_at", -1)
        .limit(limit)
    )
    reports = []
    async for report in cursor:
        report["created_at"] = report["created_at"].isoformat()
        reports.append(report)
    return reports


async def close_mongodb_connection() -> None:
    """Close the shared MongoDB client when the application shuts down."""
    global _client

    if _client is not None:
        await _client.close()
        _client = None
