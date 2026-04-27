from pydantic import BaseModel
from typing import Dict, Any, Optional, List

class SecretPayload(BaseModel):
    secret_name: str
    
    # Branching logic: either supply env_values to fully overwrite/create, or new_keys to just unpack and append
    env_values: Optional[Dict[str, Any]] = None
    new_keys: Optional[List[str]] = None
    
    # Only strictly necessary if recreating the TF block completely:
    role_arn: Optional[str] = None
    role_arn_mapping: Optional[Dict[str, Any]] = None
    display_name: Optional[str] = None
    kms_policy_file: Optional[str] = None
    alias_name: Optional[str] = None
    aws_secret_name: Optional[str] = None
    role_arn_var_name: Optional[str] = None
    target_envs: Optional[List[str]] = None
    username: Optional[str] = None
