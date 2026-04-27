import { useEffect, useState } from "react";
import { generatePipeline } from "../api/pipeline";

interface Props {
    selection: {
        pipeline_type: string;
        deploy_target: string;
        version: string;
        repo_url: string;
        branch: string;
        create_ecr: boolean;
    };
    onBack: () => void;
    onConfirm: () => void;
}

export default function ConfirmPush({ selection, onBack, onConfirm }: Props) {
    const [yaml, setYaml] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        generatePipeline({
            pipeline_type: selection.pipeline_type,
            deploy_target: selection.deploy_target,
            version: selection.version
        })
            .then(setYaml)
            .finally(() => setLoading(false));
    }, [selection.pipeline_type, selection.deploy_target, selection.version]);

    return (
        <div className="p-6 flex justify-center">
            <div className="w-full max-w-2xl bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 animate-slide-up border border-gray-100 dark:border-gray-700">
                {/* Header */}
                <div className="mb-6">
                    <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Step 4 of 3 (Preview)</p>
                    <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                        <span>⚙️</span> Generated Pipeline
                    </h2>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                        Preview the <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded">.gitlab-ci.yml</code> before pushing.
                    </p>
                </div>

                {/* Destination Info */}
                <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-6 p-6 rounded-xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 text-sm">
                    <div className="flex flex-col">
                        <span className="text-blue-800 dark:text-blue-300 font-bold uppercase text-[10px] tracking-widest">Repository</span>
                        <span className="text-gray-700 dark:text-gray-200 truncate font-medium" title={selection.repo_url}>{selection.repo_url}</span>
                    </div>
                    <div className="flex flex-col">
                        <span className="text-blue-800 dark:text-blue-300 font-bold uppercase text-[10px] tracking-widest">Target Branch</span>
                        <span className="text-gray-700 dark:text-gray-200 font-medium">{selection.branch}</span>
                    </div>
                    <div className="flex flex-col pt-2 border-t border-blue-100/50 dark:border-blue-800/30">
                        <span className="text-gray-700 dark:text-gray-200 font-mono font-bold">{selection.repo_url.split("/").pop()?.replace(".git", "")}-{selection.deploy_target}</span>
                    </div>
                    <div className="flex flex-col pt-2 border-t border-blue-100/50 dark:border-blue-800/30">
                        <span className="text-blue-800 dark:text-blue-300 font-bold uppercase text-[10px] tracking-widest text-indigo-600 dark:text-indigo-400">ECR Creation</span>
                        <span className={`font-bold ${selection.create_ecr ? "text-green-600 dark:text-green-400" : "text-gray-400"}`}>
                            {selection.create_ecr ? "Enabled (Terraform MR)" : "Disabled"}
                        </span>
                    </div>
                </div>

                {/* YAML Preview */}
                <div className="relative group mb-8">
                    <div className="absolute right-4 top-4 opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="text-[10px] font-bold text-gray-500 bg-black/10 dark:bg-white/10 px-2 py-1 rounded">YAML</span>
                    </div>

                    {loading ? (
                        <div className="h-64 flex items-center justify-center bg-gray-900 rounded-xl">
                            <div className="flex items-center gap-2 text-blue-400 animate-pulse">
                                <span className="text-2xl"></span>
                                <span className="font-bold">Generating YAML...</span>
                            </div>
                        </div>
                    ) : (
                        <pre className="h-96 bg-gray-900 text-green-400 p-6 rounded-xl overflow-auto text-xs font-mono border-2 border-gray-800 shadow-inner custom-scrollbar">
                            <span className="text-gray-500 italic mb-4 block"># .gitlab-ci.yml generated for {selection.pipeline_type}</span>
                            {yaml}
                        </pre>
                    )}
                </div>

                {/* Actions */}
                <div className="flex gap-4">
                    <button
                        onClick={onBack}
                        className="flex-1 py-4 rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600 transition-all duration-200 font-semibold"
                    >
                        ← Back
                    </button>

                    <button
                        disabled={loading}
                        onClick={onConfirm}
                        className={`flex-1 py-4 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 group ${!loading
                            ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_8px_16px_rgba(37,99,235,0.2)] hover:shadow-[0_12px_24px_rgba(37,99,235,0.3)] hover:scale-[1.02] active:scale-95"
                            : "bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-700/50 dark:text-gray-500"
                            }`}
                    >
                        Confirm & Push
                        <span className={`transition-transform duration-300 ${!loading ? "group-hover:translate-x-1" : ""}`}></span>
                    </button>
                </div>
            </div>
        </div>
    );
}
