from typing import Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.coralogix import create_coralogix_configuration

router = APIRouter()

class CoralogixRequest(BaseModel):
    project_name: str
    namespace: str
    username: Optional[str] = None

@router.post("/configure")
def configure_coralogix(req: CoralogixRequest):
    try:
        result = create_coralogix_configuration(req.project_name, req.namespace)
        
        # Log activity
        from app.services.audit import record_activity
        record_activity(
            username=req.username or "unknown",
            event_type="coralogix_configuration",
            details={
                "project_name": req.project_name,
                "namespace": req.namespace
            }
        )
        
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
