import os
import json
import logging
from datetime import datetime
from pathlib import Path

# Path must match routers/audit.py
# Use environment variable with local fallback for portability (Windows/EKS)
AUDIT_LOG_DIR = Path(os.getenv("AUDIT_LOG_DIR", "./logs"))
AUDIT_LOG_FILE = AUDIT_LOG_DIR / "audit.log"

import logging

logger = logging.getLogger(__name__)

def record_login(username: str, ip: str, provider: str):
    """
    Record a successful login attempt for auditing in JSON format.
    """
    # Ensure directory exists (best effort)
    try:
        AUDIT_LOG_DIR.mkdir(parents=True, exist_ok=True)
    except Exception:
        pass

    audit_record = {
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "event": "login_success",
        "username": username,
        "ip": ip,
        "provider": provider
    }
    
    try:
        with open(AUDIT_LOG_FILE, "a") as f:
            f.write(json.dumps(audit_record) + "\n")
    except Exception as e:
        logger.error(f"Failed to write audit log: {e}")

def record_activity(username: str, event_type: str, details: dict):
    """
    Record a general user activity for auditing in JSON format.
    """
    # Ensure directory exists
    try:
        AUDIT_LOG_DIR.mkdir(parents=True, exist_ok=True)
    except Exception:
        pass

    audit_record = {
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "event": event_type,
        "username": username,
        "details": details
    }
    
    try:
        with open(AUDIT_LOG_FILE, "a") as f:
            f.write(json.dumps(audit_record) + "\n")
    except Exception as e:
        logger.error(f"Failed to write audit log: {e}")
