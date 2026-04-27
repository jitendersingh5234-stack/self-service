import os
import shutil
import subprocess
import re
from app.services.gitlab_service import clone_repo, commit_and_push, create_merge_request

COREAPPS_REPO_URL = "https://gitlab.com/redpinholdings/devops/terraform/terraform-cdh-coreapps-eks.git"

def update_helm_tf(content: str, namespace: str):
    """
    Updates the giant helm.tf file with a new namespace and transform block.
    """
    # 1. Add namespace to the global filters (These appear at the beginning of each major section)
    # Part 1: log_record filter (Line ~34)
    namespace_filter_pattern = r'(\(IsMatch\(body\["object"\]\["regarding"\]\["namespace"\], ")([^"]+)("\)\))'
    def add_namespace_to_pipe(match):
        prefix, existing, suffix = match.groups()
        if namespace not in existing.split('|'):
            return f"{prefix}{existing}|{namespace}{suffix}"
        return match.group(0)
    
    content = re.sub(namespace_filter_pattern, add_namespace_to_pipe, content)

    # Part 2: regexp_resource filter (Line ~222)
    resource_filter_pattern = r'(key: "k8s\.namespace\.name"\s+value: ")([^"]+)(")'
    def add_namespace_to_resource(match):
        prefix, existing, suffix = match.groups()
        if namespace not in existing.split('|'):
            return f"{prefix}{existing}|{namespace}{suffix}"
        return match.group(0)
    
    content = re.sub(resource_filter_pattern, add_namespace_to_resource, content)

    # 2. Add the transform block and update pipeline under opentelemetry-agent:
    parts = content.split('opentelemetry-agent:', 1)
    if len(parts) == 2:
        agent_content = parts[1]
        
        # A. Add the transform block
        transform_block = f"""      transform/{namespace}-eks-${{var.environment.identifier}}:
        error_mode: ignore
        log_statements:
          - context: resource
            statements:
              - set(attributes["cx.application.name"], "{namespace}-eks-${{var.environment.identifier}}") where IsMatch(attributes["k8s.deployment.name"], "^{namespace}-${{var.environment.identifier}}")
              - set(attributes["cx.subsystem.name"], "{namespace}-eks-${{var.environment.identifier}}") where IsMatch(attributes["k8s.deployment.name"], "^{namespace}-${{var.environment.identifier}}")
"""
        # Find the filter/regexp_resource: within the agent_content and insert before it
        if f"transform/{namespace}-eks" not in agent_content:
            agent_content = agent_content.replace("      filter/regexp_resource:", transform_block + "      filter/regexp_resource:", 1)
        
        # B. Add to pipeline
        pipeline_entry = f"- transform/{namespace}-eks-${{var.environment.identifier}}\n"
        # Find the logs pipeline section WITHIN the agent content
        logs_pipeline_match = re.search(r'logs:\s+processors:(.*?)- batch', agent_content, re.DOTALL)
        if logs_pipeline_match:
            current_processors = logs_pipeline_match.group(1)
            if f"transform/{namespace}-eks" not in current_processors:
                # Add it before the batch line
                agent_content = agent_content.replace(f"{current_processors}- batch", f"{current_processors}{pipeline_entry}            - batch")
        
        content = 'opentelemetry-agent:'.join([parts[0], agent_content])

    return content

def create_coralogix_configuration(project_name: str, namespace: str):
    """
    Main entry point to update Coralogix configuration in the central helm.tf file.
    """
    repo_dir = None
    feature_branch = f"feature/update-coralogix-{namespace}"
    helm_tf_path = "coreapps/eks/modules/coralogix/helm.tf"
    
    try:
        # 1. Clone coreapps repo
        repo_dir = clone_repo(COREAPPS_REPO_URL, "develop")
        abs_helm_tf_path = os.path.join(repo_dir, helm_tf_path)
        
        if not os.path.exists(abs_helm_tf_path):
            raise FileNotFoundError(f"Could not find {helm_tf_path} in repository.")

        # 2. Read and update the file
        with open(abs_helm_tf_path, "r", encoding="utf-8") as f:
            content = f.read()
        
        updated_content = update_helm_tf(content, namespace)
        
        with open(abs_helm_tf_path, "w", encoding="utf-8") as f:
            f.write(updated_content)
        
        # 3. Commit and push to NEW branch
        subprocess.check_call(["git", "checkout", "-b", feature_branch], cwd=repo_dir)
        commit_and_push(repo_dir, feature_branch)
        
        # 4. Create MR
        mr = create_merge_request(
            repo_url=COREAPPS_REPO_URL,
            source_branch=feature_branch,
            target_branch="develop",
            title=f"Update Coralogix central config for {namespace}"
        )
        
        return {
            "status": "success",
            "mr_url": mr.get("web_url"),
            "branch": feature_branch
        }
        
    finally:
        if repo_dir and os.path.exists(repo_dir):
            shutil.rmtree(repo_dir)
