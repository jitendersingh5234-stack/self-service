import requests
import os
import urllib3
from urllib.parse import quote_plus
from app.services.gitlab_service import GITLAB_TOKEN

# Suppress InsecureRequestWarning for internal ArgoCD calls
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

# 🔴 Configuration - Move these to environment variables in production
ARGOCD_URL = "https://argocd.dev.currenciesdirect.com" #os.getenv("ARGOCD_URL", "https://argocd.example.com")
ARGOCD_TOKEN = os.getenv("ARGOCD_TOKEN")

# os.getenv("ARGOCD_TOKEN", "")  # Add your token here
ARGOCD_CLUSTER_URL = "https://kubernetes.default.svc"

def get_headers():
    if not ARGOCD_TOKEN:
        raise ValueError("ARGOCD_TOKEN environment variable is missing or empty")
    
    return {
        "Authorization": f"Bearer {ARGOCD_TOKEN}",
        "Content-Type": "application/json"
    }

def add_repo(repo_url: str):
    """
    Adds a private GitLab repository to ArgoCD via API.
    """
    url = f"{ARGOCD_URL}/api/v1/repositories"
    
    # Note: ArgoCD needs credentials to access private repos. 
    # Usually this is handled via SSH keys or HTTPS tokens.
    # Here we assume HTTPS with a token (similar to how we clone in gitlab_service)
    
    payload = {
        "repo": repo_url,
        "type": "git",
        "name": repo_url.split("/")[-1].replace(".git", ""),
        "username": "repos.automation",
        "password": GITLAB_TOKEN
    }
    
    headers = get_headers()
    response = requests.post(url, headers=headers, json=payload, verify=False)
    
    if response.status_code == 200:
        return {"status": "success", "message": f"Repository {repo_url} added to ArgoCD"}
    elif response.status_code == 409:
        # 🔄 Update existing repo to refresh credentials
        encoded_url = quote_plus(repo_url)
        put_url = f"{ARGOCD_URL}/api/v1/repositories/{encoded_url}"
        put_response = requests.put(put_url, headers=headers, json=payload, verify=False)
        
        if put_response.status_code == 200:
            return {"status": "success", "message": f"Repository {repo_url} credentials updated in ArgoCD"}
        else:
            return {"status": "exists", "message": f"Repository already exists, but failed to update credentials: {put_response.text}"}
    else:
        raise Exception(f"Failed to add repository to ArgoCD (Status {response.status_code}): {response.text}")

def create_application(app_name: str, repo_url: str, environment: str, namespace: str = None, path: str = "helm", value_files: list = None, branch: str = "HEAD", cluster_url: str = None):
    """
    Creates an ArgoCD application for the specified project and environment.
    """
    url = f"{ARGOCD_URL}/api/v1/applications"
    
    # Use provided cluster_url or fallback to default
    target_cluster = cluster_url if cluster_url else ARGOCD_CLUSTER_URL
    
    # Avoid double suffixing (e.g., ci-template-sit-sit)
    full_app_name = app_name
    if not full_app_name.endswith(f"-{environment}"):
        full_app_name = f"{app_name}-{environment}"

    if not namespace:
        namespace = app_name

    payload = {
        "metadata": {
            "name": full_app_name,
            "namespace": "argocd"
        },
        "spec": {
            "project": "default",
            "source": {
                "repoURL": repo_url,
                "targetRevision": branch,
                "path": path,
                "helm": {
                    "valueFiles": value_files if value_files else [f"values-{environment}.yaml"]
                }
            },
            "destination": {
                "server": target_cluster,
                "namespace": namespace
            },
            "syncPolicy": {
                "manual": {
                    "prune": True,
                    "selfHeal": True
                },
                "syncOptions": ["CreateNamespace=true"]
            }
        }
    }
    
    headers = get_headers()
    response = requests.post(url, headers=headers, json=payload, verify=False)
    
    if response.status_code == 200:
        return {"status": "success", "message": f"Application {full_app_name} created in ArgoCD"}
    elif response.status_code == 409:
        return {"status": "exists", "message": f"Application {full_app_name} already exists in ArgoCD"}
    else:
        raise Exception(f"Failed to create application in ArgoCD (Status {response.status_code}): {response.text}")
