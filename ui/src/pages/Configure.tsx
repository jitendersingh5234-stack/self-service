import { useEffect, useMemo, useState, useCallback } from "react";
import { getCapabilities } from "../api/capabilities";
import type { Capability } from "../api/capabilities";

interface ConfigureProps {
  onNext: (selection: {
    pipeline_type: string;
    deploy_target: string;
    version: string;
    create_ecr: boolean;
  }) => void;
}

export default function Configure({ onNext }: ConfigureProps) {
  const [capabilities, setCapabilities] = useState<Capability[]>([]);
  const [pipeline, setPipeline] = useState("");
  const [deploy, setDeploy] = useState("");
  const [version, setVersion] = useState("");
  const [createEcr, setCreateEcr] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch capabilities
  useEffect(() => {
    getCapabilities()
      .then(setCapabilities)
      .catch(() => setError("Failed to load capabilities"))
      .finally(() => setLoading(false));
  }, []);

  const selectedPipeline = useMemo(
    () => capabilities.find((c) => c.pipeline_type === pipeline),
    [capabilities, pipeline]
  );

  const canSelectDeploy = Boolean(pipeline);
  const canSelectVersion = Boolean(deploy);
  const canContinue = Boolean(pipeline && deploy && version);

  const handlePipelineChange = useCallback((value: string) => {
    setPipeline(value);
    setDeploy("");
    setVersion("");
  }, []);

  const handleDeployChange = useCallback((value: string) => {
    setDeploy(value);
    setVersion("");
  }, []);

  const baseSelectClass =
    "w-full rounded-md border p-2.5 focus:outline-none focus:ring-2 transition-all duration-200";

  if (loading) {
    return <div className="p-6 text-center text-gray-600 dark:text-gray-300 animate-pulse">Loading capabilities…</div>;
  }

  if (error) {
    return <div className="p-6 text-center text-red-600 dark:text-red-400">{error}</div>;
  }

  return (
    <div className="p-6 flex justify-center">
      <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 space-y-6 animate-slide-up border border-gray-100 dark:border-gray-700">
        {/* Header */}
        <header className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Step 1 of 3</p>
          <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
            <span></span> Create CI/CD Pipeline
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Select your stack and deployment environment.
          </p>
        </header>

        {/* Pipeline Selector */}
        <div className="space-y-2">
          <label htmlFor="pipeline" className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
            <span>📦</span> Pipeline Type
          </label>
          <select
            id="pipeline"
            value={pipeline}
            onChange={(e) => handlePipelineChange(e.target.value)}
            className={`${baseSelectClass} ${pipeline
                ? "border-blue-400 ring-1 ring-blue-100 dark:ring-blue-900/30"
                : "border-gray-300 dark:border-gray-600"
              } dark:bg-gray-700 dark:text-white hover:border-blue-500`}
          >
            <option value="">Select a pipeline</option>
            {capabilities.map((c) => (
              <option key={c.pipeline_type} value={c.pipeline_type}>
                {c.pipeline_type.charAt(0).toUpperCase() + c.pipeline_type.slice(1)}
              </option>
            ))}
          </select>
        </div>

        {/* Deployment Target Selector */}
        <div className="space-y-2">
          <label htmlFor="deploy" className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
            <span>🎯</span> Deployment Target
          </label>
          <select
            id="deploy"
            value={deploy}
            disabled={!canSelectDeploy}
            onChange={(e) => handleDeployChange(e.target.value)}
            className={`${baseSelectClass} ${canSelectDeploy
                ? deploy
                  ? "border-blue-400 ring-1 ring-blue-100 dark:ring-blue-900/30 dark:bg-gray-700 dark:text-white"
                  : "border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white hover:border-blue-500"
                : "border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 cursor-not-allowed text-gray-400 dark:text-gray-500"
              }`}
          >
            <option value="">Select deployment target</option>
            {selectedPipeline?.deploy_targets.map((d) => (
              <option key={d} value={d}>
                {d.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        {/* Version Selector */}
        {selectedPipeline?.versions && (
          <div className="space-y-2">
            <label htmlFor="version" className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
              <span>⚙️</span> {pipeline === "node" ? "Node Version" : "Java Version"}
            </label>
            <select
              id="version"
              value={version}
              disabled={!canSelectVersion}
              onChange={(e) => setVersion(e.target.value)}
              className={`${baseSelectClass} ${canSelectVersion
                  ? version
                    ? "border-blue-400 ring-1 ring-blue-100 dark:ring-blue-900/30 dark:bg-gray-700 dark:text-white"
                    : "border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white hover:border-blue-500"
                  : "border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 cursor-not-allowed text-gray-400 dark:text-gray-500"
                }`}
            >
              <option value="">Select version</option>
              {selectedPipeline.versions.map((v) => (
                <option key={v} value={v}>
                  {v.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* ECR Creation Toggle */}
        <div className="pt-2">
          <label className="flex items-center gap-3 cursor-pointer group">
            <div className="relative">
              <input
                type="checkbox"
                checked={createEcr}
                onChange={(e) => setCreateEcr(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
            </div>
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-blue-600 transition-colors">
              Create ECR Repository via Terraform MR
            </span>
          </label>
          <p className="mt-1 ml-14 text-xs text-gray-500 dark:text-gray-400">
            Automatically submits a Merge Request to <code className="bg-gray-100 dark:bg-gray-800 px-1 rounded">terraform-cdh-infraops</code> for your new service.
          </p>
        </div>

        {/* Continue Button */}
        <button
          disabled={!canContinue}
          onClick={() =>
            onNext({
              pipeline_type: pipeline,
              deploy_target: deploy,
              version,
              create_ecr: createEcr,
            })
          }
          className={`w-full py-4 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 group ${canContinue
              ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_8px_16px_rgba(37,99,235,0.2)] hover:shadow-[0_12px_24px_rgba(37,99,235,0.3)] hover:scale-[1.02] active:scale-95"
              : "bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-700/50 dark:text-gray-500"
            }`}
        >
          Continue
          <span className={`transition-transform duration-300 ${canContinue ? "group-hover:translate-x-1" : ""}`}>→</span>
        </button>
      </div>
    </div>
  );
}
