from fastapi import APIRouter, HTTPException
from app.schemas.argocd import RepoAddRequest, AppCreateRequest
from app.services.argocd_service import add_repo, create_application

router = APIRouter()

@router.post("/add-repo")
def test_add_repo(req: RepoAddRequest):
    """
    Test endpoint to add a repository to ArgoCD.
    """
    try:
        result = add_repo(req.repo_url)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        # Check if the exception message contains status code info (e.g., from ArgoCD)
        detail = str(e)
        status_code = 500
        
        if "401" in detail:
            status_code = 401
        elif "403" in detail:
            status_code = 403
        elif "404" in detail:
            status_code = 404
            
        raise HTTPException(
            status_code=status_code,
            detail=f"Failed to add repository to ArgoCD: {detail}"
        )

@router.post("/create-app")
def test_create_app(req: AppCreateRequest):
    """
    Test endpoint to create an application in ArgoCD.
    """
    try:
        result = create_application(
            app_name=req.app_name,
            repo_url=req.repo_url,
            environment=req.environment,
            namespace=req.namespace,
            path=req.path,
            value_files=req.value_files,
            branch=req.branch,
            cluster_url=req.cluster_url
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        detail = str(e)
        status_code = 500
        
        if "401" in detail:
            status_code = 401
        elif "403" in detail:
            status_code = 403
        elif "404" in detail:
            status_code = 404

        raise HTTPException(
            status_code=status_code,
            detail=f"Failed to create application in ArgoCD: {detail}"
        )
