import {
  BackendRecommendation,
  CompatibilityResult,
  FitStatusDetails,
  ModelFormat,
  SystemSpecs
} from "../types";

export function isAppleGpuName(gpuName: string): boolean {
  const lower = gpuName.toLowerCase();
  return (
    lower.includes("apple") ||
    lower.includes("m-series") ||
    lower.includes("m1") ||
    lower.includes("m2") ||
    lower.includes("m3") ||
    lower.includes("m4")
  );
}

export function inferGpuClassFromName(
  gpuName: string,
  os: SystemSpecs["os"],
  fallback: SystemSpecs["gpuClass"] = "integrated"
): SystemSpecs["gpuClass"] {
  const gpuLower = gpuName.toLowerCase();

  const isIntegrated =
    gpuLower.includes("integrated") ||
    gpuLower.includes("uhd") ||
    gpuLower.includes("iris") ||
    gpuLower.includes("igpu") ||
    gpuLower.includes("hd graphics") ||
    gpuLower.includes("shared") ||
    gpuLower.includes("610m") ||
    gpuLower.includes("680m") ||
    gpuLower.includes("780m") ||
    (gpuLower.includes("radeon") &&
      (gpuLower.includes("graphics") || gpuLower.includes("tm") || gpuLower.includes("vega")));

  if (isIntegrated) return "integrated";
  if (
    gpuLower.includes("nvidia") ||
    gpuLower.includes("rtx") ||
    gpuLower.includes("gtx") ||
    gpuLower.includes("geforce") ||
    gpuLower.includes("quadro") ||
    gpuLower.includes("tesla") ||
    gpuLower.includes("a100") ||
    gpuLower.includes("h100") ||
    gpuLower.includes("l4")
  ) {
    return "nvidia";
  }
  if (isAppleGpuName(gpuLower) || os === "macos") return "apple_unified";
  if (
    gpuLower.includes("amd") ||
    gpuLower.includes("radeon") ||
    gpuLower.includes("rx") ||
    gpuLower.includes("navi")
  ) {
    return "amd";
  }
  if (
    gpuLower.includes("arc") ||
    gpuLower.includes("intel arc") ||
    gpuLower.includes("b950") ||
    gpuLower.includes("a770") ||
    gpuLower.includes("a750")
  ) {
    return "intel_arc";
  }
  if (gpuLower.includes("intel")) return "integrated";
  return fallback;
}

export function getFitStatusDetails(result: CompatibilityResult): FitStatusDetails {
  if (result.status === "full_gpu") {
    return {
      label: "Perfect",
      colorClass:
        "text-emerald-700 bg-emerald-50 border border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/25 px-2 py-0.5 rounded-[4px] font-semibold text-[10.5px] font-mono inline-block text-center shadow-sm"
    };
  }
  if (result.status === "hybrid") {
    const isHigh = result.offloadPercentage >= 70;
    return {
      label: isHigh ? "Good" : "Marginal",
      colorClass: isHigh
        ? "text-lime-700 bg-lime-50 border border-lime-200 dark:text-lime-400 dark:bg-lime-500/10 dark:border-lime-500/25 px-2 py-0.5 rounded-[4px] font-semibold text-[10.5px] font-mono inline-block text-center shadow-sm"
        : "text-violet-700 bg-violet-50 border border-violet-200 dark:text-violet-400 dark:bg-violet-500/10 dark:border-violet-500/25 px-2 py-0.5 rounded-[4px] font-semibold text-[10.5px] font-mono inline-block text-center shadow-sm"
    };
  }
  if (result.status === "cpu_only") {
    return {
      label: "Marginal",
      colorClass:
        "text-violet-700 bg-violet-50 border border-violet-200 dark:text-violet-400 dark:bg-violet-500/10 dark:border-violet-500/25 px-2 py-0.5 rounded-[4px] font-semibold text-[10.5px] font-mono inline-block text-center shadow-sm"
    };
  }
  return {
    label: "Incompatible",
    colorClass:
      "text-rose-700 bg-rose-50 border border-rose-200 dark:text-rose-400 dark:bg-rose-500/10 dark:border-rose-500/25 px-2 py-0.5 rounded-[4px] font-semibold text-[10.5px] font-mono inline-block text-center shadow-sm"
  };
}

export function calculateLLMHostScore(specs: SystemSpecs): number {
  let score = 15;

  if (specs.ram >= 64) score += 35;
  else if (specs.ram >= 32) score += 30;
  else if (specs.ram >= 16) score += 22;
  else if (specs.ram >= 8) score += 12;
  else score += 4;

  if (specs.gpuClass === "apple_unified") {
    const unifiedCap = specs.ram * 0.75;
    if (unifiedCap >= 32) score += 45;
    else if (unifiedCap >= 16) score += 38;
    else if (unifiedCap >= 10) score += 30;
    else score += 18;
  } else {
    if (specs.vram >= 24) score += 45;
    else if (specs.vram >= 16) score += 40;
    else if (specs.vram >= 12) score += 35;
    else if (specs.vram >= 8) score += 28;
    else if (specs.vram >= 6) score += 20;
    else if (specs.vram >= 4) score += 12;
    else score += 3;
  }

  if (specs.cpuClass === "enthusiast" || specs.cpuClass === "apple_silicon") score += 20;
  else if (specs.cpuClass === "high") score += 16;
  else if (specs.cpuClass === "medium") score += 11;
  else score += 5;

  return Math.min(100, score);
}

export function getResourceProjections(specs: SystemSpecs, format: ModelFormat) {
  const fileSizeVal = format.fileSizeGb;
  const safeRam = Number.isFinite(specs.ram) && specs.ram > 0 ? specs.ram : 0;
  const safeVram = Number.isFinite(specs.vram) && specs.vram > 0 ? specs.vram : 0;
  const isApple = specs.gpuClass === "apple_unified";

  let vramAlloc = 0;
  let ramAlloc = 0;

  if (isApple) {
    const usableUnified = safeRam * 0.75;
    vramAlloc = usableUnified > 0 ? Math.min(100, Math.round((fileSizeVal / usableUnified) * 100)) : 0;
    ramAlloc = safeRam > 0 ? Math.min(100, Math.round((fileSizeVal / safeRam) * 100)) : 0;
  } else if (safeVram > 0.5) {
    vramAlloc = Math.min(100, Math.round((fileSizeVal / safeVram) * 100));
    ramAlloc =
      fileSizeVal > safeVram && safeRam > 0
        ? Math.min(100, Math.round(((fileSizeVal - safeVram) / safeRam) * 100))
        : fileSizeVal > safeVram
        ? 0
        : 10;
  } else {
    vramAlloc = 0;
    ramAlloc = safeRam > 0 ? Math.min(100, Math.round((fileSizeVal / safeRam) * 100)) : 0;
  }

  return {
    vramPercent: vramAlloc,
    ramPercent: ramAlloc,
    cpuPercent: format.fileSizeGb > 16 ? 45 : format.fileSizeGb > 8 ? 25 : 12
  };
}

export function getRecommendedBackend(specs: SystemSpecs): BackendRecommendation {
  if (specs.os === "macos" && specs.cpuIsAppleSilicon) {
    return {
      name: "Ollama (Metal Accelerated)",
      description: "Optimal performance on Apple Silicon. Metal leverages unified memory bandwidth seamlessly."
    };
  }
  if (specs.gpuClass === "nvidia") {
    return {
      name: "Ollama (CUDA Accelerated)",
      description: "CUDA cores provide maximum parallel execution capability for GGUF/exl2 models."
    };
  }
  if (specs.gpuClass === "amd" && specs.os === "linux") {
    return {
      name: "Ollama with ROCm Support",
      description: "Native ROCm driver provides near-native execution throughput for Radeon cards on Linux."
    };
  }
  return {
    name: "llama.cpp (CPU GGUF Fallback)",
    description: "Uses AVX2 vector optimizations to pipe computations across standard processor threads securely."
  };
}
