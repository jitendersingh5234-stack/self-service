from pydantic import BaseModel
from typing import Optional

class RepoAddRequest(BaseModel):
    repo_url: str

class AppCreateRequest(BaseModel):
    app_name: str
    repo_url: str
    environment: str
    namespace: Optional[str] = None
    path: str = "helm"
    value_files: Optional[list[str]] = None
    branch: str = "HEAD"
    cluster_url: Optional[str] = None
