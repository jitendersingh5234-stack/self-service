import axios from "axios";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

/* ---------------- TYPES ---------------- */

export interface GeneratePipelineRequest {
  pipeline_type: string;
  deploy_target: string;
  version: string;
}

export interface PushPipelineRequest extends GeneratePipelineRequest {
  repo_url: string;   // 🔥 REQUIRED (used for git clone)
  branch: string;     // 🔥 REQUIRED
  create_ecr?: boolean;
}

export interface PushPipelineResponse {
  status: string;
  message: string;
  details: {
    gitlab: {
      status: string;
      message: string;
      commit_id?: string;
      file_path?: string;
    };
    runners: {
      status: string;
      messages: string[];
    };
    argocd: {
      status: string;
      messages: string[];
      app_name?: string;
      namespace?: string;
    };
    ecr?: {
      status: string;
      mr_url?: string;
      branch?: string;
      message?: string;
    } | null;
  };
  branch: string;
}

export interface ArgoCDAppRequest {
  app_name: string;
  repo_url: string;
  environment: string;
  namespace?: string;
  path?: string;
  value_files?: string[];
  branch?: string;
  cluster_url?: string;
}

export interface ArgoCDAppResponse {
  status: string;
  message: string;
}

/* ---------------- API CALLS ---------------- */

/* ✅ REGISTER REPO IN ARGOCD */
export const addArgoCDRepo = async (
  repo_url: string
): Promise<ArgoCDAppResponse> => {
  const res = await axios.post(
    `${API_BASE}/argocd/add-repo`,
    { repo_url }
  );
  return res.data;
};

/* ✅ CREATE ARGOCD APP INDEPENDENTLY */
export const createArgoCDApp = async (
  payload: ArgoCDAppRequest
): Promise<ArgoCDAppResponse> => {
  const res = await axios.post(
    `${API_BASE}/argocd/create-app`,
    payload
  );
  return res.data;
};

/* ✅ PREVIEW YAML (NO GITLAB CALL) */
export const generatePipeline = async (
  payload: GeneratePipelineRequest
): Promise<string> => {
  const res = await axios.post(
    `${API_BASE}/generate/pipeline`,
    payload,
    {
      responseType: "text", // 🔥 YAML is plain text
    }
  );

  return res.data;
};

/* ✅ PUSH TO GITLAB (CLONE → COMMIT → PUSH) */
export const pushPipelineToRepo = async (
  payload: PushPipelineRequest
): Promise<PushPipelineResponse> => {
  const res = await axios.post(
    `${API_BASE}/gitlab/push-pipeline`,
    payload
  );

  return res.data;
};


// frontend/src/api/pipeline.ts

export const fetchBranches = async (repo_url: string): Promise<string[]> => {
  const res = await axios.get(
    `${API_BASE}/gitlab/branches`,
    { params: { repo_url } }
  );

  // ✅ normalize all backend formats
  const data = res.data;

  if (Array.isArray(data)) {
    // case: ["main", "dev"]
    if (typeof data[0] === "string") return data;

    // case: [{ name: "main" }]
    return data.map((b) => b.name);
  }

  // case: { branches: [...] }
  if (data.branches) {
    return data.branches;
  }

  return [];
};
