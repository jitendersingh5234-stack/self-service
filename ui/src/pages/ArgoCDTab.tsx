import { useState, useEffect } from "react";
import { fetchBranches, createArgoCDApp, addArgoCDRepo } from "../api/pipeline";

export default function ArgoCDTab() {
    const [repoUrl, setRepoUrl] = useState("");
    const [branches, setBranches] = useState<string[]>([]);
    const [branch, setBranch] = useState("");
    const [environment, setEnvironment] = useState("sit");
    const [appName, setAppName] = useState("");
    const [namespace, setNamespace] = useState("");
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(false);
    const [repoStatus, setRepoStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [appStatus, setAppStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [cluster, setCluster] = useState("https://kubernetes.default.svc");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Auto-generate App Name and Namespace
    useEffect(() => {
        if (repoUrl) {
            const name = repoUrl.split("/").pop()?.replace(".git", "") || "";
            if (name) {
                setAppName(`${name}-${environment}`);
                setNamespace(name);
            }
        } else {
            setAppName("");
            setNamespace("");
        }
    }, [repoUrl, environment]);

    const handleFetchBranches = async () => {
        if (!repoUrl) return;
        setFetching(true);
        setError("");
        try {
            const data = await fetchBranches(repoUrl);
            setBranches(data);
            if (data.length > 0 && !branch) setBranch(data[0]);
        } catch (err) {
            setError("Unable to fetch branches. Check repository access.");
        } finally {
            setFetching(false);
        }
    };

    const handleRegisterRepo = async () => {
        if (!repoUrl) return;
        setRepoStatus('loading');
        setError("");
        setSuccess("");
        try {
            const res = await addArgoCDRepo(repoUrl);
            setRepoStatus('success');
            setSuccess(res.message);
        } catch (err: any) {
            setRepoStatus('error');
            setError(err.response?.data?.detail || "Failed to register repository.");
        }
    };

    const handleCreateApp = async () => {
        setAppStatus('loading');
        setError("");
        setSuccess("");
        try {
            const res = await createArgoCDApp({
                app_name: appName,
                repo_url: repoUrl,
                environment: environment,
                namespace: namespace,
                branch: branch,
                path: "helm",
                cluster_url: cluster
            });
            setAppStatus('success');
            setSuccess(res.message);
        } catch (err: any) {
            setAppStatus('error');
            setError(err.response?.data?.detail || "Failed to create ArgoCD application.");
        }
    };

    const handleFullAutomation = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        setSuccess("");

        try {
            // Step 1: Add Repo
            setRepoStatus('loading');
            await addArgoCDRepo(repoUrl);
            setRepoStatus('success');

            // Step 2: Create App
            setAppStatus('loading');
            await createArgoCDApp({
                app_name: appName,
                repo_url: repoUrl,
                environment: environment,
                namespace: namespace,
                branch: branch,
                path: "helm",
                cluster_url: cluster
            });
            setAppStatus('success');

            setSuccess("Automation completed successfully! Repository registered and Application created.");
        } catch (err: any) {
            setError(err.response?.data?.detail || "Automation failed at some step.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6 flex justify-center">
            <div className="w-full max-w-2xl bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 animate-slide-up border border-gray-100 dark:border-gray-700">
                <div className="mb-8">
                    <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                        <span>☸️</span> ArgoCD Management
                    </h2>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                        Automate repository registration and infrastructure application creation.
                    </p>
                </div>

                <form onSubmit={handleFullAutomation} className="space-y-6">
                    {/* Repo URL */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                        <div className="md:col-span-3">
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-200 mb-2">
                                Git Repository URL
                            </label>
                            <input
                                type="text"
                                value={repoUrl}
                                onChange={(e) => setRepoUrl(e.target.value)}
                                placeholder="https://gitlab.com/your-repo.git"
                                className="w-full rounded-xl border border-gray-300 dark:border-gray-600 p-3 focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                                required
                            />
                        </div>
                        <button
                            type="button"
                            onClick={handleFetchBranches}
                            disabled={!repoUrl || fetching}
                            className="py-3 px-4 rounded-xl font-bold bg-indigo-50 text-indigo-600 border-2 border-indigo-200 hover:bg-indigo-100 dark:bg-indigo-900/20 dark:border-indigo-800 dark:text-indigo-400 disabled:opacity-50 transition-all duration-200"
                        >
                            {fetching ? "..." : "Fetch"}
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Branch */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-200 mb-2">
                                Target Branch
                            </label>
                            <select
                                value={branch}
                                onChange={(e) => setBranch(e.target.value)}
                                className="w-full rounded-xl border border-gray-300 dark:border-gray-600 p-3 focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                                required
                            >
                                <option value="">Select branch</option>
                                {branches.map(b => <option key={b} value={b}>{b}</option>)}
                            </select>
                        </div>

                        {/* Environment */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-200 mb-2">
                                Target Environment
                            </label>
                            <select
                                value={environment}
                                onChange={(e) => setEnvironment(e.target.value)}
                                className="w-full rounded-xl border border-gray-300 dark:border-gray-600 p-3 focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                            >
                                <option value="sit">SIT</option>
                                <option value="uat">UAT</option>
                                <option value="prod">PROD</option>
                            </select>
                        </div>
                        {/* Cluster Selection */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-200 mb-2">
                                Destination Cluster
                            </label>
                            <select
                                value={cluster}
                                onChange={(e) => setCluster(e.target.value)}
                                className="w-full rounded-xl border border-gray-300 dark:border-gray-600 p-3 focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                            >
                                <option value="https://kubernetes.default.svc">In-Cluster (Default)</option>
                                <option value="https://80AB0742DD3D49AAA9BA0301A5AFF7F4.gr7.eu-west-2.eks.amazonaws.com">SIT Cluster</option>
                                <option value="https://uat-cluster-endpoint-placeholder">UAT Cluster</option>
                                <option value="https://prod-cluster-endpoint-placeholder">Prod Cluster</option>
                            </select>
                        </div>
                    </div>

                    <hr className="border-gray-100 dark:border-gray-700" />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* App Name */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-200 mb-2">
                                ArgoCD App Name
                            </label>
                            <input
                                type="text"
                                value={appName}
                                onChange={(e) => setAppName(e.target.value)}
                                className="w-full rounded-xl border border-gray-300 dark:border-gray-600 p-3 bg-gray-50 dark:bg-gray-800/50 font-mono text-xs"
                                required
                            />
                        </div>

                        {/* Namespace */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-200 mb-2">
                                K8s Namespace
                            </label>
                            <input
                                type="text"
                                value={namespace}
                                onChange={(e) => setNamespace(e.target.value)}
                                className="w-full rounded-xl border border-gray-300 dark:border-gray-600 p-3 bg-gray-50 dark:bg-gray-800/50 font-mono text-xs"
                                required
                            />
                        </div>
                    </div>

                    {/* Action Cards */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className={`p-4 rounded-xl border-2 transition-all ${repoStatus === 'success' ? 'border-green-200 bg-green-50 dark:bg-green-900/10' : 'border-gray-100 dark:border-gray-700'}`}>
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Step 1</span>
                                {repoStatus === 'success' && <span className="text-green-500">✅</span>}
                            </div>
                            <h4 className="font-bold text-sm mb-3 text-gray-800 dark:text-gray-200">Register Repo</h4>
                            <button
                                type="button"
                                onClick={handleRegisterRepo}
                                disabled={repoStatus === 'loading' || !repoUrl}
                                className="w-full py-2 px-3 text-xs font-bold rounded-lg bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
                            >
                                {repoStatus === 'loading' ? '⏳...' : 'Add Repository'}
                            </button>
                        </div>

                        <div className={`p-4 rounded-xl border-2 transition-all ${appStatus === 'success' ? 'border-green-200 bg-green-50 dark:bg-green-900/10' : 'border-gray-100 dark:border-gray-700'}`}>
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Step 2</span>
                                {appStatus === 'success' && <span className="text-green-500">✅</span>}
                            </div>
                            <h4 className="font-bold text-sm mb-3 text-gray-800 dark:text-gray-200">Create App</h4>
                            <button
                                type="button"
                                onClick={handleCreateApp}
                                disabled={appStatus === 'loading' || !repoUrl || !branch}
                                className="w-full py-2 px-3 text-xs font-bold rounded-lg bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
                            >
                                {appStatus === 'loading' ? '⏳...' : 'Deploy App'}
                            </button>
                        </div>
                    </div>

                    {/* Messages */}
                    {error && (
                        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 text-red-700 dark:text-red-400 text-sm flex items-center gap-3">
                            <span>❌</span> {error}
                        </div>
                    )}
                    {success && (
                        <div className="p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-900/30 text-green-700 dark:text-green-400 text-sm flex items-center gap-3">
                            <span>✅</span> {success}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading || !repoUrl || !branch}
                        className={`w-full py-4 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-3 ${loading
                            ? "bg-gray-100 text-gray-400 cursor-wait dark:bg-gray-700/50"
                            : "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg hover:from-indigo-700 hover:to-blue-700 hover:scale-[1.01] active:scale-95 shadow-indigo-500/20"
                            }`}
                    >
                        {loading ? "⚙️ Automating Flow..." : " Run Complete Automation"}
                    </button>
                </form>
            </div>
        </div>
    );
}
