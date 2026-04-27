from fastapi import APIRouter

router = APIRouter()

@router.get("/pipelines")
def get_pipelines():
    return [
        {
            "pipeline_type": "maven",
            "deploy_targets": ["eks"],
            "versions": ["java-11", "java-17", "java-21", "java-25"]  # Java versions
        },
        {
            "pipeline_type": "node",
            "deploy_targets": ["eks"],
            "versions": ["node-18", "node-20", "node-22"]  # Node versions
        }
    ]


