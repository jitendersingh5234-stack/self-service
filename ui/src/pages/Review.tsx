//frontend/src/pages/Review.tsx
interface ReviewProps {
  selection: {
    pipeline_type: string;
    deploy_target: string;
    version: string;
  };
  onBack: () => void;
  onNext: () => void;
}

export default function Review({ selection, onBack, onNext }: ReviewProps) {
  return (
    <div className="p-6 flex justify-center">
      <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 animate-slide-up border border-gray-100 dark:border-gray-700">
        {/* Header */}
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Step 3 of 3</p>
          <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
            <span>📋</span> Review Configuration
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
            Double check your settings before generating.
          </p>
        </div>

        <div className="space-y-4 mb-10 overflow-hidden rounded-xl border border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/30 p-6">
          <div className="flex justify-between items-center border-bottom pb-3 border-gray-100 dark:border-gray-800">
            <span className="text-sm font-semibold text-gray-500 dark:text-gray-400 flex items-center gap-2">
              <span>📦</span> Pipeline
            </span>
            <span className="font-bold text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 px-3 py-1 rounded-lg shadow-sm border border-gray-100 dark:border-gray-700">
              {selection.pipeline_type.charAt(0).toUpperCase() + selection.pipeline_type.slice(1)}
            </span>
          </div>

          <div className="flex justify-between items-center border-bottom pb-3 border-gray-100 dark:border-gray-800">
            <span className="text-sm font-semibold text-gray-500 dark:text-gray-400 flex items-center gap-2">
              <span>🎯</span> Deploy Target
            </span>
            <span className="font-bold text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 px-3 py-1 rounded-lg shadow-sm border border-gray-100 dark:border-gray-700 uppercase">
              {selection.deploy_target}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-sm font-semibold text-gray-500 dark:text-gray-400 flex items-center gap-2">
              <span>⚙️</span> version
            </span>
            <span className="font-bold text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 px-3 py-1 rounded-lg shadow-sm border border-gray-100 dark:border-gray-700">
              {selection.version}
            </span>
          </div>
        </div>

        <div className="flex gap-4">
          <button
            onClick={onBack}
            className="flex-1 py-4 rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600 transition-all duration-200 font-semibold"
          >
            ← Back
          </button>

          <button
            onClick={onNext}
            className="flex-1 py-4 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 group bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_8px_16px_rgba(37,99,235,0.2)] hover:shadow-[0_12px_24px_rgba(37,99,235,0.3)] hover:scale-[1.02] active:scale-95"
          >
            Generate Pipeline
            <span className="transition-transform duration-300 group-hover:rotate-12"></span>
          </button>
        </div>
      </div>
    </div>
  );
}
