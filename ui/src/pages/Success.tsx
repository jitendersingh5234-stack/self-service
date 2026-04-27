import { useState } from "react";
import { pushPipelineToRepo } from "../api/pipeline";

interface PushResult {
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

interface SuccessProps {
  payload: {
    pipeline_type: string;
    deploy_target: string;
    version: string;
    repo_url: string;
    branch: string;
    create_ecr: boolean;
  };
}

export default function Success({ payload }: SuccessProps) {
  const [result, setResult] = useState<PushResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handlePush = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await pushPipelineToRepo(payload);
      setResult(res);
    } catch (err) {
      console.error(err);
      setError("Failed to push .gitlab-ci.yml to repository. Please check your connection and configuration.");
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success": return "✅";
      case "error": return "❌";
      case "exists": return "ℹ️";
      default: return "⚠️";
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case "success": return "bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800 text-green-800 dark:text-green-300";
      case "error": return "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800 text-red-800 dark:text-red-300";
      case "exists": return "bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300";
      default: return "bg-yellow-50 dark:bg-yellow-900/10 border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-300";
    }
  };

  return (
    <div className="p-6 flex justify-center">
      <div className="w-full max-w-2xl bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 animate-slide-up border border-gray-100 dark:border-gray-700">
        {/* Header */}
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Final Step</p>
          <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
            <span>{result ? "📋 Deployment Report" : "🎉 Pipeline Ready"}</span>
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
            {result ? "Review the status of your deployment across all services." : "Now push the generated configuration to your repository."}
          </p>
        </div>

        <div className="space-y-6 mb-8">
          {error && (
            <div className="rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-4 text-sm text-red-700 dark:text-red-400 flex items-center gap-3 animate-fade-in">
              <span>❌</span> {error}
            </div>
          )}

          {result ? (
            <div className="space-y-6 animate-fade-in">
              {/* GitLab Status Card */}
              <div className={`p-5 rounded-2xl border ${getStatusClass(result.details.gitlab.status)}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{getStatusIcon(result.details.gitlab.status)}</span>
                    <span className="font-bold text-lg">GitLab Pipeline</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">Step 1</span>
                </div>
                <div className="space-y-2 opacity-90 pl-9">
                  <p className="text-sm">{result.details.gitlab.message}</p>
                  {result.details.gitlab.commit_id && (
                    <div className="flex items-center gap-2 text-xs font-mono bg-white/40 dark:bg-black/20 p-2 rounded-lg">
                      <span className="opacity-60">ID:</span>
                      <span className="font-bold">{result.details.gitlab.commit_id}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Runners Status Card */}
              <div className={`p-5 rounded-2xl border ${getStatusClass(result.details.runners.status)}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{getStatusIcon(result.details.runners.status)}</span>
                    <span className="font-bold text-lg">GitLab Runners</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">Step 2</span>
                </div>
                <div className="space-y-1 opacity-90 pl-9">
                  {result.details.runners.messages.map((ms, idx) => (
                    <p key={idx} className="text-xs flex items-center gap-2">
                      <span className="text-[8px]">●</span> {ms}
                    </p>
                  ))}
                </div>
              </div>

              {/* ECR Status Card (Conditional) */}
              {result.details.ecr && (
                <div className={`p-5 rounded-2xl border ${getStatusClass(result.details.ecr.status)}`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{getStatusIcon(result.details.ecr.status)}</span>
                      <span className="font-bold text-lg">ECR Repository</span>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">Step 3</span>
                  </div>
                  <div className="space-y-2 opacity-90 pl-9">
                    <p className="text-sm">
                      {result.details.ecr.status === "success" 
                        ? "Terraform Merge Request created successfully." 
                        : result.details.ecr.message || "Failed to create MR."}
                    </p>
                    {result.details.ecr.mr_url && (
                      <a 
                        href={result.details.ecr.mr_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        <span>🔗</span> View Merge Request
                      </a>
                    )}
                  </div>
                </div>
              )}

              <div className="pt-4 flex gap-4">
                <button
                  onClick={() => window.location.reload()}
                  className="flex-1 py-4 rounded-xl font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600 transition-all duration-200"
                >
                  Start New Pipeline
                </button>
                {result.status !== "success" && (
                  <button
                    onClick={handlePush}
                    className="flex-1 py-4 rounded-xl font-bold bg-blue-600 text-white hover:bg-blue-700 transition-all duration-200"
                  >
                    Retry Failed Steps
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="p-6 rounded-xl border border-blue-100 dark:border-blue-900/30 bg-blue-50/30 dark:bg-blue-900/10 space-y-4">
                <h3 className="text-xs font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wider">Configuration Summary</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm font-medium">
                  <div className="flex flex-col">
                    <span className="text-[10px] opacity-60 uppercase">Environment</span>
                    <span className="text-gray-900 dark:text-gray-100 uppercase">{payload.deploy_target}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] opacity-60 uppercase">Branch</span>
                    <span className="text-gray-900 dark:text-gray-100">{payload.branch}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] opacity-60 uppercase font-mono">ArgoCD App</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-mono">{payload.repo_url.split("/").pop()?.replace(".git", "")}-{payload.deploy_target}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] opacity-60 uppercase">ECR Creation</span>
                    <span className={payload.create_ecr ? "text-green-600 font-bold" : "text-gray-500"}>
                      {payload.create_ecr ? "Enabled" : "Disabled"}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={handlePush}
                disabled={loading}
                className={`w-full py-4 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-3 group ${loading
                  ? "bg-gray-100 text-gray-400 cursor-wait dark:bg-gray-700/50 dark:text-gray-500"
                  : "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_8px_16px_rgba(37,99,235,0.2)] hover:shadow-[0_12px_24px_rgba(37,99,235,0.3)] hover:scale-[1.02] active:scale-95"
                  }`}
              >
                {loading ? (
                  <>
                    <span className="animate-spin text-xl text-blue-400">⚙️</span>
                    Processing Deployment...
                  </>
                ) : (
                  <>
                    Deploy to Infrastructure
                    <span className="transition-transform duration-300 group-hover:translate-x-1">🚀</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

