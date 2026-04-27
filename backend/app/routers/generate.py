from fastapi import APIRouter, Response
from app.schemas.request import PipelineRequest
from app.services.pipeline_generator import generate_gitlab_ci

router = APIRouter()


@router.post("/pipeline")
def generate_pipeline(req: PipelineRequest):
    yaml_content = generate_gitlab_ci(
        pipeline_type=req.pipeline_type,
        deploy_target=req.deploy_target,
        version=req.version,
        project_name=req.project_name
    )
    
    return Response(
        content=yaml_content,
        media_type="text/yaml",
    )
