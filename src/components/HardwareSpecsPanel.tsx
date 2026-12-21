import { Cpu, HardDrive, Laptop, Layers } from "lucide-react";
import { HardwarePreset, SpecsFormState, SystemSpecs } from "../types";
import { HARDWARE_PRESETS } from "../data/presets";
import { inferGpuClassFromName, isAppleGpuName } from "../utils/fit_helpers";

interface HardwareSpecsPanelProps {
  specs: SystemSpecs;
  formSpecs: SpecsFormState;
  setFormSpecs: React.Dispatch<React.SetStateAction<SpecsFormState>>;
  hasSecondaryGpu: boolean;
  setHasSecondaryGpu: React.Dispatch<React.SetStateAction<boolean>>;
  isEditingSpecs: boolean;
  onCancelEdit: () => void;
  onOpenEdit: () => void;
  onApplyPreset: (preset: HardwarePreset) => void;
  onApplySpecs: () => void;
  specsFormError: string;
  onClearError: () => void;
  hasConfirmedSpecs: boolean;
  llmHostScore: number;
}

const OS_OPTIONS: ReadonlyArray<{ value: SystemSpecs["os"]; label: string }> = [
  { value: "windows", label: "Windows" },
  { value: "macos", label: "macOS" },
  { value: "linux", label: "Linux" }
];

export function HardwareSpecsPanel({
  specs,
  formSpecs,
  setFormSpecs,
  hasSecondaryGpu,
  setHasSecondaryGpu,
  isEditingSpecs,
  onCancelEdit,
  onOpenEdit,
  onApplyPreset,
  onApplySpecs,
  specsFormError,
  onClearError,
  hasConfirmedSpecs,
  llmHostScore
}: HardwareSpecsPanelProps) {
  const secondaryGpu = formSpecs.gpus?.find((g) => !g.isTarget);
  const companionVramDisplay = (() => {
    const compVram = secondaryGpu?.vram;
    if (compVram === undefined || compVram === "" || Number.isNaN(Number(compVram))) {
      return "";
    }
    return Math.round(Number(compVram) * 1024);
  })();

  return (
    <>
      <div className="glass rounded-lg p-4 sm:p-5 flex flex-col gap-4" id="view-specs-readout">
        <div className="border-b border-slate-200 dark:border-slate-700 pb-3 flex justify-between items-start">
          <div className="flex-1 pr-2">
            <h2 className="grid-header text-indigo-700 dark:text-indigo-400 font-bold">
              Detailed System Specifications
            </h2>
            <p className="text-[10.5px] text-indigo-700 dark:text-indigo-300 font-medium mt-0.5 leading-normal">
              {!isEditingSpecs
                ? !hasConfirmedSpecs
                  ? '⚠️ These are rough browser-estimated specs (browsers hide exact RAM/VRAM). Click "Adjust Specs" to enter your real machine specs or pick a preset!'
                  : '⚠️ If your reported CPU, RAM, or Graphics Card is incorrect, click "Adjust Specs" to customize them!'
                : "Customize the settings below to match your exact machine specs."}
            </p>
          </div>
          <div className="flex gap-1.5 shrink-0 mt-0.5">
            {isEditingSpecs ? (
              <button
                type="button"
                onClick={onCancelEdit}
                className="text-[9.5px] font-mono px-2 py-1 rounded border border-slate-300 dark:border-slate-800 text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer animate-fade-in font-medium transition-colors"
              >
                Cancel
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenEdit}
                className="text-[9.5px] font-mono px-2 py-1 rounded transition-all border border-indigo-300 dark:border-indigo-500/25 text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/10 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 font-bold cursor-pointer"
              >
                ✎ Adjust Specs
              </button>
            )}
          </div>
        </div>

        {isEditingSpecs ? (
          <div className="space-y-4 pt-1 animate-fade-in text-slate-800 dark:text-slate-200">
            {/* Hardware Preset Profiles */}
            <div className="space-y-2 bg-indigo-50/70 dark:bg-indigo-950/25 p-3 rounded-lg border border-indigo-200 dark:border-indigo-500/25">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono tracking-wider text-indigo-700 dark:text-indigo-300 uppercase font-bold flex items-center gap-1.5">
                  <span>⚡</span> Hardware Preset Profiles
                </span>
                <span className="text-[9px] font-mono text-slate-500 dark:text-slate-400">
                  Instantly switch &amp; compare
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {HARDWARE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onApplyPreset(preset)}
                    className="text-left p-2 rounded bg-white dark:bg-slate-950/75 hover:bg-indigo-50 dark:hover:bg-indigo-900/40 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/50 transition-all cursor-pointer group flex flex-col gap-0.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
                        {preset.name}
                      </span>
                      <span className="text-[8.5px] font-mono uppercase bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 px-1.5 py-0.5 rounded border border-indigo-200 dark:border-indigo-500/30">
                        {preset.badge}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                      {preset.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Info Tip */}
            <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-500/20 rounded text-xs leading-relaxed text-indigo-900 dark:text-indigo-200 space-y-1">
              <p className="font-semibold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5 font-mono text-[11px]">
                ⚙️ MANUAL HARDWARE PORTAL
              </p>
              <p className="text-slate-700 dark:text-slate-300 text-[10.5px]">
                Browsers can&apos;t reliably read your exact RAM, CPU, or GPU VRAM, so the matrix starts with a rough browser estimate. Pick a preset above or enter your real specs below to recalculate accurately!
              </p>
            </div>

            {/* OS selector */}
            <div className="space-y-1.5">
              <span className="block text-[10px] font-mono tracking-wider text-slate-600 dark:text-slate-400 uppercase font-bold">
                1. Operating System
              </span>
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Operating System">
                {OS_OPTIONS.map(({ value: os, label }) => (
                  <button
                    key={os}
                    type="button"
                    aria-pressed={formSpecs.os === os}
                    onClick={() => {
                      if (specsFormError) onClearError();
                      setFormSpecs((prev) => {
                        const isMac = os === "macos";
                        const hasAppleName = isAppleGpuName(prev.gpu);
                        let nextGpu = prev.gpu;
                        let nextGpuClass = prev.gpuClass;
                        if (isMac) {
                          if (nextGpu && !hasAppleName) nextGpu = "";
                          nextGpuClass = "apple_unified";
                        } else if (prev.gpuClass === "apple_unified" || hasAppleName) {
                          nextGpu = "";
                          nextGpuClass = "nvidia";
                        }
                        return {
                          ...prev,
                          os,
                          gpuClass: nextGpuClass,
                          gpu: nextGpu,
                          cpuIsAppleSilicon: isMac,
                          gpus: isMac ? [] : prev.gpus
                        };
                      });
                      if (os === "macos") {
                        setHasSecondaryGpu(false);
                      }
                    }}
                    className={`py-1 text-xs font-mono rounded border cursor-pointer transition-all ${
                      formSpecs.os === os
                        ? "bg-indigo-600 border-indigo-500 text-white font-bold shadow-sm"
                        : "bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Processor (CPU) Configuration */}
            <div className="space-y-3 bg-slate-50 dark:bg-slate-900/40 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
              <span className="block text-[10px] font-mono tracking-wider text-slate-600 dark:text-slate-400 uppercase font-bold border-b border-slate-200 dark:border-slate-800 pb-1.5 mb-1">
                2. Processor (CPU) Model
              </span>
              <div className="space-y-1">
                <label
                  htmlFor="spec-cpu-input"
                  className="block text-[9px] font-mono text-slate-500 dark:text-slate-400 uppercase"
                >
                  CPU Model Name
                </label>
                <input
                  id="spec-cpu-input"
                  type="text"
                  value={formSpecs.cpu}
                  onChange={(e) => setFormSpecs((prev) => ({ ...prev, cpu: e.target.value }))}
                  placeholder="e.g. AMD Ryzen 9 8940HX"
                  className="w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>
            </div>

            {/* System RAM selection */}
            <div className="space-y-1.5 bg-slate-50 dark:bg-slate-900/40 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
              <label
                htmlFor="spec-ram-input"
                className="block text-[10px] font-mono tracking-wider text-slate-600 dark:text-slate-400 uppercase font-bold border-b border-slate-200 dark:border-slate-800 pb-1.5 mb-2"
              >
                3. System Memory (RAM)
              </label>
              <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
                <div className="relative w-full sm:w-32 shrink-0">
                  <input
                    id="spec-ram-input"
                    type="number"
                    min="2"
                    max="1024"
                    value={formSpecs.ram === "" ? "" : formSpecs.ram}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (specsFormError) onClearError();
                      setFormSpecs((prev) => ({ ...prev, ram: raw === "" ? "" : Number(raw) }));
                    }}
                    className="w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500 font-mono pr-8"
                    placeholder="e.g. 16"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-500 font-bold select-none">
                    GB
                  </span>
                </div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 leading-normal font-sans">
                  Example: <strong>16</strong> (standard laptop), <strong>32</strong> or{" "}
                  <strong>64</strong> (power workstation), <strong>128+</strong> (deep inference server).
                </span>
              </div>
            </div>

            {/* Primary GPU configuration */}
            <div className="space-y-3 bg-slate-50 dark:bg-slate-900/40 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] font-mono tracking-wider text-slate-600 dark:text-slate-400 uppercase font-bold border-b border-slate-200 dark:border-slate-800 pb-1.5 mb-1 flex items-center justify-between">
                <span>4. Primary GPU Model Details</span>
                <span className="text-[8px] bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 px-1 py-0.5 rounded font-black">
                  ★ INFERENCE TARGET
                </span>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="spec-gpu-input"
                  className="block text-[9.5px] font-mono text-slate-500 dark:text-slate-400 uppercase"
                >
                  Graphics Card Name
                </label>
                <input
                  id="spec-gpu-input"
                  type="text"
                  value={formSpecs.gpu}
                  onChange={(e) => {
                    const val = e.target.value;
                    const inferredGpuClass = inferGpuClassFromName(val, formSpecs.os, "nvidia");
                    setFormSpecs((prev) => ({
                      ...prev,
                      gpu: val,
                      gpuClass: inferredGpuClass
                    }));
                  }}
                  placeholder={
                    formSpecs.os === "macos"
                      ? "e.g. Apple M3 / M4 Unified GPU (optional)"
                      : "e.g. NVIDIA GeForce RTX 4060 Laptop GPU"
                  }
                  className="w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              {formSpecs.gpuClass === "apple_unified" ? (
                <div className="p-2 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-500/10 rounded text-[10px] text-indigo-800 dark:text-indigo-300 leading-normal">
                  ℹ️ On Apple M-Series Macs, Graphics Memory is shared with System RAM. Under Mac hardware rules, available VRAM scales dynamically up to 75% of your total Memory allocation.
                </div>
              ) : (
                <div className="space-y-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-800/60">
                  <label
                    htmlFor="spec-vram-input"
                    className="block text-[9.5px] font-mono text-slate-500 dark:text-slate-400 uppercase mb-1"
                  >
                    {formSpecs.gpuClass === "integrated"
                      ? "Allocated iGPU VRAM (Shared System RAM)"
                      : "Dedicated GPU VRAM"}
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
                    <div className="relative w-full sm:w-32 shrink-0">
                      <input
                        id="spec-vram-input"
                        type="number"
                        min={formSpecs.gpuClass === "integrated" ? "1" : "0"}
                        max={formSpecs.gpuClass === "integrated" ? "64" : "512"}
                        value={formSpecs.vram === "" ? "" : formSpecs.vram}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (specsFormError) onClearError();
                          setFormSpecs((prev) => ({
                            ...prev,
                            vram: raw === "" ? "" : Number(raw)
                          }));
                        }}
                        className="w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500 font-mono pr-8"
                        placeholder={formSpecs.gpuClass === "integrated" ? "e.g. 4" : "e.g. 8"}
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-500 font-bold select-none">
                        GB
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-600 dark:text-slate-400 leading-normal font-sans">
                      {formSpecs.gpuClass === "integrated" ? (
                        <>
                          ℹ️ Integrated GPUs pool memory from System RAM. Laptop drivers typically allow allocating <strong>up to 50%</strong> of system RAM as available memory for AI model execution.
                        </>
                      ) : (
                        <>
                          Example: <strong>6</strong> or <strong>8</strong> (mid-tier),{" "}
                          <strong>12</strong> or <strong>16</strong> (high-end),{" "}
                          <strong>24+</strong> (enthusiast).
                        </>
                      )}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Additional option: 2nd GPU companion setup */}
            {formSpecs.gpuClass !== "apple_unified" && formSpecs.gpuClass !== "integrated" && (
              <div className="space-y-3 bg-slate-50 dark:bg-slate-900/40 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                <label
                  htmlFor="spec-secondary-gpu-toggle"
                  className="flex items-center gap-2 cursor-pointer select-none"
                >
                  <input
                    id="spec-secondary-gpu-toggle"
                    type="checkbox"
                    checked={hasSecondaryGpu}
                    onChange={(e) => {
                      const isChecked = e.target.checked;
                      setHasSecondaryGpu(isChecked);
                      setFormSpecs((prev) => {
                        const existingGpus = prev.gpus || [];
                        const primaryGpu = existingGpus.find((g) => g.isTarget) || {
                          name: prev.gpu,
                          vram: prev.vram,
                          gpuClass: prev.gpuClass,
                          isActive: true,
                          isTarget: true,
                          type: "discrete" as const
                        };

                        if (isChecked) {
                          const companionGpu = existingGpus.find((g) => !g.isTarget) || {
                            name: "",
                            vram: "" as const,
                            gpuClass: "integrated" as const,
                            isActive: false,
                            isTarget: false,
                            type: "integrated" as const
                          };
                          return { ...prev, gpus: [primaryGpu, companionGpu] };
                        }
                        return { ...prev, gpus: [primaryGpu] };
                      });
                    }}
                    className="rounded text-indigo-600 border-slate-400 dark:border-slate-700 bg-white dark:bg-slate-950 w-3.5 h-3.5"
                  />
                  <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider font-mono">
                    Include Secondary/iGPU Companion
                  </span>
                </label>

                {hasSecondaryGpu && (
                  <div className="pt-2 pl-3 border-l border-indigo-300 dark:border-indigo-500/20 space-y-2.5 animate-fade-in">
                    <div className="space-y-1">
                      <label
                        htmlFor="spec-secondary-gpu-name"
                        className="block text-[9px] font-mono text-slate-500 dark:text-slate-400 uppercase"
                      >
                        Secondary Integrated GPU Adapter Name
                      </label>
                      <input
                        id="spec-secondary-gpu-name"
                        type="text"
                        value={secondaryGpu?.name || ""}
                        onChange={(e) => {
                          const n = e.target.value;
                          const inferredClass = inferGpuClassFromName(n, formSpecs.os, "integrated");
                          setFormSpecs((prev) => {
                            const currentGpus = prev.gpus || [];
                            const updated = currentGpus.map((g) =>
                              !g.isTarget
                                ? {
                                    ...g,
                                    name: n,
                                    gpuClass: inferredClass,
                                    type:
                                      inferredClass === "integrated"
                                        ? ("integrated" as const)
                                        : ("discrete" as const)
                                  }
                                : g
                            );
                            return {
                              ...prev,
                              gpus:
                                updated.length > 1
                                  ? updated
                                  : [
                                      currentGpus.find((g) => g.isTarget) || {
                                        name: prev.gpu,
                                        vram: prev.vram,
                                        gpuClass: prev.gpuClass,
                                        isActive: true,
                                        isTarget: true,
                                        type: "discrete" as const
                                      },
                                      {
                                        name: n,
                                        vram: 0.5,
                                        gpuClass: inferredClass,
                                        isActive: false,
                                        isTarget: false,
                                        type:
                                          inferredClass === "integrated"
                                            ? ("integrated" as const)
                                            : ("discrete" as const)
                                      }
                                    ]
                            };
                          });
                        }}
                        placeholder="e.g. AMD Radeon(TM) 610M"
                        className="w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-800 rounded px-2.5 py-1 text-xs focus:outline-none focus:border-indigo-500 font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="spec-secondary-gpu-vram"
                        className="block text-[9px] font-mono text-slate-500 dark:text-slate-400 uppercase"
                      >
                        Companion VRAM (MB)
                      </label>
                      <div className="relative">
                        <input
                          id="spec-secondary-gpu-vram"
                          type="number"
                          min="1"
                          max="32768"
                          value={companionVramDisplay}
                          onChange={(e) => {
                            const raw = e.target.value;
                            const gbVal: number | "" = raw === "" ? "" : Number(raw) / 1024;
                            setFormSpecs((prev) => ({
                              ...prev,
                              gpus: (prev.gpus || []).map((g) =>
                                !g.isTarget ? { ...g, vram: gbVal } : g
                              )
                            }));
                          }}
                          className="w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-800 rounded pl-2.5 pr-8 py-1 text-xs focus:outline-none focus:border-indigo-500 font-mono"
                        />
                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-mono text-slate-500 font-bold select-none">
                          MB
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {specsFormError && (
              <div
                role="alert"
                className="p-2.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-500/40 rounded text-[11px] text-rose-700 dark:text-rose-300 font-mono leading-relaxed"
              >
                ⚠️ {specsFormError}
              </div>
            )}

            <button
              type="button"
              onClick={onApplySpecs}
              className="w-full bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-bold py-2.5 px-3 rounded-md text-xs transition-colors shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-1.5 cursor-pointer mt-2 leading-none border border-indigo-500/40"
            >
              ✓ Set Specs &amp; Compute Compatibility
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            {/* OS info */}
            <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2.5">
                <Laptop className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Operating System
                </span>
              </div>
              <span className="text-xs font-mono bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-white font-black px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700">
                {specs.os === "macos" ? "macOS" : specs.os === "windows" ? "Windows" : "Linux"}
              </span>
            </div>

            {/* CPU info */}
            <div className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2.5">
                  <Cpu className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Processor (CPU)
                  </span>
                </div>
                <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/10 px-2 py-0.5 rounded">
                  {specs.cpuCores} Threads
                </span>
              </div>
              <p className="text-xs text-indigo-700 dark:text-indigo-200 font-mono mt-1 break-words">
                {specs.cpu}
              </p>
              <div className="flex justify-between items-center pt-1 text-[10px] text-slate-500 dark:text-slate-400">
                <span>Architecture Tier</span>
                <span className="capitalize font-bold text-slate-900 dark:text-white">
                  {specs.cpuClass.replace("_", " ")}
                </span>
              </div>
            </div>

            {/* Graphics chipset info */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-700/50 pb-2">
                <div className="flex items-center gap-2.5">
                  <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Graphics Core &amp; VRAM
                  </span>
                </div>
                <span className="text-[9px] font-mono text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-500/20">
                  {specs.gpus && specs.gpus.length > 1 ? "DUAL-GPU DETECTED" : "SINGLE GPU"}
                </span>
              </div>

              <div className="space-y-2">
                {specs.gpus && specs.gpus.length > 0 ? (
                  specs.gpus.map((gpuItem, idx) => (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-lg border text-xs space-y-1.5 transition-all duration-300 ${
                        gpuItem.isTarget
                          ? "bg-indigo-50 dark:bg-indigo-950/35 border-indigo-300 dark:border-indigo-500/40 shadow-sm ring-1 ring-indigo-500/20"
                          : "bg-white dark:bg-slate-900/50 border-slate-200 dark:border-slate-800/80 opacity-85 hover:opacity-100"
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-[11px] font-mono font-medium text-slate-900 dark:text-slate-100 break-words leading-tight flex-1">
                          {gpuItem.name}
                        </span>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {gpuItem.isTarget ? (
                            <span className="text-[8px] font-mono tracking-wider font-extrabold uppercase px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30">
                              ★ AI INFERENCE TARGET
                            </span>
                          ) : (
                            <span className="text-[8px] font-mono tracking-wider font-extrabold uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                              Secondary / Idle
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex justify-between items-center pt-1 text-[10px] font-mono border-t border-slate-200 dark:border-slate-800/40">
                        <span className="text-slate-500 dark:text-slate-400">
                          Class:{" "}
                          <strong className="text-slate-700 dark:text-slate-300 capitalize">
                            {gpuItem.gpuClass === "apple_unified" ? "Unified Memory" : gpuItem.gpuClass}
                          </strong>
                        </span>
                        <span className="text-indigo-700 dark:text-indigo-300 font-bold">
                          {gpuItem.vram >= 1
                            ? `${gpuItem.vram} GB VRAM`
                            : `${Math.round(gpuItem.vram * 1024)} MB VRAM`}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded text-xs space-y-1.5">
                    <p className="text-indigo-700 dark:text-indigo-200 font-mono break-words">
                      {specs.gpu}
                    </p>
                    <div className="flex justify-between items-center pt-1 text-[10px] text-slate-500 dark:text-slate-400">
                      <span>Dedicated VRAM</span>
                      <span className="font-mono text-emerald-700 dark:text-emerald-400 font-bold">
                        {specs.vram >= 1
                          ? `${specs.vram} GB`
                          : `${Math.round(specs.vram * 1024)} MB`}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {specs.gpus &&
                specs.gpus.length === 1 &&
                specs.gpuClass === "integrated" &&
                specs.os !== "macos" && (
                  <div className="bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-500/20 rounded-md p-2.5 text-[9.5px] leading-relaxed text-amber-900 dark:text-amber-200 space-y-1">
                    <p>
                      💡 <strong>Have a dedicated GPU?</strong> Web browsers often run on your integrated graphics and cannot see a sleeping discrete GPU (like an RTX or Radeon card) on dual-GPU laptops. Click <strong>Adjust Specs</strong> above to enter your real GPU and VRAM.
                    </p>
                  </div>
                )}

              {specs.gpus && specs.gpus.length > 1 && (
                <div className="bg-indigo-50 dark:bg-indigo-950/25 border border-indigo-200 dark:border-indigo-500/15 rounded-md p-2.5 text-[9.5px] leading-relaxed text-indigo-900 dark:text-indigo-300 space-y-1.5">
                  <p>
                    💡 <strong>Intelligent Platform Multi-GPU Logic:</strong> We detected multiple graphics adapters. To ensure realistic hosting projections, the compatibility score and memory metrics automatically target your more capable GPU (labeled as <strong>★ AI INFERENCE TARGET</strong>) rather than the basic integrated browser renderer.
                  </p>
                  <p className="text-[9px] text-indigo-700 dark:text-indigo-400">
                    Local model players like Ollama and LM Studio automatically route workloads directly to your high-VRAM discrete GPU when active.
                  </p>
                </div>
              )}
            </div>

            {/* System RAM info */}
            <div className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2.5">
                  <HardDrive className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    System memory (RAM)
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700">
                  {specs.ram} GB
                </span>
              </div>
              <div className="flex justify-between items-center text-[10px] text-slate-500 dark:text-slate-400">
                <span>Inference Pool Reservation</span>
                <span className="font-mono font-black text-rose-600 dark:text-rose-300">
                  ~{Math.round(specs.ram * 0.9)} GB Limit
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* LLM Host System Score */}
      <div
        className="glass rounded-lg p-4 sm:p-5 flex flex-col justify-between border border-indigo-200 dark:border-indigo-500/20"
        id="llm-host-performance-score"
      >
        <div>
          <h3 className="text-xs font-bold text-indigo-700 dark:text-indigo-400 mb-2 uppercase tracking-wide flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400 animate-pulse"></span>
            LLM Host System Score
          </h3>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {llmHostScore}
            </span>
            <span className="text-slate-500 dark:text-slate-400 text-sm">/ 100</span>
          </div>
        </div>
        <div className="mt-3">
          <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                llmHostScore > 80
                  ? "bg-emerald-500 dark:bg-emerald-400"
                  : llmHostScore > 50
                  ? "bg-indigo-500"
                  : "bg-amber-500 dark:bg-amber-400"
              }`}
              style={{ width: `${llmHostScore}%` }}
            ></div>
          </div>
          <p className="text-[10px] text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
            Your PC exceeds local hardware metrics for{" "}
            <strong className="text-slate-900 dark:text-slate-200">
              {Math.round(llmHostScore * 0.9 + 5)}%
            </strong>{" "}
            of standard consumer AI models below 14B.
          </p>
        </div>
      </div>
    </>
  );
}
