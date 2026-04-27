import { useState, useEffect } from "react";
import axios from "axios";
import { useAuth } from "../contexts/AuthContext";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

const Secret = () => {
    const { user } = useAuth();
    const [mode, setMode] = useState<"create" | "append">("create");
    
    // Shared state
    const [secretName, setSecretName] = useState("");
    const [existingSecrets, setExistingSecrets] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<{ status: string; mr_url: string; branch: string; message?: string } | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Create mode state
    const [roleArn, setRoleArn] = useState("");
    const [roleArnMapping, setRoleArnMapping] = useState("");
    const [envValues, setEnvValues] = useState('{\n  "sit": "{\\"my-secret-key\\": \\"value\\"}"\n}');

    // Append mode state
    const [newKeys, setNewKeys] = useState("");
    const [targetEnvs, setTargetEnvs] = useState<string[]>(["sit"]);

    // Fetch existing secrets on load or mode switch
    useEffect(() => {
        const fetchSecrets = async () => {
            try {
                const response = await axios.get(`${API_BASE_URL}/api/secrets/`);
                if (response.data?.secrets) {
                    setExistingSecrets(response.data.secrets);
                }
            } catch (err) {
                console.error("Failed to fetch existing secrets:", err);
            }
        };
        fetchSecrets();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setResult(null);

        try {
            const payload: any = { 
                secret_name: secretName,
                username: user?.username || "unknown"
            };

            if (mode === "create") {
                payload.role_arn = roleArn;
                try {
                    payload.env_values = JSON.parse(envValues);
                } catch (e) {
                    throw new Error("Invalid format for Environment Values mapping. Please provide a valid JSON object.");
                }
                if (roleArnMapping.trim()) {
                    try {
                        payload.role_arn_mapping = JSON.parse(roleArnMapping);
                    } catch (e) {
                        throw new Error("Invalid format for Role ARN Mapping. Please provide a valid JSON object.");
                    }
                }
            } else {
                payload.new_keys = newKeys.split(",").map(k => k.trim()).filter(Boolean);
                payload.target_envs = targetEnvs;
                if (payload.new_keys.length === 0) {
                    throw new Error("Please specify at least one explicit key to append.");
                }
            }

            const response = await axios.post(`${API_BASE_URL}/api/secrets/`, payload);
            
            // Assume the API passes gracefully if it returns HTTP 200 Series
            setResult({ 
                status: "Success", 
                mr_url: "#", 
                branch: "target feature branch automatically spawned",
                message: response.data?.message || "Successfully submitted Secret management changes into the core repository pipeline!"
            });

        } catch (err: any) {
            setError(err.message || err.response?.data?.detail || "Failed to configure Secrets tracking.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-container animate-fade-in pb-16">
            <div className="page-header">
                <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-teal-400 to-emerald-600">
                    Secrets Self-Service
                </h1>
                <p className="text-gray-500 dark:text-gray-400 mt-2 max-w-xl mx-auto">
                    Directly allocate or append mapped environment-variables injecting automated Terraform block configurations seamlessly spanning `.tf` and AWS.
                </p>
            </div>

            <div className="max-w-2xl mx-auto mt-10">
                <div className="bg-white dark:bg-gray-900 rounded-3xl p-8 shadow-xl border border-gray-100 dark:border-gray-800 backdrop-blur-sm">
                    
                    {/* Mode Toggle */}
                    <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl mb-8">
                        <button
                            onClick={() => setMode("create")}
                            className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all duration-200 ${
                                mode === "create"
                                ? "bg-white dark:bg-gray-700 text-teal-600 shadow border border-gray-200 dark:border-gray-600"
                                : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                            }`}
                        >
                            Create Entire Secret Module
                        </button>
                        <button
                            onClick={() => setMode("append")}
                            className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all duration-200 ${
                                mode === "append"
                                ? "bg-white dark:bg-gray-700 text-emerald-600 shadow border border-gray-200 dark:border-gray-600"
                                : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                            }`}
                        >
                            Append Partial Keys
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                                Secret Name Mapping
                            </label>
                            {mode === "append" ? (
                                <select
                                    value={secretName}
                                    onChange={(e) => setSecretName(e.target.value)}
                                    className="w-full px-5 py-3 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 focus:ring-4 focus:ring-teal-500/20 focus:border-teal-500 transition-all duration-200 outline-none appearance-none"
                                    required
                                >
                                    <option value="">Select an existing secret...</option>
                                    {existingSecrets.map(s => (
                                        <option key={s} value={s}>{s}</option>
                                    ))}
                                </select>
                            ) : (
                                <input
                                    type="text"
                                    value={secretName}
                                    onChange={(e) => setSecretName(e.target.value)}
                                    placeholder="e.g. affiliate_portal_secret"
                                    className="w-full px-5 py-3 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 focus:ring-4 focus:ring-teal-500/20 focus:border-teal-500 transition-all duration-200 outline-none"
                                    required
                                />
                            )}
                        </div>

                        {mode === "create" ? (
                            <>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                                        Role ARN Variable (IAM Map)
                                    </label>
                                    <input
                                        type="text"
                                        value={roleArn}
                                        onChange={(e) => setRoleArn(e.target.value)}
                                        placeholder="e.g. local.coreapps_eks_aff_portal_backend_svc_acc_role_arn"
                                        className="w-full px-5 py-3 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 focus:ring-4 focus:ring-teal-500/20 focus:border-teal-500 transition-all duration-200 outline-none"
                                        required
                                    />
                                    <p className="mt-2 text-xs text-gray-500">Injects identically against local.tf mappings bypassing manually tracking dependencies.</p>
                                </div>
                                <div className="mb-6">
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                                        Role ARN Definition Mapping (JSON) (Optional)
                                    </label>
                                    <textarea
                                        value={roleArnMapping}
                                        onChange={(e) => setRoleArnMapping(e.target.value)}
                                        rows={3}
                                        placeholder={'{\n  "sit": "arn:aws:iam::..."\n}'}
                                        className="w-full px-5 py-3 font-mono text-sm rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 focus:ring-4 focus:ring-teal-500/20 focus:border-teal-500 transition-all duration-200 outline-none"
                                    />
                                    <p className="mt-2 text-xs text-gray-500">Automatically creates the role mapping block in local.tf alongside the secret.</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                                        Stringified Environment Values (JSON Map)
                                    </label>
                                    <textarea
                                        value={envValues}
                                        onChange={(e) => setEnvValues(e.target.value)}
                                        rows={6}
                                        className="w-full px-5 py-3 font-mono text-sm rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 focus:ring-4 focus:ring-teal-500/20 focus:border-teal-500 transition-all duration-200 outline-none"
                                        required
                                    />
                                </div>
                            </>
                        ) : (
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                                        New Execution Keys (Comma-separated)
                                    </label>
                                    <input
                                        type="text"
                                        value={newKeys}
                                        onChange={(e) => setNewKeys(e.target.value)}
                                        placeholder="e.g. spring-datasource-url, custom-api-auth-token"
                                        className="w-full px-5 py-3 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all duration-200 outline-none"
                                        required
                                    />
                                    <p className="mt-2 text-xs text-gray-500">Seamlessly parses existing HCL targets injecting blank string values avoiding duplicate module initializations.</p>
                                </div>
                                
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                                        Target Environments
                                    </label>
                                    <div className="flex gap-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-800">
                                        {["sit", "uat", "prod"].map((env) => (
                                            <label key={env} className="flex items-center gap-2 cursor-pointer group">
                                                <div className="relative flex items-center">
                                                    <input
                                                        type="checkbox"
                                                        checked={targetEnvs.includes(env)}
                                                        onChange={(e) => {
                                                            if (e.target.checked) {
                                                                setTargetEnvs([...targetEnvs, env]);
                                                            } else {
                                                                setTargetEnvs(targetEnvs.filter(te => te !== env));
                                                            }
                                                        }}
                                                        className="peer h-5 w-5 cursor-pointer appearance-none rounded border border-gray-300 dark:border-gray-600 checked:border-emerald-500 checked:bg-emerald-500 transition-all duration-200"
                                                    />
                                                    <svg className="absolute h-3.5 w-3.5 text-white opacity-0 peer-checked:opacity-100 transition-opacity duration-200 pointer-events-none left-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="4">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </div>
                                                <span className="text-sm font-medium text-gray-600 dark:text-gray-400 group-hover:text-emerald-500 transition-colors uppercase">
                                                    {env}
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                    <p className="mt-2 text-xs text-gray-500">Pick specific HCL environments to inject keys into. Selecting "SIT" only avoids cluttering higher environments prematurely.</p>
                                </div>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full py-4 rounded-2xl font-bold text-white transition-all duration-300 shadow-lg ${
                                loading 
                                ? "bg-gray-400 cursor-not-allowed" 
                                : "bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 hover:scale-[1.02] active:scale-95 shadow-teal-500/20"
                            }`}
                        >
                            {loading ? (
                                <div className="flex items-center justify-center gap-2">
                                    <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Executing Workflow Configuration...
                                </div>
                            ) : "Push Terraform Configurations ↗"}
                        </button>
                    </form>

                    {error && (
                        <div className="mt-6 p-4 rounded-2xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400 text-sm font-medium animate-shake">
                             ⚠️ {error}
                        </div>
                    )}

                    {result && (
                        <div className="mt-8 p-6 rounded-3xl bg-teal-50 dark:bg-teal-900/20 border border-teal-100 dark:border-teal-900/30 animate-scale-up">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 rounded-full bg-teal-500 flex items-center justify-center text-white shadow-lg shadow-teal-500/20">
                                    ✓
                                </div>
                                <h3 className="text-lg font-bold text-teal-800 dark:text-teal-300">Terraform Pushed Locally!</h3>
                            </div>
                            <p className="text-sm text-teal-700 dark:text-teal-400 mb-6">
                                {result.message} <code className="px-2 py-0.5 rounded bg-teal-100 dark:bg-teal-800 font-mono">{result.branch}</code>
                            </p>
                            <button
                                onClick={() => setResult(null)} 
                                className="inline-flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-teal-500 text-white rounded-xl font-bold transition-all duration-200 shadow-md hover:shadow-lg active:scale-95"
                            >
                                Dispatch Another Update
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Secret;
