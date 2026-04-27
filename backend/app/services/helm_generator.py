
import yaml
import os
from pathlib import Path

def load_template(template_name: str) -> str:
    """Load a Helm template file from the helm_templates directory."""
    template_dir = Path(__file__).parent / "helm_templates"
    template_path = template_dir / template_name
    with open(template_path, "r", encoding="utf-8") as f:
        return f.read()

def render_template(template_content: str, **kwargs) -> str:
    """Simple template rendering using string replacement."""
    result = template_content
    for key, value in kwargs.items():
        placeholder = f"{{{{ {key} }}}}"
        result = result.replace(placeholder, str(value))
    return result

def generate_helm_chart(project_name: str, app_version: str, pipeline_type: str = "java") -> dict:
    """
    Generates a dictionary of filenames and their content for a basic Helm chart,
    including values files for SIT, UAT, and PROD.
    """
    chart_name = project_name.replace(" ", "-").lower()
    
    # Template variables common to all environments
    base_vars = {
        "chart_name": chart_name,
        "project_name": project_name,
        "app_version": app_version
    }

    # Load and render Chart.yaml
    chart_template = load_template("Chart.yaml.template")
    chart_yaml_content = render_template(chart_template, **base_vars)
    
    # Load Kubernetes shared templates
    deployment_yaml = load_template("deployment.yaml")
    service_yaml = load_template("service.yaml")
    ingress_yaml = load_template("ingress.yaml")
    serviceaccount_yaml = load_template("serviceaccount.yaml")
    pdb_yaml = load_template("pdb.yaml")
    keda_scaling_yaml = load_template("keda-scaledobject.yaml")
    namespace_yaml = load_template("namespace.yaml")
    helpers_tpl = load_template("_helpers.tpl")

    chart_files = {
        "Chart.yaml": chart_yaml_content,
        "templates/deployment.yaml": deployment_yaml,
        "templates/service.yaml": service_yaml,
        "templates/ingress.yaml": ingress_yaml,
        "templates/serviceaccount.yaml": serviceaccount_yaml,
        "templates/pdb.yaml": pdb_yaml,
        "templates/keda-scaledobject.yaml": keda_scaling_yaml,
        "templates/namespace.yaml": namespace_yaml,
        "templates/_helpers.tpl": helpers_tpl,
    }

    # Include SecretProviderClass for both Java/Maven and Node projects
    secretprovider_yaml = load_template("secretproviderclass.yaml")
    chart_files["templates/secretproviderclass.yaml"] = secretprovider_yaml

    # Generate values files for multiple environments
    values_template = load_template("values.yaml.template")
    environments = ["sit", "uat", "prod"]
    
    for env in environments:
        env_vars = base_vars.copy()
        env_vars["environment"] = env
        env_vars["environment_upper"] = env.upper()
        
        # Add environment-specific secrets block
        env_vars["secrets_block"] = f"""secrets:
    DB_PASSWORD:
      secretKeyRef:
        name: {chart_name}-secrets
        key: db-password"""
            
        env_vars["secret_provider_block"] = f"""secretProviderClass:
  name: {chart_name}-secrets
  awsSecretName: cdh-{env}-euw2-{chart_name}-secrets
  k8sSecretName: {chart_name}-secrets
  keys:
    - awsSecretKey: db-password
      objectName: db-password
      key: db-password"""

        values_content = render_template(values_template, **env_vars)
        chart_files[f"values-{env}.yaml"] = values_content

    return chart_files

