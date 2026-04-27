export interface PipelineSelection {
  pipeline_type: string;
  deploy_target: string;
  java_version: string;
}

export interface RepoInfo {
  repo_url: string;
  branch: string;
}

export interface PushPipelineRequest {
  pipeline_type: string;
  deploy_target: string;
  java_version: string;
  repo_url: string;
  branch: string;
}
