import { Loader, Plus, Sparkles } from "lucide-react";
import { AnalyzedCustomModel, CompatibilityResult, FitStatusDetails } from "../types";

interface CustomModelCheckerProps {
  customModelInput: string;
  onInputChange: (value: string) => void;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  error: string;
  analyzedResult: AnalyzedCustomModel | null;
  simulatedFileSizeGb: number;
  simulatedResult: CompatibilityResult;
  customFitDetails: FitStatusDetails;
  onPinModel: () => void;
  pinSuccess: boolean;
}

export function CustomModelChecker({
  customModelInput,
  onInputChange,
  onAnalyze,
  isAnalyzing,
  error,
  analyzedResult,
  simulatedFileSizeGb,
  simulatedResult,
  customFitDetails,
  onPinModel,
  pinSuccess
}: CustomModelCheckerProps) {
  return (
    <div
      className="glass rounded-lg p-4 sm:p-5 flex flex-col gap-4 border border-indigo-200 dark:border-indigo-500/10"
      id="custom-model-checker-card"
    >
      <div>
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 rotate-6 animate-pulse" />
          <h2 className="grid-header text-indigo-700 dark:text-indigo-400 text-sm font-bold">
            AI Model Checker
          </h2>
        </div>
        <p className="text-[10px] text-slate-600 dark:text-slate-400 mt-1">
          Spotted an LLM online that isn&apos;t listed? Type its name below (e.g. Llama 3 8B, DeepSeek R1 1.5B) to search Hugging Face &amp; check your compatibility!
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              id="custom-model-input"
              type="text"
              aria-label="Custom AI model name"
              placeholder="e.g. Gemma 2 9B, Granite 3.0"
              value={customModelInput}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onAnalyze();
              }}
              className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 focus:border-indigo-500 dark:focus:border-indigo-400 rounded-md px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-mono transition-colors outline-none placeholder:text-slate-500 dark:placeholder:text-slate-600 focus:ring-1 focus:ring-indigo-500/20 text-center"
              disabled={isAnalyzing}
            />
            <button
              type="button"
              onClick={onAnalyze}
              disabled={isAnalyzing}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-950 disabled:text-indigo-400 text-white font-bold px-3 py-1.5 rounded-md text-xs transition-colors duration-150 cursor-pointer select-none flex items-center justify-center min-w-[80px]"
            >
              {isAnalyzing ? <Loader className="w-3.5 h-3.5 animate-spin mx-auto" /> : "Check"}
            </button>
          </div>
          {error && (
            <p role="alert" className="text-[10px] text-rose-600 dark:text-rose-400 font-mono">
              ⚠️ {error}
            </p>
          )}
        </div>

        {isAnalyzing && (
          <div className="p-4 bg-slate-50 dark:bg-slate-950/40 rounded-lg border border-slate-200 dark:border-slate-800/60 flex flex-col items-center justify-center text-center py-6 gap-3">
            <Loader className="w-6 h-6 text-indigo-600 dark:text-indigo-400 animate-spin" />
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Searching Hugging Face &amp; Model Heuristics...
              </p>
              <p className="text-[9.5px] text-slate-500 font-mono">
                Retrieving model metrics and parameters
              </p>
            </div>
          </div>
        )}

        {!isAnalyzing && analyzedResult && (
          <div className="space-y-4">
            <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2.5 text-[11px]">
              <div className="flex justify-between items-start border-b border-slate-200 dark:border-slate-900 pb-2">
                <div className="space-y-0.5">
                  <span className="text-[9px] font-mono font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider">
                    {analyzedResult.creator}
                  </span>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight">
                    {analyzedResult.name}
                  </h4>
                </div>
                <span className={customFitDetails.colorClass}>{customFitDetails.label}</span>
              </div>

              <div className="grid grid-cols-3 gap-2 font-mono py-1 text-center border-b border-slate-200 dark:border-slate-900 pb-2">
                <div className="flex flex-col bg-white dark:bg-slate-900/40 p-1.5 rounded border border-slate-200/70 dark:border-transparent">
                  <span className="text-[8px] uppercase font-bold text-slate-500 dark:text-slate-400">
                    Parameters
                  </span>
                  <strong className="text-indigo-700 dark:text-indigo-300 font-bold text-[11px] mt-0.5">
                    {analyzedResult.parameterSize}B
                  </strong>
                </div>
                <div className="flex flex-col bg-white dark:bg-slate-900/40 p-1.5 rounded border border-slate-200/70 dark:border-transparent">
                  <span className="text-[8px] uppercase font-bold text-slate-500 dark:text-slate-400">
                    Est. Size
                  </span>
                  <strong className="text-indigo-700 dark:text-indigo-300 font-bold text-[11px] mt-0.5">
                    {simulatedFileSizeGb.toFixed(1)} GB
                  </strong>
                </div>
                <div className="flex flex-col bg-white dark:bg-slate-900/40 p-1.5 rounded border border-slate-200/70 dark:border-transparent">
                  <span className="text-[8px] uppercase font-bold text-slate-500 dark:text-slate-400">
                    Est. Speed
                  </span>
                  <strong className="text-emerald-700 dark:text-emerald-400 font-bold text-[11px] mt-0.5">
                    {simulatedResult.estimatedTps} TPS
                  </strong>
                </div>
              </div>

              <div className="text-[10.5px] text-slate-700 dark:text-slate-300 leading-relaxed bg-white dark:bg-slate-900/30 p-2 rounded border border-slate-200/70 dark:border-transparent">
                💡 <strong>About this model:</strong> {analyzedResult.explanation}
              </div>

              <div className="text-[10.5px] text-slate-700 dark:text-slate-300 leading-relaxed pt-1">
                ⚡ <strong>How it runs here:</strong> {simulatedResult.memoryMessage}
              </div>
            </div>

            <button
              type="button"
              onClick={onPinModel}
              className="w-full bg-indigo-50 dark:bg-indigo-600/25 hover:bg-indigo-600 text-indigo-700 dark:text-indigo-300 hover:text-white border border-indigo-300 dark:border-indigo-500/30 hover:border-indigo-500 font-bold py-2 px-3 rounded-md text-xs transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer shadow-md select-none mt-1"
              id="btn-pin-model"
            >
              <Plus className="w-3.5 h-3.5" />
              Compare on Matrix Table
            </button>

            {pinSuccess && (
              <div
                className="p-2 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-[10.5px] rounded-md text-center transition-all duration-300 font-medium font-mono"
                id="pin-feedback"
              >
                🎉 Pinned successfully! Check the main matrix table.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
