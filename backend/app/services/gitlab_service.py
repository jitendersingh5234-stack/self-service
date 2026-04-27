
import os
import subprocess
import tempfile
import shutil
import requests
from urllib.parse import quote_plus

GITLAB_TOKEN = os.getenv("GITLAB_TOKEN") # 🔴 move to env in real usage
GITLAB_URL = "https://gitlab.com"

HEADERS = {
    "PRIVATE-TOKEN": GITLAB_TOKEN
}


# =========================
# GET USER DETAILS
# =========================
def get_gitlab_user():
    """
    Fetch the authenticated user's details from GitLab.
    """
    url = f"{GITLAB_URL}/api/v4/user"
    resp = requests.get(url, headers=HEADERS)
    if not resp.ok:
        # Fallback to defaults if API fails
        return {"name": "repos.automation", "email": "repos.automation@redpincompany.com"}
    return resp.json()


# =========================
# CLONE REPO (SAFE)
# =========================
def clone_repo(repo_url: str, branch: str) -> str:
    temp_dir = tempfile.mkdtemp()

    auth_url = repo_url.replace(
        "https://",
        f"https://oauth2:{GITLAB_TOKEN}@"
    )

    env = os.environ.copy()
    env["GIT_TERMINAL_PROMPT"] = "0"

    # 1️⃣ Clone default branch first (SAFE)
    subprocess.check_call(
        ["git", "clone", auth_url, temp_dir],
        env=env
    )

    # 2️⃣ Fetch all branches
    subprocess.check_call(
        ["git", "fetch", "origin"],
        cwd=temp_dir
    )

    # 3️⃣ Checkout branch (create if missing)
    subprocess.check_call(
        ["git", "checkout", "-B", branch, f"origin/{branch}"],
        cwd=temp_dir
    )

    return temp_dir



# =========================
# WRITE CI FILE
# =========================
def write_gitlab_ci(repo_dir: str, yaml_content: str):
    file_path = os.path.join(repo_dir, ".gitlab-ci.yml")
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(yaml_content)


# =========================
# WRITE MULTIPLE FILES
# =========================
def write_files(repo_dir: str, files: dict):
    """
    Writes multiple files to the repo directory.
    files: dict where key is relative path (e.g., 'helm/Chart.yaml') and value is content.
    """
    for rel_path, content in files.items():
        abs_path = os.path.join(repo_dir, rel_path)
        os.makedirs(os.path.dirname(abs_path), exist_ok=True)
        with open(abs_path, "w", encoding="utf-8") as f:
            f.write(content)



# =========================
# COMMIT & PUSH (SAFE)
# =========================
def commit_and_push(repo_dir: str, branch: str):
    try:
        user = get_gitlab_user()
        subprocess.check_call(
            ["git", "config", "user.email", user.get("email", "repos.automation@redpincompany.com")],
            cwd=repo_dir
        )
        subprocess.check_call(
            ["git", "config", "user.name", user.get("name", "repos.automation")],
            cwd=repo_dir
        )

        # Stage all changes (including new files in subdirs)
        subprocess.check_call(["git", "add", "."], cwd=repo_dir)

        status = subprocess.check_output(
            ["git", "status", "--porcelain"],
            cwd=repo_dir,
            text=True
        )

        if not status.strip():
            return {
                "message": "No changes detected. Pipeline already up to date.",
                "file_path": ".gitlab-ci.yml",
            }

        subprocess.check_call(
            ["git", "commit", "-m", "Add generated pipeline and helm charts"],
            cwd=repo_dir
        )

        subprocess.check_call(
            ["git", "push", "-u", "origin", branch],
            cwd=repo_dir
        )

        return {
            "message": "Pipeline pushed successfully",
            "file_path": ".gitlab-ci.yml",
        }

    except subprocess.CalledProcessError as e:
        msg = str(e)

        if "failed to push some refs" in msg or "incorrect old value" in msg:
            return {
                "message": "Pipeline already exists and branch is up to date",
                "file_path": ".gitlab-ci.yml",
            }

        raise


# =========================
# MAIN ENTRY
# =========================
def push_pipeline(repo_url: str, branch: str, yaml_content: str):
    repo_dir = None
    try:
        repo_dir = clone_repo(repo_url, branch)
        write_gitlab_ci(repo_dir, yaml_content)
        return commit_and_push(repo_dir, branch)
    finally:
        if repo_dir and os.path.exists(repo_dir):
            shutil.rmtree(repo_dir)


# =========================
# ENABLE RUNNERS
# =========================
def enable_runners_for_project(repo_url: str, version: str, pipeline_type: str = "java"):
    """
    Enable runners for a project based on the pipeline type/version.
    """
    project_path = (
        repo_url
        .replace("https://gitlab.com/", "")
        .replace(".git", "")
    )
    project_encoded = quote_plus(project_path)

    # Runner ID Mapping based on technical stack and version
    # IDs provided by user
    RUNNER_MAPPING = {
        "11": [47642596, 50174630, 47922587, 51379860],
        "17": [48079933, 50174630, 47927584, 50387864],
        "21": [50154240, 50174630, 47941213, 51379886],
        "25": [51483757, 50174630, 51708900],
        "node-18": [51522486],
        "node-20": [47927548, 49532308, 51501849],
        "node-22": [51850236],
    }

    v = version.lower()
    p = pipeline_type.lower()
    runner_ids = []
    
    # Precise matching or fallback to broader categories if needed
    if p in ["java", "maven"]:
        if "11" in v:
            runner_ids = RUNNER_MAPPING.get("11", [])
        elif "17" in v:
            runner_ids = RUNNER_MAPPING.get("17", [])
        elif "21" in v:
            runner_ids = RUNNER_MAPPING.get("21", [])
        elif "25" in v:
            runner_ids = RUNNER_MAPPING.get("25", [])    
        else:
            # Default java runner if version not clearly matched
            runner_ids = [51201596, 50174630]
    elif p in ["node", "nodejs"]:
        if "18" in v:
            runner_ids = RUNNER_MAPPING.get("node-18", [])
        elif "20" in v:
            runner_ids = RUNNER_MAPPING.get("node-20", [])
        elif "22" in v:
            runner_ids = RUNNER_MAPPING.get("node-22", [])
        else:
            # Default node runner placeholder
            runner_ids = [47927548]

    results = []
    for rid in runner_ids:
        if rid == 0: continue # Skip TBD IDs
        
        url = f"{GITLAB_URL}/api/v4/projects/{project_encoded}/runners"
        resp = requests.post(url, headers=HEADERS, data={"runner_id": rid})
        
        if resp.status_code == 201:
            results.append(f"Runner {rid} enabled")
        elif resp.status_code == 409:
            results.append(f"Runner {rid} already enabled")
        else:
            results.append(f"Failed to enable runner {rid}: {resp.text}")

    return results


# =========================
# LIST BRANCHES (UI)
# =========================
def list_branches(repo_url: str) -> list[str]:
    """
    Fetch all branches for a GitLab repository
    Accepts full repo URL
    """

    project_path = (
        repo_url
        .replace("https://gitlab.com/", "")
        .replace(".git", "")
    )

    project_encoded = quote_plus(project_path)

    url = f"{GITLAB_URL}/api/v4/projects/{project_encoded}/repository/branches"

    print(f"DEBUG: Fetching branches for project: {project_path}")
    print(f"DEBUG: Request URL: {url}")
    token_preview = f"{GITLAB_TOKEN[:4]}...{GITLAB_TOKEN[-4:]}" if GITLAB_TOKEN else "None"
    print(f"DEBUG: Using token: {token_preview}")

    resp = requests.get(url, headers=HEADERS)

    if not resp.ok:
        raise Exception(f"Failed to fetch branches: {resp.text}")

    return [b["name"] for b in resp.json()]


# =========================
# CREATE MERGE REQUEST
# =========================
def create_merge_request(repo_url: str, source_branch: str, target_branch: str, title: str):
    """
    Create a merge request in GitLab
    """
    project_path = (
        repo_url
        .replace("https://gitlab.com/", "")
        .replace(".git", "")
    )
    project_encoded = quote_plus(project_path)
    
    url = f"{GITLAB_URL}/api/v4/projects/{project_encoded}/merge_requests"
    
    data = {
        "source_branch": source_branch,
        "target_branch": target_branch,
        "title": title,
        "remove_source_branch": True
    }
    
    resp = requests.post(url, headers=HEADERS, json=data)
    
    if not resp.ok:
        raise Exception(f"Failed to create MR: {resp.text}")
        
    return resp.json()

