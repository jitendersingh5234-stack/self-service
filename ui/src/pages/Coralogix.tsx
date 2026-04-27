import { useState } from "react";
import axios from "axios";
import { useAuth } from "../contexts/AuthContext";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

const Coralogix = () => {
    const { user } = useAuth();
    const [projectName, setProjectName] = useState("");
    const [namespace, setNamespace] = useState("");
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<{ status: string; mr_url: string; branch: string } | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setResult(null);

        try {
            const response = await axios.post(`${API_BASE_URL}/coralogix/configure`, {
                project_name: projectName,
                namespace: namespace,
                username: user?.username || "unknown"
            });
            setResult(response.data);
        } catch (err: any) {
            setError(err.response?.data?.detail || "Failed to configure Coralogix logging.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-container animate-fade-in">
            <div className="page-header">
                <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600">
                    Coralogix Self-Service
                </h1>
                <p className="text-gray-500 dark:text-gray-400 mt-2">
                    Enable Coralogix logging for your application by generating Terraform and creating a Merge Request.
                </p>
            </div>

            <div className="max-w-2xl mx-auto mt-10">
                <div className="bg-white dark:bg-gray-900 rounded-3xl p-8 shadow-xl border border-gray-100 dark:border-gray-800 backdrop-blur-sm">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                                Project Name
                            </label>
                            <input
                                type="text"
                                value={projectName}
                                onChange={(e) => setProjectName(e.target.value)}
                                placeholder="e.g. my-service-api"
                                className="w-full px-5 py-3 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 focus:ring-4 focus:ring-purple-500/20 focus:border-purple-500 transition-all duration-200 outline-none"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                                Namespace
                            </label>
                            <input
                                type="text"
                                value={namespace}
                                onChange={(e) => setNamespace(e.target.value)}
                                placeholder="e.g. my-service-prod"
                                className="w-full px-5 py-3 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 focus:ring-4 focus:ring-purple-500/20 focus:border-purple-500 transition-all duration-200 outline-none"
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full py-4 rounded-2xl font-bold text-white transition-all duration-300 shadow-lg ${
                                loading 
                                ? "bg-gray-400 cursor-not-allowed" 
                                : "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 hover:scale-[1.02] active:scale-95 shadow-purple-500/20"
                            }`}
                        >
                            {loading ? (
                                <div className="flex items-center justify-center gap-2">
                                    <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Configuring Logging...
                                </div>
                            ) : "Enable Coralogix Integration"}
                        </button>
                    </form>

                    {error && (
                        <div className="mt-6 p-4 rounded-2xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400 text-sm font-medium animate-shake">
                             ⚠️ {error}
                        </div>
                    )}

                    {result && (
                        <div className="mt-8 p-6 rounded-3xl bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-900/30 animate-scale-up">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center text-white shadow-lg shadow-green-500/20">
                                    ✓
                                </div>
                                <h3 className="text-lg font-bold text-green-800 dark:text-green-300">Configuration Initiated!</h3>
                            </div>
                            <p className="text-sm text-green-700 dark:text-green-400 mb-6">
                                A new branch <code className="px-2 py-0.5 rounded bg-green-100 dark:bg-green-800 font-mono">{result.branch}</code> has been created and pushed.
                            </p>
                            <a 
                                href={result.mr_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-500 text-white rounded-xl font-bold transition-all duration-200 shadow-md hover:shadow-lg active:scale-95"
                            >
                                View Merge Request ↗
                            </a>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Coralogix;
