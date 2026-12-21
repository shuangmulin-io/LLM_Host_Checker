import { Check, Copy, Terminal } from "lucide-react";
import {
  BackendRecommendation,
  CompatibilityResult,
  ModelDef,
  ModelFormat
} from "../types";

interface SelectedModelReportProps {
  selectedModel: ModelDef;
  selectedFormat: ModelFormat;
  result: CompatibilityResult;
  backendInfo: BackendRecommendation;
  projections: { vramPercent: number; ramPercent: number; cpuPercent: number };
  copiedCommand: boolean;
  onCopyCommand: () => void;
}

export function SelectedModelReport({
  selectedModel,
  selectedFormat,
  result,
  backendInfo,
  projections,
  copiedCommand,
  onCopyCommand
}: SelectedModelReportProps) {
  const status = result.status;
  const offload = result.offloadPercentage || 0;

  let title = "💡 Friendly Hardware Tip";
  let description = "";
  let borderColor = "border-indigo-200 dark:border-indigo-500/15";
  let textColor = "text-indigo-700 dark:text-indigo-400";
  let bgColor = "bg-indigo-50/50 dark:bg-slate-950/40";

  if (status === "full_gpu") {
    title = "🚀 Perfect Match: 100% Graphics Accelerated!";
    borderColor = "border-emerald-200 dark:border-emerald-500/20";
    textColor = "text-emerald-700 dark:text-emerald-400";
    bgColor = "bg-emerald-50 dark:bg-emerald-950/10";
    description =
      "Excellent choice! This AI model fits fully inside your computer's high-speed graphics card. You'll experience lightning-fast responses because your system doesn't have to wait on slower system memory pools. Ready to roll!";
  } else if (status === "hybrid") {
    const isHigh = offload >= 70;
    title = isHigh
      ? "⚡ Co-Pilot Setup: Fast Shared Processing"
      : "💡 Dual-Engine Setup: Shared Memory";
    borderColor = isHigh
      ? "border-sky-200 dark:border-sky-500/20"
      : "border-violet-200 dark:border-violet-500/20";
    textColor = isHigh
      ? "text-sky-700 dark:text-sky-400"
      : "text-violet-700 dark:text-violet-400";
    bgColor = isHigh
      ? "bg-sky-50 dark:bg-sky-950/10"
      : "bg-violet-50 dark:bg-violet-950/10";
    description = isHigh
      ? "Most of this model runs inside your dedicated graphics memory, keeping responses highly fluid. A small remainder spills over safely to system memory, giving you a wonderful balance of smartness and speed."
      : `This model's file size splits your resources. About ${offload}% fits in your graphics memory, and the rest overflows into system memory. It will run perfectly, but because the two memory pools must coordinate back and forth, text will generate at a moderate, reading-friendly pace.`;
  } else if (status === "cpu_only") {
    title = "🐌 Standard Engine: CPU Fallback";
    borderColor = "border-amber-200 dark:border-amber-500/20";
    textColor = "text-amber-700 dark:text-amber-400";
    bgColor = "bg-amber-50 dark:bg-amber-950/10";
    description =
      "Since this model is quite heavy, it overfills your graphics card entirely and relies on your computer's general CPU processor. It is 100% safe and highly capable, but it will feel like a steady, patient typist.";
  } else {
    title = "⚠️ Resource Wall: Out of Memory";
    borderColor = "border-rose-200 dark:border-rose-500/20";
    textColor = "text-rose-700 dark:text-rose-400";
    bgColor = "bg-rose-50 dark:bg-rose-950/15";
    description =
      "This option requires more combined memory than your computer currently has available. Running it might cause system slowdowns or software freezes. We highly recommend selecting a smaller model or a lighter format from the list for a smooth experience!";
  }

  return (
    <>
      <div
        className="glass rounded-lg border border-indigo-200 dark:border-indigo-500/25 p-4 sm:p-5 space-y-4 shadow-xl shadow-slate-950/5 dark:shadow-slate-950/20"
        id="selected-model-approachable-report"
      >
        <div className="border-b border-slate-200 dark:border-slate-700/60 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <span className="text-[9.5px] font-mono tracking-wider font-extrabold uppercase bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 text-indigo-700 dark:text-indigo-300 px-2.5 py-0.5 rounded shadow-sm inline-block">
              🎯 Active Option Analysis
            </span>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 mt-1 flex-wrap font-sans">
              <span>{selectedModel.name}</span>
              <span className="text-slate-500 dark:text-slate-400 font-normal">
                ({selectedFormat.name.split("(")[0].trim()})
              </span>
              <span className="inline-flex items-center text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-200 dark:border-indigo-500/30">
                {selectedFormat.quant}
              </span>
            </h3>
          </div>
          <span className="text-[10px] text-slate-600 dark:text-slate-400 font-mono bg-slate-100 dark:bg-slate-900 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-800">
            💾 File memory footprint:{" "}
            <strong className="text-slate-900 dark:text-white">
              {selectedFormat.fileSizeGb.toFixed(1)} GB
            </strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 bg-indigo-50/50 dark:bg-indigo-950/20 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2 flex flex-col justify-between hover:border-indigo-300 dark:hover:border-slate-700 transition-colors">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span className="flex h-1.5 w-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400 animate-pulse" />
                <span className="text-[10px] font-mono tracking-wider text-slate-500 dark:text-slate-400 uppercase font-bold">
                  Local Hosting Pool Level
                </span>
              </div>
              <h4 className="text-xs font-black text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                🏢 {result.hostingTierName || "Host Level Evaluation"}
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed font-sans mt-1">
                {result.hostingTierDesc || "Loading level details..."}
              </p>
            </div>
            <div className="pt-2 text-[9.5px] text-slate-500 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span>Resource allocation structure</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {result.status === "full_gpu"
                  ? "100% Secure GPU"
                  : result.status === "hybrid"
                  ? `${result.offloadPercentage}% Graphics / Fallback`
                  : result.status === "cpu_only"
                  ? "100% Safe CPU Fallback"
                  : "Not compatible"}
              </span>
            </div>
          </div>

          <div className="p-3.5 bg-indigo-50/50 dark:bg-indigo-950/20 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2 flex flex-col justify-between hover:border-indigo-300 dark:hover:border-slate-700 transition-colors">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                <span className="text-[10px] font-mono tracking-wider text-slate-500 dark:text-slate-400 uppercase font-bold">
                  Everyday Generation Speed
                </span>
              </div>
              <h4 className="text-xs font-black text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                {result.speedPaceSymbol || "⏱️"} {result.speedPacePhrase || "Calculating pace..."}
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed font-sans mt-1">
                {result.speedPaceDesc || "Checking speed rating..."}
              </p>
            </div>
            <div className="pt-2 text-[9.5px] text-slate-500 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span>Estimated generation rate</span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400 font-mono">
                {result.estimatedTps > 0
                  ? `~${result.estimatedTps} tok/s (~${Math.max(
                      1,
                      Math.round(result.estimatedTps * 0.75)
                    )} words/s)`
                  : "Unavailable"}
              </span>
            </div>
          </div>
        </div>

        {/* Recommended Engine & Copyable Quick Local Run Command */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1.5">
            <span className="text-[10px] font-mono tracking-wider text-slate-500 dark:text-slate-400 uppercase font-bold block">
              Recommended Inference Engine
            </span>
            <h4 className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
              {backendInfo.name}
            </h4>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              {backendInfo.description}
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2 flex flex-col justify-between">
            <span className="text-[10px] font-mono tracking-wider text-slate-500 dark:text-slate-400 uppercase font-bold flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              Quick Local Run Command
            </span>
            <div className="flex items-center gap-2 bg-slate-900 text-emerald-300 rounded px-2.5 py-2 font-mono text-[11px] border border-slate-700 overflow-x-auto">
              <code className="flex-1 whitespace-nowrap">{selectedModel.popularCommand}</code>
              <button
                type="button"
                onClick={onCopyCommand}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] border border-slate-600 cursor-pointer shrink-0 transition-colors"
                title="Copy command to clipboard"
              >
                {copiedCommand ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>{copiedCommand ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>
        </div>

        <div
          className={`p-4 sm:p-5 border ${borderColor} ${bgColor} rounded-lg text-sm leading-relaxed text-slate-700 dark:text-slate-300 space-y-2 sm:shadow-inner transition-all duration-300`}
        >
          <p className={`font-bold ${textColor} flex items-center gap-1.5 font-sans text-sm sm:text-base`}>
            <span>{title}</span>
          </p>
          <p className="text-[13px] sm:text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {description}
          </p>
        </div>
      </div>

      {/* Peak Resource Allocations */}
      <div className="glass rounded-lg p-4 sm:p-5 space-y-3" id="peak-resource-projections">
        <h3 className="text-xs font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wide">
          Peak Resource Allocations
        </h3>

        <div className="space-y-2 mt-1">
          <div>
            <div className="flex justify-between text-[10px] text-slate-600 dark:text-slate-400 mb-1">
              <span>Est. Peak Memory (VRAM)</span>
              <span className="font-mono text-slate-800 dark:text-slate-200">
                {projections.vramPercent}% ({selectedFormat.fileSizeGb.toFixed(1)} GB)
              </span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  projections.vramPercent > 90 ? "bg-rose-500" : "bg-indigo-500"
                }`}
                style={{ width: `${projections.vramPercent}%` }}
              ></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[10px] text-slate-600 dark:text-slate-400 mb-1">
              <span>Est. CPU Multi-threading</span>
              <span className="font-mono text-slate-800 dark:text-slate-200">
                {projections.cpuPercent}% load
              </span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full"
                style={{ width: `${projections.cpuPercent}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
