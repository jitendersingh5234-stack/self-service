from fastapi import APIRouter, HTTPException
from app.schemas.secret import SecretPayload
from app.services.secret_manager import update_local_tf_secret

router = APIRouter()

@router.post("/")
def append_secret(payload: SecretPayload):
    try:
        updated = update_local_tf_secret(payload)
        if not updated:
            raise HTTPException(status_code=400, detail="Secret not found or no keys added")
        
        # Log activity
        from app.services.audit import record_activity
        record_activity(
            username=payload.username or "unknown",
            event_type="secret_update",
            details={
                "secret_name": payload.secret_name,
                "new_keys": payload.new_keys,
                "target_envs": payload.target_envs
            }
        )
        
        return {"status": "success", "message": "Secret update Merge Request created"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/")
def list_secrets():
    try:
        from app.services.secret_manager import get_existing_secrets
        secrets = get_existing_secrets()
        return {"status": "success", "secrets": secrets}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
