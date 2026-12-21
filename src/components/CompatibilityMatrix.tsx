import { memo, useRef } from "react";
import { Clock, Loader } from "lucide-react";
import { EvaluatedModelRow, ModelDef, ModelFormat } from "../types";

interface CompatibilityMatrixProps {
  isLoadingLiveModels: boolean;
  catalogSource: "hf_top_100" | "offline_curated";
  onChangeCatalogSource: (source: "hf_top_100" | "offline_curated") => void;
  curatedCount: number;
  lastCacheUpdateAt: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  useCaseFilter: string;
  onUseCaseChange: (value: string) => void;
  fitFilter: string;
  onFitChange: (value: string) => void;
  sortBy: "date" | "name" | "speed" | "size";
  onSortChange: (value: "date" | "name" | "speed" | "size") => void;
  filteredModels: EvaluatedModelRow[];
  selectedModelId: string;
  selectedFormatQuant: ModelFormat["quant"];
  onSelectRow: (model: ModelDef, format: ModelFormat) => void;
  onClearFilters: () => void;
}

export const CompatibilityMatrix = memo(function CompatibilityMatrix({
  isLoadingLiveModels,
  catalogSource,
  onChangeCatalogSource,
  curatedCount,
  lastCacheUpdateAt,
  searchQuery,
  onSearchChange,
  useCaseFilter,
  onUseCaseChange,
  fitFilter,
  onFitChange,
  sortBy,
  onSortChange,
  filteredModels,
  selectedModelId,
  selectedFormatQuant,
  onSelectRow,
  onClearFilters
}: CompatibilityMatrixProps) {
  const rowRefs = useRef<Array<HTMLTableRowElement | null>>([]);
  rowRefs.current.length = filteredModels.length;

  const selectedIndex = filteredModels.findIndex(
    (item) => item.model.id === selectedModelId && item.format.quant === selectedFormatQuant
  );
  const activeTabStopIndex = selectedIndex >= 0 ? selectedIndex : 0;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-col overflow-hidden shadow-sm">
      <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700/80 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-3 sm:gap-4 bg-slate-50/80 dark:bg-slate-900/40">
        <div className="space-y-2 flex-1 w-full max-w-xl min-w-[280px]">
          <div className="flex items-center gap-2">
            <h2 className="grid-header text-indigo-700 dark:text-indigo-400 leading-none">
              Model Compatibility Matrix
            </h2>
            {isLoadingLiveModels && (
              <span className="flex items-center gap-1 text-[10px] text-indigo-700 dark:text-indigo-300 font-mono bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 px-1.5 py-0.5 rounded animate-pulse">
                <Loader className="w-3 h-3 animate-spin" /> Fetching Hugging Face List...
              </span>
            )}
          </div>
          <p className="text-[10px] text-slate-600 dark:text-slate-400">
            Click or use ↑/↓ arrow keys on any row below to view detailed hardware allocation charts and custom deployment commands.
          </p>

          <div className="text-[10px] leading-relaxed text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-950/50 p-2.5 rounded-md border border-slate-200 dark:border-slate-800/80 space-y-1">
            <div>
              🌐 <strong className="text-indigo-700 dark:text-indigo-300">How this list of models is compiled:</strong> Sourced dynamically via the official{" "}
              <strong className="text-slate-900 dark:text-white">Hugging Face Model Hub Registry</strong>. The catalog compiles and tracks the top 50 most active models sorted on the platform&apos;s official{" "}
              <strong className="text-slate-900 dark:text-white">Trending Velocity Metascores</strong>.
            </div>
            <div>
              📊 <strong className="text-indigo-700 dark:text-indigo-300">Compatibility Factors Analyzed:</strong> Calculated instantly for each model version based on:
              <ul className="list-disc list-inside ml-2 text-slate-600 dark:text-slate-400 mt-0.5 space-y-0.5">
                <li>Model Parameter Weight Size (extracted using NLP heuristics)</li>
                <li>Precision Quants (4-bit, 8-bit, FP16) mapped to estimated quantized filesystems</li>
                <li>Allocation split overhead: VRAM allocation margins (GPU) vs. fallback RAM reserves (CPU) available in your machine</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Weekly Cache Updates, Catalog Switcher & Legend Controls */}
        <div className="flex flex-col gap-2 shrink-0 xl:items-end w-full xl:w-auto">
          <div className="flex flex-wrap items-center gap-2 justify-start xl:justify-end">
            <div
              className="inline-flex rounded-md border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 p-0.5 font-mono text-[10px]"
              role="group"
              aria-label="Model catalog source"
            >
              <button
                type="button"
                aria-pressed={catalogSource === "hf_top_100"}
                onClick={() => onChangeCatalogSource("hf_top_100")}
                className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                  catalogSource === "hf_top_100"
                    ? "bg-indigo-600 text-white font-bold shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                Live HF Top 50
              </button>
              <button
                type="button"
                aria-pressed={catalogSource === "offline_curated"}
                onClick={() => onChangeCatalogSource("offline_curated")}
                className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                  catalogSource === "offline_curated"
                    ? "bg-indigo-600 text-white font-bold shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                Curated ({curatedCount})
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 justify-start xl:justify-end">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] rounded bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-500/20 shadow-sm">
              <Clock className="w-2.5 h-2.5 text-indigo-600 dark:text-indigo-400" />
              Updates:{" "}
              <strong className="text-slate-900 dark:text-white font-semibold">
                Weekly (Hugging Face Top 50 Trending)
              </strong>
              {lastCacheUpdateAt && (
                <span className="text-[8.5px] text-slate-500 dark:text-slate-400 ml-1">
                  ({lastCacheUpdateAt})
                </span>
              )}
            </span>

            <div className="flex gap-2 text-[10px] pl-2 border-l border-slate-300 dark:border-slate-700/80 text-slate-700 dark:text-slate-300">
              <span className="flex items-center gap-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 inline-block"></span>{" "}
                GPU
              </span>
              <span className="flex items-center gap-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-500 dark:bg-sky-400 inline-block"></span>{" "}
                Hyb
              </span>
              <span className="flex items-center gap-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 inline-block"></span>{" "}
                CPU
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter bar */}
      <div className="p-2.5 sm:p-3 pb-3 sm:pb-3.5 border-b border-slate-200 dark:border-slate-700/80 grid grid-cols-1 md:grid-cols-4 gap-2.5 sm:gap-3 bg-slate-100/70 dark:bg-slate-950/40">
        <div className="relative flex flex-col gap-1">
          <label
            htmlFor="matrix-search-input"
            className="text-[10px] font-mono font-black tracking-wider text-slate-600 dark:text-slate-400 uppercase"
          >
            Search Models
          </label>
          <input
            id="matrix-search-input"
            type="text"
            placeholder="Type to search (e.g., Llama)..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 focus:border-indigo-500 dark:focus:border-indigo-400 rounded px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-mono transition-colors focus:ring-1 focus:ring-indigo-500/20 outline-none placeholder:text-slate-500 dark:placeholder:text-slate-600 shadow-inner"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="matrix-usecase-select"
            className="text-[10px] font-mono font-black tracking-wider text-slate-600 dark:text-slate-400 uppercase"
          >
            Use Case [U]
          </label>
          <select
            id="matrix-usecase-select"
            value={useCaseFilter}
            onChange={(e) => onUseCaseChange(e.target.value)}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 focus:border-indigo-500 dark:focus:border-indigo-400 rounded px-2 py-1.5 text-xs text-slate-800 dark:text-slate-200 font-mono focus:ring-1 focus:ring-indigo-500/20 cursor-pointer outline-none transition-colors"
          >
            <option value="All">All Use Cases</option>
            <option value="Reasoning">Reasoning</option>
            <option value="General">General Purpose</option>
            <option value="Multimodal">Multimodal (Vision/Voice)</option>
            <option value="Coding">Software &amp; Coding</option>
            <option value="Lightweight">Lightweight / Fast</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="matrix-fit-select"
            className="text-[10px] font-mono font-black tracking-wider text-slate-600 dark:text-slate-400 uppercase"
          >
            Fit [f] Filter
          </label>
          <select
            id="matrix-fit-select"
            value={fitFilter}
            onChange={(e) => onFitChange(e.target.value)}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 focus:border-indigo-500 dark:focus:border-indigo-400 rounded px-2 py-1.5 text-xs text-slate-800 dark:text-slate-200 font-mono focus:ring-1 focus:ring-indigo-500/20 cursor-pointer outline-none transition-colors"
          >
            <option value="All">All Fits</option>
            <option value="Perfect">Perfect (Full GPU Accel)</option>
            <option value="Good">Good (High GPU Hybrid)</option>
            <option value="Marginal">Marginal (Low GPU / CPU)</option>
            <option value="Incompatible">Incompatible</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="matrix-sort-select"
            className="text-[10px] font-mono font-black tracking-wider text-slate-600 dark:text-slate-400 uppercase"
          >
            Sort [s] By
          </label>
          <select
            id="matrix-sort-select"
            value={sortBy}
            onChange={(e) =>
              onSortChange(e.target.value as "date" | "name" | "speed" | "size")
            }
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 focus:border-indigo-500 dark:focus:border-indigo-400 rounded px-2 py-1.5 text-xs text-slate-800 dark:text-slate-200 font-mono focus:ring-1 focus:ring-indigo-500/20 cursor-pointer outline-none transition-colors"
          >
            <option value="date">Release Date 🔻</option>
            <option value="name">Model Name (A-Z)</option>
            <option value="speed">Inference Speed (est.)</option>
            <option value="size">Disk Storage Required</option>
          </select>
        </div>
      </div>

      {/* Matrix result grid */}
      <div className="matrix-scroll-region overflow-x-auto overflow-y-auto max-h-[480px] lg:max-h-[540px] w-full">
        {filteredModels.length > 0 ? (
          <table className="w-full text-left border-collapse min-w-[340px] sm:min-w-full">
            <thead className="bg-slate-100 dark:bg-[#1e293b] sticky top-0 border-b border-slate-200 dark:border-slate-700/80 z-10 font-mono text-[10px] uppercase text-slate-600 dark:text-slate-400 select-none">
              <tr>
                <th scope="col" className="p-2 sm:p-3 pl-3 sm:pl-4">Model &amp; Provider</th>
                <th scope="col" className="p-2 sm:p-3">Disk Space</th>
                <th scope="col" className="p-2 sm:p-3">tok/s* (Est.)</th>
                <th scope="col" className="p-2 sm:p-3 hidden sm:table-cell">Date</th>
                <th scope="col" className="p-2 sm:p-3">Fit</th>
                <th scope="col" className="p-2 sm:p-3 pr-3 sm:pr-4 text-right hidden md:table-cell">
                  Use Case
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredModels.map(
                ({ model, format, result, fitDetails, formattedDownloads }, index) => {
                  const isSelected =
                    selectedModelId === model.id && selectedFormatQuant === format.quant;

                  return (
                    <tr
                      key={`${model.id}-${format.quant}`}
                      ref={(el) => {
                        rowRefs.current[index] = el;
                      }}
                      tabIndex={index === activeTabStopIndex ? 0 : -1}
                      aria-selected={isSelected}
                      onClick={() => onSelectRow(model, format)}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End") {
                          e.preventDefault();
                          let nextIndex = index;
                          if (e.key === "ArrowDown") {
                            nextIndex = Math.min(filteredModels.length - 1, index + 1);
                          } else if (e.key === "ArrowUp") {
                            nextIndex = Math.max(0, index - 1);
                          } else if (e.key === "Home") {
                            nextIndex = 0;
                          } else if (e.key === "End") {
                            nextIndex = filteredModels.length - 1;
                          }
                          if (nextIndex !== index) {
                            const target = filteredModels[nextIndex];
                            onSelectRow(target.model, target.format);
                            const nextRow = rowRefs.current[nextIndex];
                            nextRow?.focus();
                            nextRow?.scrollIntoView({ block: "nearest" });
                          }
                          return;
                        }
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectRow(model, format);
                        }
                      }}
                    className={`border-l-4 hover:bg-slate-100 dark:hover:bg-slate-800/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-inset cursor-pointer text-xs ${
                      isSelected
                        ? "border-l-indigo-500 bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100/80 dark:hover:bg-indigo-950/80"
                        : "border-l-transparent"
                    }`}
                    id={`row-${model.id}-${format.quant}`}
                  >
                    <td className="p-2 sm:p-3 pl-2.5 sm:pl-3 max-w-[160px] sm:max-w-[240px]">
                      <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 flex-wrap">
                        <span
                          className="w-3 inline-flex justify-center shrink-0 text-[10px] select-none text-indigo-600 dark:text-indigo-400"
                          aria-hidden="true"
                        >
                          {isSelected ? "▶" : ""}
                        </span>
                        <span className="truncate">{model.name}</span>
                        <span className="inline-flex items-center text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-200 dark:border-indigo-500/30">
                          {format.quant}
                        </span>
                        {formattedDownloads !== undefined && (
                          <span
                            className="inline-flex items-center text-[8.5px] bg-indigo-50 border border-indigo-200 text-indigo-700 dark:bg-indigo-500/10 dark:border-indigo-500/20 dark:text-indigo-300 px-1 py-0.5 rounded font-mono"
                            title="Hugging Face Weekly Downloads"
                          >
                            ⬇️ {formattedDownloads}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                        {model.creator} •{" "}
                        <span className="text-indigo-700 dark:text-indigo-300 font-semibold">
                          {model.parameters} params
                        </span>
                      </div>
                    </td>
                    <td className="p-2 sm:p-3 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {format.fileSizeGb.toFixed(1)} GB
                    </td>
                    <td className="p-2 sm:p-3 font-mono">
                      {result.estimatedTps > 0 ? (
                        <span
                          className={
                            result.estimatedTps > 20
                              ? "text-emerald-600 dark:text-emerald-400 font-bold"
                              : "text-sky-700 dark:text-sky-300 font-bold"
                          }
                        >
                          ~{result.estimatedTps.toFixed(1)}
                        </span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="p-2 sm:p-3 font-mono text-slate-500 dark:text-slate-400 text-[11px] hidden sm:table-cell">
                      {model.lastUpdated || "2026-06"}
                    </td>
                    <td className="p-2 sm:p-3">
                      <span className={fitDetails.colorClass}>{fitDetails.label}</span>
                    </td>
                    <td className="p-2 sm:p-3 pr-3 sm:pr-4 text-right hidden md:table-cell">
                      <span className="inline-block px-1.5 py-0.5 rounded text-[10.5px] font-mono tracking-wide text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/40">
                        {model.useCase || "General"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-mono text-slate-500 dark:text-slate-400">
              🚨 No model configurations found matching your active filters.
            </p>
            <button
              type="button"
              onClick={onClearFilters}
              className="text-xs font-mono bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded transition-all cursor-pointer"
            >
              Clear Active Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
});
