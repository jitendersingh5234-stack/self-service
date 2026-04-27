"""
Audit API routes.

This module exposes read-only endpoints for retrieving
authentication and security audit information.

Audit data is sourced from FILE-BASED audit logs.

Endpoints in this module are intended for:
- Administrative users
- Security and compliance auditing
- Operational troubleshooting

These endpoints should be protected via RBAC.
"""

import os
import json
from pathlib import Path
from fastapi import APIRouter

# Path must match services/audit.py
_log_dir = Path(os.getenv("AUDIT_LOG_DIR", "./logs"))
AUDIT_LOG_PATH = _log_dir / "audit.log"

router = APIRouter(
    prefix="/api/audit",
    tags=["Audit"]
)


@router.get(
    "/logins",
    summary="List user login audit records",
    description=(
        "Returns a list of recent successful user login events. "
        "Each record includes the username, authentication provider, "
        "source IP address, and login timestamp."
    ),
)
def list_login_audit():
    """
    Retrieve recent user login audit records.

    This endpoint reads structured audit logs from disk and returns
    the most recent login events.

    Behavior:
    - Reads last 500 audit log entries (if available)
    - Newest entries returned first

    Returns:
        list: List of audit log records
    """

    if not AUDIT_LOG_PATH.exists():
        return []

    with AUDIT_LOG_PATH.open() as f:
        lines = f.readlines()

    records = []
    for line in lines[-500:]:
        try:
            records.append(json.loads(line))
        except json.JSONDecodeError:
            continue

    return list(reversed(records))
