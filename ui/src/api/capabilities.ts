import axios from "axios";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

export interface Capability {
  pipeline_type: string;
  deploy_targets: string[];
  versions: string[];
}

export const getCapabilities = async (): Promise<Capability[]> => {
  const res = await axios.get(`${API_BASE}/capabilities/pipelines`);
  return res.data;
};

