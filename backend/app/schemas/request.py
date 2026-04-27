from pydantic import BaseModel

class PipelineRequest(BaseModel):
    pipeline_type: str
    deploy_target: str
    version: str
    project_name: str = "demo-app"

class PushPipelineRequest(BaseModel):
    pipeline_type: str
    deploy_target: str
    version: str
    repo_url: str
    branch: str
    create_ecr: bool = False


