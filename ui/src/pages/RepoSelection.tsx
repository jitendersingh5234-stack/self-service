import { useState } from "react";
import { fetchBranches } from "../api/pipeline";

export interface RepoInfo {
  repo_url: string;
  branch: string;
}

interface RepoSelectionProps {
  onBack: () => void;
  onNext: (repo: RepoInfo) => void;
}

export default function RepoSelection({ onBack, onNext }: RepoSelectionProps) {
  const [repoUrl, setRepoUrl] = useState("");
  const [branches, setBranches] = useState<string[]>([]);
  const [branch, setBranch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFetchBranches = async () => {
    if (!repoUrl) return;

    setLoading(true);
    setError("");
    setBranches([]);
    setBranch("");

    try {
      const data = await fetchBranches(repoUrl);
      setBranches(data);
    } catch (err) {
      console.error(err);
      setError("Unable to fetch branches. Check repository access.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 flex justify-center">
      <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 animate-slide-up border border-gray-100 dark:border-gray-700">
        {/* Header */}
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Step 2 of 3</p>
          <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
            <span>📁</span> Select Git Repository
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
            Connect your project repository.
          </p>
        </div>

        {/* Repository URL */}
        <div className="mb-4">
          <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1">
            <span>🔗</span> Repository URL
          </label>
          <div className="relative">
            <input
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://gitlab.com/group/project.git"
              className="w-full rounded-md border border-gray-300 dark:border-gray-600 p-3 pl-4 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:bg-gray-700 dark:text-white hover:border-blue-400 transition-all duration-200 shadow-sm"
            />
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 italic px-1">
            💡 Must be accessible by the GitLab token.
          </p>
        </div>

        {/* Fetch Branches */}
        <button
          onClick={handleFetchBranches}
          disabled={!repoUrl || loading}
          className={`w-full mb-6 py-3 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 ${loading
              ? "bg-blue-400 text-white cursor-wait animate-pulse"
              : repoUrl
                ? "bg-white text-blue-600 border-2 border-blue-600 hover:bg-blue-50 dark:bg-transparent dark:text-blue-400 dark:border-blue-400 dark:hover:bg-blue-900/20"
                : "bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-700/50 dark:text-gray-500 border-2 border-transparent"
            }`}
        >
          {loading ? "📡 Fetching branches…" : "🔍 Fetch Branches"}
        </button>

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-4 text-sm text-red-700 dark:text-red-400 flex items-center gap-3 animate-fade-in">
            <span>⚠️</span> {error}
          </div>
        )}

        {/* Branch Selection */}
        {branches.length > 0 && (
          <div className="mb-8 space-y-2 animate-fade-in">
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
              <span>🔀</span> Branch
            </label>
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full rounded-md border border-gray-300 dark:border-gray-600 p-3 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:bg-gray-700 dark:text-white hover:border-blue-400 transition-all duration-200"
            >
              <option value="">Select a branch</option>
              {branches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex gap-4">
          <button
            onClick={onBack}
            className="flex-1 py-3 rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600 transition-all duration-200 font-semibold"
          >
            ← Back
          </button>

          <button
            disabled={!repoUrl || !branch}
            onClick={() => onNext({ repo_url: repoUrl, branch })}
            className={`flex-1 py-3 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 group ${repoUrl && branch
                ? "bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-[0_8px_16px_rgba(5,150,105,0.2)] hover:shadow-[0_12px_24px_rgba(5,150,105,0.3)] hover:scale-[1.02] active:scale-95"
                : "bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-700/50 dark:text-gray-500"
              }`}
          >
            Continue
            <span className={`transition-transform duration-300 ${repoUrl && branch ? "group-hover:translate-x-1" : ""}`}>→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
