"""FastAPI Main Server - Resume Intelligence Platform v3.0"""

import logging
import time
import os
import json
from contextlib import asynccontextmanager
from pathlib import Path
import sys
from fastapi import Depends, FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pymongo.errors import PyMongoError

MAX_RESUME_BYTES = 10 * 1024 * 1024
MAX_JOB_DESCRIPTION_CHARS = 20_000

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

from app.core.database import (
    close_mongodb_connection,
    connect_to_mongodb,
    get_screening_history,
    save_screening_report,
)
from app.routes.auth import (
    get_current_user,
    get_optional_current_user,
    router as auth_router,
)
from app.services.ingester import extract_text, extract_text_from_pdf
from app.services.parser import (
    count_projects,
    extract_contact_info,
    extract_experience_summary,
)
from app.services.skill_engine import UniversalSkillEngine
from app.services.scorer import ScorerService
from app.services.template_engine import TemplateEngine, COMPANY_TEMPLATES
from app.services.optimizer import ResumeOptimizer
from app.services.ats_engine import ATSEngine
from app.schemas.screening import ScreeningResult

# Initialize AI engines
skill_engine = UniversalSkillEngine()
scorer_service = ScorerService()
template_engine = TemplateEngine()
optimizer = ResumeOptimizer()
ats_engine = ATSEngine()
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        try:
            if await connect_to_mongodb():
                app.state.database_status = "connected"
            else:
                app.state.database_status = "not_configured"
                logger.warning(
                    "MONGODB_URI is not configured; screening reports will not be persisted."
                )
        except PyMongoError as exc:
            app.state.database_status = "unavailable"
            logger.warning(
                "MongoDB connectivity check failed (%s); reports will not be persisted.",
                type(exc).__name__,
            )
        yield
    finally:
        await close_mongodb_connection()


app = FastAPI(
    title="Resume Intelligence Platform",
    description="Enterprise-grade AI candidate screening: universal skill intelligence, ATS diagnostics, explainable scoring, and company template engine.",
    version="3.0.0",
    docs_url="/api/docs",
    redoc_url=None,
    lifespan=lifespan,
)
app.state.database_status = "not_configured"

allowed_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]
if not allowed_origins or "*" in allowed_origins:
    raise RuntimeError(
        "ALLOWED_ORIGINS must contain explicit frontend origins; wildcard origins are not supported."
    )
app.add_middleware(
    CORSMiddleware,
    allow_origins= ["https://resume-iq-frontend-zvqb.onrender.com"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)
app.include_router(auth_router)


@app.get("/")
def root():
    return {
        "status": "online",
        "service": "Resume Intelligence Platform API",
        "version": "3.0.0",
        "health": "/api/health",
        "docs": "/api/docs",
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy" if app.state.database_status == "connected" else "degraded",
        "service": "Resume Intelligence Platform",
        "version": "3.0.0",
        "database": app.state.database_status,
    }


@app.get("/api/templates")
def get_company_templates():
    return {"templates": COMPANY_TEMPLATES}


def _validate_job_description(job_description: str) -> str:
    job_description = job_description.strip()
    if not job_description:
        raise HTTPException(status_code=400, detail="Please provide a valid job description.")
    if len(job_description) > MAX_JOB_DESCRIPTION_CHARS:
        raise HTTPException(
            status_code=413,
            detail=f"Job description exceeds the {MAX_JOB_DESCRIPTION_CHARS:,}-character limit.",
        )
    return job_description


async def _extract_resume_upload(resume: UploadFile) -> tuple:
    filename = (resume.filename or "").strip()
    if not any(filename.lower().endswith(extension) for extension in (".pdf", ".docx", ".txt")):
        raise HTTPException(status_code=400, detail="Only PDF, DOCX, and plain-text resumes are supported.")

    resume_bytes = await resume.read(MAX_RESUME_BYTES + 1)
    if len(resume_bytes) > MAX_RESUME_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Resume exceeds the 10 MB upload limit.",
        )

    try:
        resume_text = extract_text(resume_bytes, filename)
    except Exception as exc:
        logger.warning("Resume text extraction failed for %s: %s", filename, type(exc).__name__)
        raise HTTPException(
            status_code=422,
            detail="Failed to extract text from resume. The file may be encrypted or damaged.",
        ) from exc

    if not resume_text.strip():
        raise HTTPException(
            status_code=422,
            detail="Could not extract any text from resume. Ensure it is not a scanned image-only PDF.",
        )
    return filename, resume_text


@app.post("/api/screen")
async def screen_candidate(
    resume: UploadFile = File(..., description="Candidate PDF, DOCX, or plain-text resume"),
    job_description: str = Form(..., description="Target Job Description Text"),
    current_user: dict[str, str] | None = Depends(get_optional_current_user),
):
    """
    Complete 6-Stage Screening Pipeline:
    1. Document Ingestion (PDF/DOCX/plain text)
    2. Contact & Name Extraction (SpaCy NER)
    3. Universal Skill Intelligence (3-tier: Exact / Semantic / Missing)
    4. Blueprint-Weighted Scoring: Skills(40%) + Exp(25%) + Projects(20%) + Edu(5%) + Semantic(10%)
    5. Full ATS Diagnostic Engine (7 checks)
    6. Grounded AI Improvement Suggestions + Template Recommendations
    """
    start_time = time.time()
    job_description = _validate_job_description(job_description)
    filename, resume_text = await _extract_resume_upload(resume)

    # 2. Contact & structural metadata
    contacts = extract_contact_info(resume_text)
    experience = extract_experience_summary(resume_text)
    exp_years = experience["experience_years"]
    project_count = count_projects(resume_text)

    # 3. Skill extraction
    candidate_skills = skill_engine.extract_skills_with_evidence(resume_text)
    jd_skills = skill_engine.extract_skills_with_evidence(job_description)

    # 4. Blueprint-weighted scoring
    evaluation = scorer_service.evaluate_candidate_fit(
        resume_text=resume_text,
        jd_text=job_description,
        resume_skills=candidate_skills,
        jd_skills=jd_skills,
        experience_years=exp_years,
        project_count=project_count,
    )

    # 5. ATS Diagnostics
    ats_report = ats_engine.run_diagnostics(
        resume_text=resume_text,
        contact_info=contacts,
        candidate_skills=candidate_skills,
        jd_text=job_description,
    )

    # 6a. AI Recommendations
    recommendations = optimizer.generate_recommendations(
        resume_text=resume_text,
        missing_skills=evaluation["skills"]["missing"],
        matched_skills=evaluation["skills"]["matched"],
    )

    # 6b. Template Recommendations
    matched_skill_names = [s["skill"] for s in candidate_skills]
    recommended_templates = template_engine.recommend_templates(
        jd_text=job_description,
        candidate_skills=matched_skill_names,
    )

    elapsed_ms = int((time.time() - start_time) * 1000)

    result = {
        "filename": filename,
        "contact": contacts,
        "scores": {
            "final_score": evaluation["final_score"],
            "semantic_similarity": evaluation["semantic_similarity"],
            "skill_coverage": evaluation["skill_coverage"],
            "experience_score": evaluation.get("experience_score", 0),
            "projects_score": evaluation.get("projects_score", 0),
            "education_score": evaluation.get("education_score", 0),
            "ats_score": ats_report["overall_score"],
            "experience_years_detected": evaluation.get("experience_years_detected", 0),
            "experience_months_detected": experience["experience_months"],
            "full_time_months_detected": experience["full_time_months"],
            "internship_months_detected": experience["internship_months"],
            "experience_label": experience["experience_label"],
            "candidate_status": (
                "Undergraduate"
                if experience["is_undergraduate"]
                else "Experienced"
                if experience["full_time_months"] > 0
                else "Internship experience"
                if experience["internship_months"] > 0
                else "Fresher"
            ),
            "project_count_detected": evaluation.get("project_count_detected", 0),
        },
        "skills": evaluation["skills"],
        "ats_report": ats_report,
        "improvements": recommendations,
        "recommended_templates": recommended_templates,
        "processing_time_ms": elapsed_ms,
    }

    if current_user and app.state.database_status == "connected":
        try:
            await save_screening_report(result, user_id=current_user["user_id"])
        except PyMongoError as exc:
            logger.error("Failed to save screening report (%s)", type(exc).__name__)
            raise HTTPException(
                status_code=503,
                detail="Could not save the screening report. Please try again later.",
            ) from exc
    elif current_user:
        logger.warning(
            "Authenticated screening report was not persisted because MongoDB is unavailable."
        )

    return result


@app.get("/api/history")
async def screening_history(
    current_user: dict[str, str] = Depends(get_current_user),
    limit: int = Query(default=50, ge=1, le=100),
):
    """Return minimized reports owned by the authenticated user."""
    if app.state.database_status != "connected":
        raise HTTPException(
            status_code=503,
            detail="Screening history is unavailable while the database is disconnected.",
        )
    try:
        reports = await get_screening_history(current_user["user_id"], limit=limit)
    except (PyMongoError, RuntimeError) as exc:
        logger.error("Failed to load screening history (%s)", type(exc).__name__)
        raise HTTPException(
            status_code=503,
            detail="Could not load screening history. Please try again later.",
        ) from exc
    return {"reports": reports}


@app.post("/api/tailor")
async def tailor_candidate_resume(
    resume: UploadFile = File(..., description="Candidate PDF, DOCX, or plain-text resume"),
    job_description: str = Form(..., description="Target Job Description Text"),
    confirmed_keywords: str = Form("[]", description="User-verified missing skills to add to the Skills section"),
):
    """Return fact-preserving bullet rewrites and a score from the same screening model."""
    job_description = _validate_job_description(job_description)
    _, resume_text = await _extract_resume_upload(resume)

    original_experience = extract_experience_summary(resume_text)
    original_skills = skill_engine.extract_skills_with_evidence(resume_text)
    jd_skills = skill_engine.extract_skills_with_evidence(job_description)
    original_evaluation = scorer_service.evaluate_candidate_fit(
        resume_text=resume_text,
        jd_text=job_description,
        resume_skills=original_skills,
        jd_skills=jd_skills,
        experience_years=original_experience["experience_years"],
        project_count=count_projects(resume_text),
    )

    try:
        selected_keywords = json.loads(confirmed_keywords)
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=400,
            detail="Verified keywords must be a JSON list.",
        ) from exc
    if not isinstance(selected_keywords, list) or not all(
        isinstance(keyword, str) for keyword in selected_keywords
    ):
        raise HTTPException(
            status_code=400,
            detail="Verified keywords must be a list of strings.",
        )
    missing_keyword_names = {
        item["skill"] for item in original_evaluation["skills"]["missing"]
    }
    if any(keyword not in missing_keyword_names for keyword in selected_keywords):
        raise HTTPException(
            status_code=400,
            detail="Only missing keywords identified for this resume can be confirmed.",
        )

    tailored = optimizer.generate_tailored_resume(
        resume_text,
        original_evaluation["skills"]["missing"],
        selected_keywords,
    )
    tailored_text = tailored["tailored_text"]
    tailored_experience = extract_experience_summary(tailored_text)
    tailored_skills = skill_engine.extract_skills_with_evidence(tailored_text)
    tailored_evaluation = scorer_service.evaluate_candidate_fit(
        resume_text=tailored_text,
        jd_text=job_description,
        resume_skills=tailored_skills,
        jd_skills=jd_skills,
        experience_years=tailored_experience["experience_years"],
        project_count=count_projects(tailored_text),
    )

    return {
        **tailored,
        "original_score": original_evaluation["final_score"],
        "projected_score": tailored_evaluation["final_score"],
        "score_note": (
            "Heuristic projection using ResumeIQ's scoring model; it is not a guaranteed hiring outcome."
        ),
    }
