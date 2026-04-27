import os
import shutil
from app.services.gitlab_service import clone_repo, commit_and_push, create_merge_request

INFRAOPS_REPO_URL = "https://gitlab.com/redpinholdings/devops/terraform/terraform-cdh-infraops.git"

def generate_ecr_terraform(project_name: str):
    """
    Generates ECR terraform files for a new service.
    """
    # Use 'pfx' as a prefix if not present, to match existing pattern
    service_id = project_name.lower().replace("-api", "").replace("-ui", "").replace("pipeline-factory", "pfx")
    
    # Existing templates content
    kms_policy_template = """{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "Allow administration of the key",
            "Effect": "Allow",
            "Principal": "*",
            "Action": [
                "kms:Create*",
                "kms:Describe*",
                "kms:Enable*",
                "kms:List*",
                "kms:Put*",
                "kms:Update*",
                "kms:Revoke*",
                "kms:Disable*",
                "kms:Get*",
                "kms:Delete*",
                "kms:ScheduleKeyDeletion",
                "kms:CancelKeyDeletion",
                "kms:TagResource",
                "kms:UnTagResource",
                "kms:Encrypt",
                "kms:Decrypt",
                "kms:ReEncrypt*",
                "kms:GenerateDataKey*"
            ],
            "Resource": "*",
            "Condition": {
                "ArnEquals": {
                    "aws:PrincipalArn": [
                        "${devops_role_arn}",
                        "${gitlab_role_arn}"
                    ]
                }
            }
        }
    ]
}"""

    ecr_policy_template = """{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "CrossAccountECRAccess",
      "Effect": "Allow",
      "Principal": {
        "AWS": [
          "arn:aws:iam::${infraops_prod_id}:root",
          "arn:aws:iam::${infraops_nonprod_id}:root"
        ]
      },
      "Action": [
        "ecr:BatchCheckLayerAvailability",
        "ecr:BatchGetImage",
        "ecr:GetDownloadUrlForLayer",
        "ecr:ListImages",
        "ecr:BatchDeleteImage",
        "ecr:PutImage",
        "ecr:UploadLayerPart",
        "ecr:InitiateLayerUpload",
        "ecr:CompleteLayerUpload"        
      ]
    }
  ]
}"""

    tf_content = f"""## {service_id.upper()} ECR Repo
data "template_file" "{service_id}_repo_ecr_kms_key_policy" {{
  template = file("${{path.cwd}}/templates/{service_id}-ecr-kms-policy.json")
  vars = {{
    devops_role_arn = data.aws_iam_role.cdh_devops_admin_role.arn
    gitlab_role_arn = data.aws_iam_role.cdh_gitlab_role.arn
  }}
}}

## Policy for ECR Cross Account
data "template_file" "{service_id}_repo_ecr_repo_policy" {{
  template = file("${{path.cwd}}/templates/{service_id}-ecr-policy.json")
  vars = {{
    infraops_nonprod_id = local.infraops_account_id["nonprod"]
    infraops_prod_id    = local.infraops_account_id["prod"]
  }}
}}

module "{service_id}_ecr" {{
  count               = var.app_env == "PROD" ? 1 : 0
  source              = "./modules/ecr"
  ecr_repository_name = "${{var.app_group}}-${{lower(var.app_env)}}-{service_id}-${{var.app_name}}-repo"
  kms_policy_arn      = data.template_file.{service_id}_repo_ecr_kms_key_policy.rendered
  ecr_repo_policy     = data.template_file.{service_id}_repo_ecr_repo_policy.rendered
  kms_key_alias_name  = "alias/${{var.app_group}}-${{lower(var.app_env)}}-{service_id}-${{var.app_name}}-kms-key"
  aws_region          = var.aws_region
}}
"""

    return {
        f"infraops/ecr/{service_id}-ecr.tf": tf_content,
        f"infraops/ecr/templates/{service_id}-ecr-kms-policy.json": kms_policy_template,
        f"infraops/ecr/templates/{service_id}-ecr-policy.json": ecr_policy_template
    }

def create_ecr_repository(project_name: str):
    """
    Main entry point to create ECR repository by submitting an MR to infraops repo.
    """
    repo_dir = None
    feature_branch = f"feature/add-ecr-{project_name}"
    
    try:
        # 1. Clone infraops repo
        repo_dir = clone_repo(INFRAOPS_REPO_URL, "develop")
        
        # 2. Generate files
        files = generate_ecr_terraform(project_name)
        
        # 3. Write files
        for rel_path, content in files.items():
            abs_path = os.path.join(repo_dir, rel_path)
            os.makedirs(os.path.dirname(abs_path), exist_ok=True)
            with open(abs_path, "w", encoding="utf-8") as f:
                f.write(content)
        
        # 4. Commit and push to NEW branch
        # Need to create branch first
        import subprocess
        subprocess.check_call(["git", "checkout", "-b", feature_branch], cwd=repo_dir)
        
        commit_and_push(repo_dir, feature_branch)
        
        # 5. Create MR
        mr = create_merge_request(
            repo_url=INFRAOPS_REPO_URL,
            source_branch=feature_branch,
            target_branch="develop",
            title=f"Add ECR repository for {project_name}"
        )
        
        return {
            "status": "success",
            "mr_url": mr.get("web_url"),
            "branch": feature_branch
        }
        
    finally:
        if repo_dir and os.path.exists(repo_dir):
            shutil.rmtree(repo_dir)
