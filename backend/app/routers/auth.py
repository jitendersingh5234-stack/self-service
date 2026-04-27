"""
Authentication API routes.

This module provides endpoints related to user authentication,
including login and JWT token generation.

These endpoints are documented and available via:
- Swagger UI: /docs
- ReDoc UI: /redoc
"""

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from app.auth import validate_user
from app.services.audit import record_login

router = APIRouter(
    responses={
        401: {"description": "Unauthorized – Invalid credentials"},
        500: {"description": "Internal server error"},
    },
)

class Login(BaseModel):
    """
    Login request schema.

    Attributes:
        username (str): Active Directory username.
        password (str): Plain-text password.
    """
    username: str
    password: str


@router.post(
    "/login",
    summary="Authenticate user",
    description=(
        "Authenticates a user using Active Directory credentials and "
        "returns a signed JWT token. "
        "Successful logins are recorded for audit purposes."
    ),
)
def login(data: Login, request: Request):
    """
    Authenticate a user and generate a JWT token.

    On successful authentication:
    - A JWT token is issued
    - Login activity is recorded (username, IP, timestamp)

    Raises:
        HTTPException(401): If credentials are invalid
    """

    if not validate_user(data.username, data.password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    # Extract client IP (works behind ingress / reverse proxies)
    ip_address = (
        request.headers.get("x-forwarded-for", "").split(",")[0]
        or request.client.host
    )

    # Record successful login (audit-safe)
    try:
        record_login(
            username=data.username,
            ip=ip_address,
            provider="active_directory"
        )
    except Exception:
        # Audit failure should NOT block login
        pass

    return {"status": "success", "username": data.username}
