"""Google sign-in and HttpOnly session cookie routes."""

import os
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from google.auth.exceptions import GoogleAuthError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from pydantic import BaseModel, Field
from pymongo.errors import PyMongoError

from app.core.database import upsert_google_user

router = APIRouter(prefix="/auth", tags=["Authentication"])

ALGORITHM = "HS256"
SESSION_ISSUER = "resume-iq"
SESSION_AUDIENCE = "resume-iq-web"
SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60


class GoogleAuthRequest(BaseModel):
    credential: str = Field(min_length=1, max_length=8192)


def _jwt_secret() -> str:
    secret = os.getenv("JWT_SECRET", "")
    if len(secret.encode("utf-8")) < 32:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication is not configured on the server.",
        )
    return secret


def _cookie_settings() -> tuple[bool, str]:
    secure_value = os.getenv("AUTH_COOKIE_SECURE", "true").strip().lower()
    if secure_value not in {"true", "false"}:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication cookie settings are invalid.",
        )
    secure = secure_value == "true"
    same_site = os.getenv("AUTH_COOKIE_SAMESITE", "lax").strip().lower()
    if same_site not in {"lax", "strict", "none"} or (same_site == "none" and not secure):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication cookie settings are invalid.",
        )
    return secure, same_site


def create_session_token(user: dict[str, Any]) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user["id"],
        "email": user["email"],
        "name": user.get("name", ""),
        "picture": user.get("picture", ""),
        "iat": now,
        "exp": now + timedelta(seconds=SESSION_MAX_AGE_SECONDS),
        "iss": SESSION_ISSUER,
        "aud": SESSION_AUDIENCE,
    }
    return jwt.encode(payload, _jwt_secret(), algorithm=ALGORITHM)


async def get_current_user(request: Request) -> dict[str, str]:
    token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )
    try:
        payload = jwt.decode(
            token,
            _jwt_secret(),
            algorithms=[ALGORITHM],
            issuer=SESSION_ISSUER,
            audience=SESSION_AUDIENCE,
            options={"require": ["sub", "email", "exp", "iat", "iss", "aud"]},
        )
        return {
            "user_id": payload["sub"],
            "email": payload["email"],
            "name": payload.get("name", ""),
            "picture": payload.get("picture", ""),
        }
    except (jwt.PyJWTError, KeyError, TypeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session",
        ) from exc


async def get_optional_current_user(request: Request) -> dict[str, str] | None:
    if not request.cookies.get("access_token"):
        return None
    return await get_current_user(request)


@router.post("/google")
async def google_login(body: GoogleAuthRequest, response: Response) -> dict[str, dict[str, str]]:
    client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()
    if not client_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google sign-in is not configured on the server.",
        )
    _jwt_secret()
    secure, same_site = _cookie_settings()

    try:
        claims = id_token.verify_oauth2_token(
            body.credential,
            google_requests.Request(),
            client_id,
        )
    except (ValueError, GoogleAuthError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired Google token",
        ) from exc

    if claims.get("email_verified") is not True:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="A verified Google email address is required.",
        )

    subject = claims.get("sub")
    email = claims.get("email")
    if not isinstance(subject, str) or not subject or not isinstance(email, str) or not email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google token is missing required account details.",
        )

    try:
        user = await upsert_google_user(
            subject=subject,
            email=email,
            name=claims.get("name", ""),
            picture=claims.get("picture", ""),
        )
    except (PyMongoError, RuntimeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="User sign-in is temporarily unavailable.",
        ) from exc

    token = create_session_token(user)
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=secure,
        samesite=same_site,
        max_age=SESSION_MAX_AGE_SECONDS,
        path="/",
    )
    return {"user": user}


@router.get("/me")
async def get_profile(current_user: dict[str, str] = Depends(get_current_user)) -> dict[str, dict[str, str]]:
    return {
        "user": {
            "id": current_user["user_id"],
            "email": current_user["email"],
            "name": current_user["name"],
            "picture": current_user["picture"],
        }
    }


@router.post("/logout")
async def logout(response: Response) -> dict[str, str]:
    secure, same_site = _cookie_settings()
    response.delete_cookie(
        key="access_token",
        path="/",
        secure=secure,
        httponly=True,
        samesite=same_site,
    )
    return {"message": "Logged out"}
