import yaml
from typing import Dict, Any, List

# Constants
GITLAB_CI_HEADER = """spec:
  inputs:
    deploy:
      description: "Target environment for deployment"
      type: string
      default: "null"
      options:
        - "null"
        - "sit"
        - "uat"
        - "prod"
---
"""

def _get_clean_version(pipeline_type: str, version: str) -> str:
    """Extracts a numeric version from common string formats."""
    v = version.lower()
    if pipeline_type in ["java", "maven"]:
        return v.replace("java-", "")
    elif pipeline_type in ["node", "nodejs"]:
        return v.replace("node-", "")
    return v

def _add_security_jobs(jobs: Dict[str, Any], clean_version: str, runner_tag_prefix: str):
    """Adds standard security jobs to the pipeline."""
    security_stages = [
        ("gitlab-advanced-sast", "security"),
        ("gemnasium-maven-dependency_scanning", "security"),
        ("secret_detection", "security"),
        ("gemnasium-dependency_scanning", "security"),
    ]
    
    for job_name, stage in security_stages:
        jobs[job_name] = {
            "stage": stage,
            "tags": [f"{runner_tag_prefix}{clean_version}-security-runner"]
        }

def _add_deployment_jobs(jobs: Dict[str, Any], clean_version: str, pipeline_type: str):
    """Adds standard deployment jobs for SIT, UAT, and PROD."""
    environments = ["sit", "uat", "prod"]
    for env in environments:
        job_key = f"deployment_{env}"
        job_def = {
            "stage": f"deployment_{env}",
            "extends": [
                ".deployment",
                f".node-{clean_version}" if pipeline_type in ["node", "nodejs"] else f".java-{clean_version}",
            ],
            "environment": {"name": env},
            "variables": {
                "DEPLOY_ENV": env,
                "HELM_VALUES_FILE": f"helm/values-{env}.yaml",
                "ARGOCD_APPLICATION": "${ARGOCD_APP_NAME}-" + env,
            },
        }

        # Add "web trigger" rule for non-prod environments only
        if env == "prod":
            job_def["extends"].append(".deploy-prod-rule")
        else:
            job_def["rules"] = [
                {
                    "if": f'$CI_PIPELINE_SOURCE == "web" && "$[[ inputs.deploy ]]" == "{env}"',
                    "when": "always"
                }
            ]
            
        jobs[job_key] = job_def

def generate_gitlab_ci(pipeline_type: str, deploy_target: str, version: str, project_name: str) -> str:
    pipeline_type = pipeline_type.lower()
    clean_version = _get_clean_version(pipeline_type, version)
    
    # 1. Base Includes
    includes = ["base/stages.yml", "security/security.yml"]
    
    # 2. Dynamic Jobs & Type-Specific Includes
    jobs = {}
    security_config = None # Store prefix to add jobs later
    
    if pipeline_type in ["java", "maven"]:
        includes.extend(["build/java.yml", "build/docker.yml", "runners/common.yml"])
        
        jobs["maven-build"] = {
            "extends": [".build-java-maven", f".java-{clean_version}", ".build-rule"]
        }
        jobs["docker-build"] = {
            "extends": [".docker_build", ".docker-shell", ".build-rule"]
        }

        # Security Jobs
        _add_security_jobs(jobs, clean_version, "maven-java")
        
        # Code Quality Jobs
        jobs["maven_code_quality_mr"] = {
            "stage": "maven_code_quality",
            "extends": ".maven_code_quality_test_diff",
            "rules": [{"if": '$CI_MERGE_REQUEST_IID && ($CI_MERGE_REQUEST_TARGET_BRANCH_NAME == "develop" || $CI_MERGE_REQUEST_TARGET_BRANCH_NAME == "master" || $CI_MERGE_REQUEST_TARGET_BRANCH_NAME =~ /^release.*/)', "when": "always"}],
            "tags": [f"maven-jdk{clean_version}-code-quality-runner"]
        }
        jobs["maven_code_quality_full"] = {
            "stage": "maven_code_quality",
            "extends": ".maven_code_quality_test",
            "rules": [{"if": '($CI_COMMIT_BRANCH == "master" || $CI_COMMIT_BRANCH =~ /^release.*/) && $CI_PIPELINE_SOURCE != "merge_request_event"', "when": "always"}],
            "tags": [f"maven-jdk{clean_version}-code-quality-runner"]
        }
        jobs["code_coverage"] = {
            "stage": "coverage",
            "extends": ".code_coverage",
            "rules": [{"if": '($CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH || $CI_PIPELINE_SOURCE == "merge_request_event") && $CI_PIPELINE_SOURCE != "web"', "when": "always"}],
            "tags": [f"maven-java{clean_version}-security-runner"]
        }

    elif pipeline_type in ["node", "nodejs"]:
        includes.extend(["build/docker.yml", "runners/common.yml"])
        
        jobs["docker-build"] = {
            "extends": [".docker_build", f".node-{clean_version}", ".build-rule"]
        }
        jobs["code_quality"] = {
            "stage": "test",
            "extends": ".node_code_quality",
            "rules": [{"if": '$CI_MERGE_REQUEST_IID && $CI_MERGE_REQUEST_TARGET_BRANCH_NAME == "master"', "when": "always"}],
            "tags": [f"node{clean_version}-codequality-runner"]
        }
        jobs["code_coverage"] = {
            "stage": "coverage",
            "image": f"node:{clean_version}",
            "allow_failure": False,
            "script": [
                "npm install",
                "npm run test -- --coverage --coverageReporters=text --coverageReporters=cobertura --silent || true"
            ],
            "coverage": "/All files[^|]*\\|[^|]*\\s+([\\d\\.]+)/",
            "artifacts": {"reports": {"coverage_report": {"coverage_format": "cobertura", "path": "coverage/cobertura-coverage.xml"}}},
            "rules": [{"if": '$CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH || $CI_PIPELINE_SOURCE == \"merge_request_event\"', "when": "always"}],
            "tags": [f"node{clean_version}-codequality-runner"]
        }
        
        _add_security_jobs(jobs, clean_version, "node")

    # 3. Common Deployment Jobs
    includes.append(f"deploy/{deploy_target}.yml")
    _add_deployment_jobs(jobs, clean_version, pipeline_type)


    # 4. Final YAML Assembly
    pipeline_dict = {
        ".build-rule": {
            "rules": [{
                "if": '$CI_PIPELINE_SOURCE == "web" && "$[[ inputs.deploy ]]" != "null" && "$[[ inputs.deploy ]]" != "prod"',
                "variables": {"DEPLOY_ENV": "$[[ inputs.deploy ]]"}
            }]
        },
        ".deploy-prod-rule": {
            "rules": [{
                "if": f'$CI_PIPELINE_SOURCE == "web" && "$[[ inputs.deploy ]]" == "prod" && $CI_COMMIT_TAG =~ /^{project_name}-.*/',
                "variables": {"DEPLOY_ENV": "prod"}
            }]
        },
        "include": [{
            "project": "redpinholdings/devops/ci-template",
            "ref": "master",
            "file": includes
        }],
        "variables": {
            "PIPELINE_TYPE": pipeline_type,
            "DEPLOY_TARGET": deploy_target,
            "APP_VERSION": version,
            "ARGOCD_APP_NAME": "$CI_PROJECT_NAME",
            "TAG_PREFIX": "$CI_PROJECT_NAME",
            "ECR_REPO_NAME": "cdh-prod-${CI_PROJECT_NAME}-ecr-repo",
            "IMAGE_TAG": "${CI_COMMIT_SHORT_SHA}",
        },
        **jobs
    }

    yaml_content = yaml.dump(pipeline_dict, sort_keys=False)
    
    # Add blank lines between top-level sections for much better readability
    import re
    # Match keys at the start of a line and prefix with a newline
    formatted_yaml = re.sub(r'\n([a-zA-Z._-]+):', r'\n\n\1:', yaml_content)
    
    return GITLAB_CI_HEADER + formatted_yaml
