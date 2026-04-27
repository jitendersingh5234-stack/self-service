from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import capabilities, generate, gitlab, argocd, auth, audit, coralogix, secret

app = FastAPI()

import os

# Helper to parse CSV origins
def _parse_origins(raw: str) -> list[str]:
    if not raw:
        return []
    return [o.strip() for o in raw.split(",") if o.strip()]

# BASE ORIGINS
_base_origins = [
    "https://devopshub.redpincompany.com",
    "http://devopshub.redpincompany.com",
    "http://localhost:5173",
    "http://localhost:3000",
]

# EXTEND VIA ENV
allow_origins = _base_origins + _parse_origins(os.getenv("CORS_ALLOW_ORIGINS", ""))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_origin_regex=os.getenv("CORS_ALLOW_ORIGIN_REGEX"),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# REGISTER ROUTERS ⬇⬇⬇
app.include_router(capabilities.router, prefix="/capabilities", tags=["capabilities"])
app.include_router(generate.router, prefix="/generate", tags=["generate"])
app.include_router(gitlab.router,prefix="/gitlab", tags=["gitlab"])
app.include_router(argocd.router, prefix="/argocd", tags=["argocd"])
app.include_router(auth.router, prefix="/api", tags=["Authentication"])
app.include_router(coralogix.router, prefix="/coralogix", tags=["coralogix"])
app.include_router(audit.router)
app.include_router(secret.router, prefix="/api/secrets", tags=["secrets"])
@app.get("/api/health")
def read_health():
    from app.auth import AD_SERVER, BIND_USER
    import socket
    
    # Check if we can reach the AD server on port 389
    ldap_connectivity = False
    try:
        # Parse host from AD_SERVER (ldap://hostname:port or just hostname)
        host = AD_SERVER.replace("ldap://", "").replace("ldaps://", "").split(":")[0]
        socket.create_connection((host, 389), timeout=2)
        ldap_connectivity = True
    except Exception:
        ldap_connectivity = False

    return {
        "status": "ok",
        "ldap_server": AD_SERVER,
        "service_account": BIND_USER,
        "ldap_reachable_389": ldap_connectivity
    }

@app.get("/")
def read_root():
    return {"status": "ok"}
