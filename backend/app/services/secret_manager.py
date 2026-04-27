import os
import re
import json
import uuid
import subprocess
import shutil
import stat
from app.schemas.secret import SecretPayload
from app.services.gitlab_service import clone_repo, commit_and_push, create_merge_request

COREAPPS_REPO_URL = "https://gitlab.com/redpinholdings/devops/terraform/terraform-cdh-coreapps-eks.git"

def remove_readonly(func, path, _):
    os.chmod(path, stat.S_IWRITE)
    func(path)

def get_existing_secrets() -> list[str]:
    repo_dir = None
    try:
        repo_dir = clone_repo(COREAPPS_REPO_URL, "develop")
        tf_file_path = os.path.join(repo_dir, "coreapps", "secrets", "local.tf")
        if not os.path.exists(tf_file_path):
            return []
            
        with open(tf_file_path, "r", encoding="utf-8") as f:
            content = f.read()

        # Match names like: some_secret = {
        # This regex looks for variable assignments at the second level (inside the locals block)
        pattern = r"(?m)^[ \t]{2}([a-zA-Z0-9_]+)\s*=\s*{"
        matches = re.findall(pattern, content)
        
        # Filter: only keep those that follow the env = "json" pattern inside
        # and EXCLUDE those that are role_arn mappings.
        secrets = []
        for match in matches:
            # Exclude known non-secret patterns
            if match.lower().endswith("role_arn"):
                continue
                
            # Check the block content for common env keys (sit, uat, prod)
            block_pattern = rf"(?m)^[ \t]{{2}}{match}\s*=\s*{{([\s\S]*?)^[ \t]{{2}}}}"
            block_match = re.search(block_pattern, content)
            if block_match:
                block_content = block_match.group(1)
                if any(x in block_content for x in ['sit =', 'uat =', 'prod =']):
                    secrets.append(match)
                    
        return list(set(secrets))
    finally:
        if repo_dir and os.path.exists(repo_dir):
            shutil.rmtree(repo_dir, onerror=remove_readonly)

def update_local_tf_secret(payload: SecretPayload) -> bool:
    repo_dir = None
    try:
        repo_dir = clone_repo(COREAPPS_REPO_URL, "develop")
        
        branch_name = f"feature/create-secret-{payload.secret_name}-{uuid.uuid4().hex[:8]}"
        subprocess.check_call(["git", "checkout", "-b", branch_name], cwd=repo_dir)

        # 1. Update local.tf
        tf_file_path = os.path.join(repo_dir, "coreapps", "secrets", "local.tf")
        if not os.path.exists(tf_file_path):
            raise FileNotFoundError(f"Missing file: {tf_file_path}")
            
        with open(tf_file_path, "r", encoding="utf-8") as f:
            local_content = f.read()

        secret_name = payload.secret_name
        
        pattern = rf"(?m)^([ \t]*{secret_name}\s*=\s*{{)([\s\S]*?)^([ \t]*}})"
        match = re.search(pattern, local_content)

        if payload.new_keys and match:
            prefix_group = match.group(1)
            content_group = match.group(2)
            suffix_group = match.group(3)
            
            new_content_lines = []
            for line in content_group.split('\n'):
                m_line = re.match(r'^([ \t]*)([a-zA-Z0-9_\-]+)\s*=\s*"(.*?)"([ \t]*)$', line)
                if m_line:
                    indent = m_line.group(1)
                    env_name = m_line.group(2)
                    json_str_escaped = m_line.group(3)
                    tail = m_line.group(4)
                    
                    json_str = json_str_escaped.replace('\\"', '"')
                    try:
                        obj = {} if not json_str.strip() else json.loads(json_str)
                    except Exception:
                        obj = {}
                        
                    # Check if this environment should be updated
                    should_update = True
                    if payload.target_envs:
                        # Clean env_name for comparison (it might be 'sit', 'uat', etc.)
                        clean_env = env_name.strip().lower()
                        # Simple inclusion check (handles case where user sends ['sit'] and HCL has 'sit')
                        if clean_env not in [te.lower() for te in payload.target_envs]:
                            should_update = False
                            
                    modified = False
                    if should_update:
                        for k in payload.new_keys:
                            if k not in obj:
                                obj[k] = ""
                                modified = True
                            
                    if modified:
                        new_json_str = json.dumps(obj).replace('"', '\\"')
                        new_line = f'{indent}{env_name} = "{new_json_str}"{tail}'
                        new_content_lines.append(new_line)
                    else:
                        new_content_lines.append(line)
                else:
                    new_content_lines.append(line)
                    
            new_block = prefix_group + "\n".join(new_content_lines) + suffix_group
            local_content = local_content.replace(match.group(0), new_block)
            
        elif payload.env_values:
            env_values = payload.env_values
            
            block_lines = [f"  {secret_name} = {{"]
            for env, val in env_values.items():
                if isinstance(val, dict):
                    val_str = json.dumps(val).replace('"', '\\"')
                else:
                    try:
                        val_json = json.loads(val)
                        val_str = json.dumps(val_json).replace('"', '\\"')
                    except Exception:
                        val_str = str(val).replace('"', '\\"')
                block_lines.append(f"    {env} = \"{val_str}\"")
                
            block_lines.append("  }")

            if payload.role_arn_mapping and payload.role_arn:
                role_var_name = payload.role_arn.replace("local.", "")
                block_lines.append("")
                block_lines.append(f"  {role_var_name} = {{")
                for env, val in payload.role_arn_mapping.items():
                    val_str = str(val)
                    if not val_str.startswith('"') and not val_str.endswith('"'):
                        val_str = f'"{val_str}"'
                    block_lines.append(f"    {env} = {val_str}")
                block_lines.append("  }")

            new_block = "\n".join(block_lines)
            
            if match:
                local_content = local_content.replace(match.group(0), new_block)
            else:
                last_brace_idx = local_content.rfind("}")
                if last_brace_idx != -1:
                    local_content = local_content[:last_brace_idx] + new_block + "\n" + local_content[last_brace_idx:]
                else:
                    raise ValueError("Invalid HCL format: missing enclosing '}' for locals")
                    
            # 2. Update secrets-manager.tf safely
            sm_file_path = os.path.join(repo_dir, "coreapps", "secrets", "secrets-manager.tf")
            if os.path.exists(sm_file_path) and payload.role_arn:
                prefix = secret_name.replace("_secret", "")
                
                display_name = payload.display_name or prefix.replace('_', ' ').title()
                
                kms_policy_prefix = payload.kms_policy_file or prefix.replace('_', '-')
                policy_file_name = f"{kms_policy_prefix}-kms-policy.json"
                
                alias_name = payload.alias_name or f"eks-{prefix.replace('_', '-')}-secrets"
                aws_secret_name = payload.aws_secret_name or f"eks-{prefix.replace('_', '-')}-main"
                
                role_arn_var = payload.role_arn_var_name or f"coreapps_eks_{prefix}_svc_acc_role_arn"
                role_arn_value = payload.role_arn
                
                # 3. Create the KMS Policy JSON File
                policy_content = f"""{{
  "Version": "2012-10-17",
  "Statement": [
    {{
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
        "kms:UntagResource",
        "kms:Encrypt",
        "kms:Decrypt",
        "kms:ReEncrypt*",
        "kms:GenerateDataKey*"
      ],
      "Resource": "*",
      "Condition": {{
        "ArnEquals": {{
          "aws:PrincipalArn": [
            "${{devops_role_arn}}",
            "${{gitlab_role_arn}}"
          ]
        }}
      }}
    }},
    {{
      "Sid": "Allow use of the key",
      "Effect": "Allow",
      "Principal": "*",
      "Action": [
        "kms:Encrypt",
        "kms:Decrypt",
        "kms:ReEncrypt*",
        "kms:GenerateDataKey*",
        "kms:DescribeKey"
      ],
      "Resource": "*",
      "Condition": {{
        "ArnEquals": {{
          "aws:PrincipalArn": ["${{{role_arn_var}}}"]
        }}
      }}
    }}
  ]
}}"""
                templates_dir = os.path.join(repo_dir, "coreapps", "secrets", "templates")
                os.makedirs(templates_dir, exist_ok=True)
                policy_path = os.path.join(templates_dir, policy_file_name)
                with open(policy_path, "w", encoding="utf-8") as pol_f:
                    pol_f.write(policy_content)
                
                # 4. Write Template
                sm_template = f"""
###############################
#Secrets for {display_name}
## KMS key to encrypt/decrypt {display_name} secret ..
data "template_file" "{prefix}_secrets_kms_key_policy" {{
  template = file("${{path.cwd}}/templates/{policy_file_name}")
  vars = {{
    devops_role_arn                                  = data.aws_iam_role.cdh_devops_admin_role.arn
    {role_arn_var} = "{role_arn_value}"
    app_group                                        = var.app_group
    app_env                                          = lower(var.app_env)
    aws_region                                       = var.aws_region
    gitlab_role_arn                                  = data.aws_iam_role.cdh_gitlab_role.arn
  }}
}}

## KMS key to secure  {display_name} secret 
resource "aws_kms_key" "{prefix}_secrets_kms_key" {{
  count               = var.app_env == "SIT" || var.app_env == "UAT" || var.app_env == "PROD" ? 1 : 0
  description         = "KMS key to encrypt/decrypt {display_name}"
  enable_key_rotation = true
  policy              = data.template_file.{prefix}_secrets_kms_key_policy.rendered
}}

resource "aws_kms_alias" "{prefix}_secrets_kms_key_alias" {{
  count         = var.app_env == "SIT" || var.app_env == "UAT" || var.app_env == "PROD" ? 1 : 0
  name          = "alias/${{var.app_group}}-${{lower(var.app_env)}}-${{var.app_parent}}-{alias_name}-kms-key"
  target_key_id = aws_kms_key.{prefix}_secrets_kms_key.0.key_id
}}

#Creating Secrets for {display_name}
resource "aws_secretsmanager_secret" "{prefix}_secret" {{
  count       = var.app_env == "SIT" || var.app_env == "UAT" || var.app_env == "PROD" ? 1 : 0
  description = "{display_name} secrets"
  kms_key_id  = aws_kms_key.{prefix}_secrets_kms_key.0.arn
  name        = "${{var.app_group}}-${{lower(var.app_env)}}-${{var.app_parent}}-{aws_secret_name}"
}}
resource "aws_secretsmanager_secret_version" "{prefix}_secret_version" {{
  count         = var.app_env == "SIT" || var.app_env == "UAT" || var.app_env == "PROD" ? 1 : 0
  secret_id     = aws_secretsmanager_secret.{prefix}_secret.0.id
  secret_string = local.{secret_name}[lower(var.app_env)]
}}
"""
                with open(sm_file_path, "r", encoding="utf-8") as sm_f:
                    sm_content = sm_f.read()
                    
                if f'resource "aws_secretsmanager_secret" "{prefix}_secret"' not in sm_content:
                    with open(sm_file_path, "a", encoding="utf-8") as sm_fa:
                        sm_fa.write("\n" + sm_template)
                        
        else:
            raise ValueError("No payload operation specified. Try matching an existing target with 'new_keys' mapping or establishing complete state with 'env_values'.")

        # Write finally
        with open(tf_file_path, "w", encoding="utf-8") as f:
            f.write(local_content)

        # Commit and push
        res = commit_and_push(repo_dir, branch_name)
        if "No changes detected" in res.get("message", ""):
            return True
            
        title = f"Secret Update: {secret_name} keys injection" if payload.new_keys else f"Add/Update module definition for secret {secret_name}"
        create_merge_request(COREAPPS_REPO_URL, branch_name, "develop", title)
        
        return True
    finally:
        if repo_dir and os.path.exists(repo_dir):
            shutil.rmtree(repo_dir, onerror=remove_readonly)
