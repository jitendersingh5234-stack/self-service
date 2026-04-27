from fastapi import APIRouter, HTTPException, Query
from app.schemas.request import PushPipelineRequest
from app.services.pipeline_generator import generate_gitlab_ci
from app.services.helm_generator import generate_helm_chart
from app.services.gitlab_service import (
    clone_repo,
    write_gitlab_ci,
    write_files,
    commit_and_push,
    list_branches,
    enable_runners_for_project,
)
from app.services.ecr_service import create_ecr_repository
# from app.services.argocd_service import add_repo, create_application

router = APIRouter()


@router.post("/push-pipeline")
def push_pipeline(req: PushPipelineRequest):
    try:
        # 0️⃣ Identify project name
        project_name = req.repo_url.split("/")[-1].replace(".git", "")

        # 1️⃣ Generate .gitlab-ci.yml
        yaml_content = generate_gitlab_ci(
            pipeline_type=req.pipeline_type,
            deploy_target=req.deploy_target,
            version=req.version,
            project_name=project_name,
        )

        if not isinstance(yaml_content, str) or not yaml_content.strip():
            raise ValueError("Generated .gitlab-ci.yml is empty or invalid")
            
        # 2️⃣ Generate Helm Chart
        helm_files = generate_helm_chart(
            project_name=project_name, 
            app_version=req.version,
            pipeline_type=req.pipeline_type
        )

        # 3️⃣ Resolve branch
        branch = req.branch
        if not branch:
            branches = list_branches(req.repo_url)
            if not branches:
                raise ValueError("No branches found in repository")
            branch = branches[0]  # default branch

        # 4️⃣ Clone repo
        repo_dir = clone_repo(
            repo_url=req.repo_url,
            branch=branch,
        )

        # 5️⃣ Write files
        write_gitlab_ci(repo_dir, yaml_content)
        
        # Write Helm files to 'helm/' directory
        helm_files_with_path = {f"helm/{k}": v for k, v in helm_files.items()}
        write_files(repo_dir, helm_files_with_path)

        # 6️⃣ Commit & push
        push_result = commit_and_push(
            repo_dir=repo_dir,
            branch=branch,
        )

        # 6️⃣ Enable Runners (Auto-enable based on version)
        runner_msg = []
        try:
            runner_msg = enable_runners_for_project(
                repo_url=req.repo_url,
                version=req.version,
                pipeline_type=req.pipeline_type
            )
        except Exception as re:
            runner_msg = [f"Runner error: {str(re)}"]

        # 7️⃣ ECR Creation (Optional)
        ecr_result = None
        if req.create_ecr:
            try:
                ecr_result = create_ecr_repository(project_name=project_name)
            except Exception as ee:
                ecr_result = {"status": "error", "message": f"ECR creation failed: {str(ee)}"}

        return {
            "status": "partial_success" if any("error" in str(m).lower() for m in [runner_msg]) or (ecr_result and ecr_result.get("status") == "error") else "success",
            "message": push_result.get("message", "Pipeline committed successfully"),
            "details": {
                "gitlab": {
                    "status": "success",
                    "message": push_result.get("message"),
                    "commit_id": push_result.get("commit_id"),
                    "file_path": ".gitlab-ci.yml"
                },
                "runners": {
                    "status": "error" if any("error" in str(m).lower() for m in runner_msg) else "success",
                    "messages": runner_msg
                },
                "ecr": ecr_result
            },
            "branch": branch
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"GitLab push failed: {str(e)}",
        )


@router.get("/branches")
def get_branches(repo_url: str = Query(...)):
    return {
        "branches": list_branches(repo_url)
    }


@router.post("/enable-runners")
def enable_runners(repo_url: str, version: str, pipeline_type: str = "java"):
    try:
        results = enable_runners_for_project(repo_url, version, pipeline_type)
        return {"results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
