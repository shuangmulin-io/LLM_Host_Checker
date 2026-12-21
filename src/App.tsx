import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import {
  AnalyticsData,
  AnalyzedCustomModel,
  GPUSpec,
  HardwarePreset,
  ModelDef,
  ModelFormat,
  SpecsFormState,
  SystemSpecs
} from "./types";
import { MODELS_DATABASE } from "./data/models";
import { detectSystemSpecs, evaluateModelCompatibility } from "./utils/hardware_detector";
import {
  calculateLLMHostScore,
  getFitStatusDetails,
  getRecommendedBackend,
  getResourceProjections,
  inferGpuClassFromName
} from "./utils/fit_helpers";
import { Header } from "./components/Header";
import { AnalyticsModal } from "./components/AnalyticsModal";
import { HardwareSpecsPanel } from "./components/HardwareSpecsPanel";
import { CustomModelChecker } from "./components/CustomModelChecker";
import { CompatibilityMatrix } from "./components/CompatibilityMatrix";
import { SelectedModelReport } from "./components/SelectedModelReport";
import { LocalAiQuickGuide } from "./components/LocalAiQuickGuide";

export default function App() {
  // Theme state
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    try {
      const saved = localStorage.getItem("llm_host_checker_theme");
      return saved === "light" || saved === "dark" ? saved : "dark";
    } catch {
      return "dark";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("llm_host_checker_theme", theme);
    } catch {
      // Ignore storage errors (e.g. private browsing restrictions)
    }
    document.documentElement.classList.toggle("dark", theme === "dark");
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute("content", theme);
    }
  }, [theme]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "llm_host_checker_theme" && (e.newValue === "light" || e.newValue === "dark")) {
        setTheme(e.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Server Analytics state
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsAdminToken, setAnalyticsAdminToken] = useState("");
  const analyticsAdminTokenRef = useRef("");
  const [analyticsActionMsg, setAnalyticsActionMsg] = useState("");

  useEffect(() => {
    analyticsAdminTokenRef.current = analyticsAdminToken;
  }, [analyticsAdminToken]);

  const getAnalyticsAuthHeaders = (): HeadersInit => {
    const token = analyticsAdminTokenRef.current.trim();
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const fetchAnalytics = useCallback(async () => {
    try {
      setAnalyticsLoading(true);
      const token = analyticsAdminTokenRef.current.trim();
      const res = await fetch("/api/analytics", {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data: AnalyticsData = await res.json();
        setAnalyticsData(data);
      }
    } catch (e) {
      console.error("Failed to fetch analytics", e);
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  const handleResetAnalytics = async () => {
    setAnalyticsActionMsg("");
    try {
      const res = await fetch("/api/analytics/reset", {
        method: "POST",
        headers: getAnalyticsAuthHeaders()
      });
      if (res.ok) {
        setAnalyticsActionMsg("Analytics reset (rate limits preserved).");
        fetchAnalytics();
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setAnalyticsActionMsg(err.error || `Reset failed (${res.status}).`);
      }
    } catch (e) {
      console.error("Failed to reset analytics", e);
      setAnalyticsActionMsg("Failed to reset analytics.");
    }
  };

  const handleExportAnalyticsCSV = async () => {
    setAnalyticsActionMsg("");
    try {
      const res = await fetch("/api/analytics/export", {
        headers: getAnalyticsAuthHeaders()
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setAnalyticsActionMsg(err.error || `Export failed (${res.status}).`);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "api-audit-logs.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Failed to export analytics CSV", e);
      setAnalyticsActionMsg("Failed to export analytics CSV.");
    }
  };

  const handleCloseAnalytics = useCallback(() => {
    setShowAnalyticsModal(false);
  }, []);

  useEffect(() => {
    if (!showAnalyticsModal) return;
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 5000);
    return () => clearInterval(interval);
  }, [showAnalyticsModal, fetchAnalytics]);

  // 1. Core Hardware Specifications State
  const [specs, setSpecs] = useState<SystemSpecs>({
    os: "windows",
    cpu: "Detecting CPU...",
    cpuClass: "medium",
    cpuIsAppleSilicon: false,
    cpuCores: 8,
    ram: 16,
    gpu: "Detecting Graphic Card...",
    vram: 4,
    gpuClass: "integrated",
    gpus: []
  });

  const [formSpecs, setFormSpecs] = useState<SpecsFormState>({
    os: "windows",
    cpu: "",
    cpuClass: "medium",
    cpuIsAppleSilicon: false,
    cpuCores: 8,
    ram: "",
    gpu: "",
    vram: "",
    gpuClass: "nvidia",
    gpus: []
  });

  const [hasSecondaryGpu, setHasSecondaryGpu] = useState(false);
  const [isEditingSpecs, setIsEditingSpecs] = useState(true);
  const [specsFormError, setSpecsFormError] = useState("");
  const [hasConfirmedSpecs, setHasConfirmedSpecs] = useState(false);

  // 2. Selection & Filter states
  const [modelsList, setModelsList] = useState<ModelDef[]>(MODELS_DATABASE);
  const [isLoadingLiveModels, setIsLoadingLiveModels] = useState(true);
  const [catalogSource, setCatalogSource] = useState<"hf_top_100" | "offline_curated">("hf_top_100");
  const [lastCacheUpdateAt, setLastCacheUpdateAt] = useState("");

  const [selectedModel, setSelectedModel] = useState<ModelDef>(MODELS_DATABASE[0]);
  const [selectedFormat, setSelectedFormat] = useState<ModelFormat>(MODELS_DATABASE[0].formats[0]);
  const hasUserSelectedModelRef = useRef(false);
  const [copiedCommand, setCopiedCommand] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [useCaseFilter, setUseCaseFilter] = useState("All");
  const [fitFilter, setFitFilter] = useState("All");
  const [sortBy, setSortBy] = useState<"date" | "name" | "speed" | "size">("date");

  // Custom User-Inputted Models State
  const [customModels, setCustomModels] = useState<ModelDef[]>([]);
  const [customModelInput, setCustomModelInput] = useState("");
  const [isAnalyzingCustom, setIsAnalyzingCustom] = useState(false);
  const [customFormError, setCustomFormError] = useState("");
  const [customPinSuccess, setCustomPinSuccess] = useState(false);
  const [analyzedResult, setAnalyzedResult] = useState<AnalyzedCustomModel | null>(null);

  const handleAutoDetect = () => {
    const detected = detectSystemSpecs();
    const os = detected.os || "windows";
    const finalSpecs: SystemSpecs = {
      os,
      cpu: detected.cpu || "Unknown Processor Model",
      cpuClass: detected.cpuClass || "medium",
      cpuIsAppleSilicon: detected.cpuIsAppleSilicon || false,
      cpuCores: detected.cpuCores || 8,
      ram: detected.ram || 16,
      gpu: detected.gpu || "Integrated Graphic Adapter",
      vram: detected.vram || 4,
      gpuClass: detected.gpuClass || "integrated",
      gpus: detected.gpus || []
    };

    setSpecs(finalSpecs);
    setFormSpecs({
      os,
      cpu: "",
      cpuClass: "medium",
      cpuIsAppleSilicon: false,
      cpuCores: 8,
      ram: "",
      gpu: "",
      vram: "",
      gpuClass: "nvidia",
      gpus: []
    });
    setHasSecondaryGpu(false);
  };

  const handleOpenSpecsEditor = () => {
    setFormSpecs(specs);
    setHasSecondaryGpu(Boolean(specs.gpus && specs.gpus.length > 1));
    setSpecsFormError("");
    setIsEditingSpecs(true);
  };

  const handleApplyPreset = (preset: HardwarePreset) => {
    setSpecs(preset.specs);
    setFormSpecs(preset.specs);
    setHasSecondaryGpu(Boolean(preset.specs.gpus && preset.specs.gpus.length > 1));
    setSpecsFormError("");
    setHasConfirmedSpecs(true);
    setIsEditingSpecs(false);
  };

  const handleApplyComputedSpecs = () => {
    const parsedRam = Number(formSpecs.ram);
    if (
      String(formSpecs.ram).trim() === "" ||
      !Number.isFinite(parsedRam) ||
      parsedRam < 2 ||
      parsedRam > 2048
    ) {
      setSpecsFormError(
        "Please enter your System Memory (RAM) between 2 GB and 2048 GB before computing compatibility."
      );
      return;
    }

    const inferredGpuClass = inferGpuClassFromName(
      formSpecs.gpu || "",
      formSpecs.os,
      formSpecs.gpuClass || "integrated"
    );
    const isApple = inferredGpuClass === "apple_unified";

    let primaryVram = Math.round(parsedRam * 0.75);
    if (!isApple) {
      const parsedVram = Number(formSpecs.vram);
      if (
        String(formSpecs.vram).trim() === "" ||
        !Number.isFinite(parsedVram) ||
        parsedVram < 0 ||
        parsedVram > 512
      ) {
        setSpecsFormError(
          "Please enter your GPU VRAM (0–512 GB). For integrated graphics, enter shared memory such as 2 or 4 GB."
        );
        return;
      }
      primaryVram = parsedVram;
    }

    const primaryGpuObj: GPUSpec = {
      name:
        formSpecs.gpu ||
        (inferredGpuClass === "apple_unified"
          ? "Apple Silicon Unified GPU"
          : inferredGpuClass === "nvidia"
          ? "NVIDIA GeForce GPU"
          : inferredGpuClass === "amd"
          ? "AMD Radeon GPU"
          : inferredGpuClass === "intel_arc"
          ? "Intel Arc GPU"
          : "Integrated Graphics Adapter"),
      vram: primaryVram,
      gpuClass: inferredGpuClass,
      isActive: true,
      isTarget: true,
      type: isApple ? "unified" : inferredGpuClass === "integrated" ? "integrated" : "discrete"
    };

    const finalGpus: GPUSpec[] = [primaryGpuObj];

    if (hasSecondaryGpu && !isApple) {
      const existingCompanion = formSpecs.gpus?.find((g) => !g.isTarget);
      const rawCompanionVram = Number(existingCompanion?.vram);
      const safeCompanionVram =
        Number.isFinite(rawCompanionVram) && rawCompanionVram > 0 ? rawCompanionVram : 2;
      finalGpus.push({
        name: existingCompanion?.name || "Intel HD/Iris Xe Graphics (Integrated Companion)",
        vram: safeCompanionVram,
        gpuClass: existingCompanion?.gpuClass || "integrated",
        isActive: false,
        isTarget: false,
        type: "integrated"
      });
    }

    let estimatedCpuCores = 8;
    const cpuLower = (formSpecs.cpu || "").toLowerCase();
    if (isApple) {
      if (cpuLower.includes("ultra")) estimatedCpuCores = 24;
      else if (cpuLower.includes("max")) estimatedCpuCores = 16;
      else if (cpuLower.includes("pro")) estimatedCpuCores = 12;
      else estimatedCpuCores = 8;
    } else if (
      cpuLower.includes("threadripper") ||
      cpuLower.includes("epyc") ||
      cpuLower.includes("xeon")
    ) {
      estimatedCpuCores = 64;
    } else if (
      cpuLower.includes("ryzen 9") ||
      cpuLower.includes("i9-") ||
      cpuLower.includes("7950x") ||
      cpuLower.includes("7900x") ||
      cpuLower.includes("13900") ||
      cpuLower.includes("14900")
    ) {
      estimatedCpuCores = 32;
    } else if (
      cpuLower.includes("ryzen 7") ||
      cpuLower.includes("i7-") ||
      cpuLower.includes("13700") ||
      cpuLower.includes("14700") ||
      cpuLower.includes("12700") ||
      cpuLower.includes("5800x")
    ) {
      estimatedCpuCores = 16;
    } else if (
      cpuLower.includes("ryzen 5") ||
      cpuLower.includes("i5-") ||
      cpuLower.includes("13600") ||
      cpuLower.includes("14600") ||
      cpuLower.includes("12600") ||
      cpuLower.includes("5600x")
    ) {
      estimatedCpuCores = 12;
    } else if (
      cpuLower.includes("ryzen 3") ||
      cpuLower.includes("i3-") ||
      cpuLower.includes("celeron") ||
      cpuLower.includes("pentium")
    ) {
      estimatedCpuCores = 4;
    } else {
      estimatedCpuCores = formSpecs.cpuCores || 8;
    }

    let cpuClass: SystemSpecs["cpuClass"] = "medium";
    if (isApple) cpuClass = "apple_silicon";
    else if (estimatedCpuCores >= 32) cpuClass = "enthusiast";
    else if (estimatedCpuCores >= 16) cpuClass = "high";
    else if (estimatedCpuCores < 6) cpuClass = "low";

    const finalPayload: SystemSpecs = {
      os: formSpecs.os,
      cpu: formSpecs.cpu,
      ram: parsedRam,
      gpuClass: inferredGpuClass,
      cpuCores: estimatedCpuCores,
      cpuClass,
      cpuIsAppleSilicon: isApple,
      vram: primaryVram,
      gpu: primaryGpuObj.name,
      gpus: finalGpus
    };

    setSpecsFormError("");
    setHasConfirmedSpecs(true);
    setSpecs(finalPayload);
    setIsEditingSpecs(false);
  };

  // Initial browser probe + fetch live Hugging Face top models
  useEffect(() => {
    handleAutoDetect();

    let active = true;
    const fetchModels = async () => {
      try {
        setIsLoadingLiveModels(true);
        const res = await fetch("/api/top-models");
        if (!res.ok) throw new Error("Failed to load HF models");
        const data = (await res.json()) as {
          models?: ModelDef[];
          lastUpdated?: number;
        };
        if (active) {
          if (data && Array.isArray(data.models) && data.models.length > 0) {
            setModelsList(data.models);
            setLastCacheUpdateAt(
              data.lastUpdated ? new Date(data.lastUpdated).toLocaleDateString() : ""
            );
            if (!hasUserSelectedModelRef.current) {
              setSelectedModel(data.models[0]);
              if (data.models[0].formats.length > 0) {
                const q4 = data.models[0].formats.find((f) => f.quant === "Q4_K_M");
                setSelectedFormat(q4 || data.models[0].formats[0]);
              }
            }
          } else {
            setModelsList(MODELS_DATABASE);
            setCatalogSource("offline_curated");
          }
        }
      } catch (err) {
        console.error("Failed to load Hugging Face top models, defaulting to local list", err);
        if (active) {
          setModelsList(MODELS_DATABASE);
          setCatalogSource("offline_curated");
        }
      } finally {
        if (active) setIsLoadingLiveModels(false);
      }
    };
    fetchModels();
    return () => {
      active = false;
    };
  }, []);

  // Sync default format when selected model changes
  useEffect(() => {
    if (selectedModel && selectedModel.formats.length > 0) {
      const q4 = selectedModel.formats.find((f) => f.quant === "Q4_K_M");
      setSelectedFormat(q4 || selectedModel.formats[0]);
    }
  }, [selectedModel]);

  const getSimulatedQuantType = (bits: number): ModelFormat["quant"] => {
    if (bits === 8) return "Q8_0";
    if (bits >= 16) return "FP16";
    return "Q4_K_M";
  };

  const simulatedCustomFileSizeGb = analyzedResult
    ? parseFloat(((analyzedResult.parameterSize * analyzedResult.quantBits) / 8 + 0.5).toFixed(1))
    : 0;

  const simulatedCustomFormat: ModelFormat = {
    quant: getSimulatedQuantType(analyzedResult?.quantBits || 4),
    name: analyzedResult ? `${analyzedResult.quantBits}-bit Quantized` : "4-bit Quantized",
    fileSizeGb: simulatedCustomFileSizeGb,
    vramRequiredGb: parseFloat((simulatedCustomFileSizeGb + 1.8).toFixed(1)),
    ramRequiredGb: parseFloat((simulatedCustomFileSizeGb + 2.5).toFixed(1)),
    qualityScore: analyzedResult
      ? analyzedResult.quantBits === 8
        ? 98
        : analyzedResult.quantBits === 16
        ? 100
        : 90
      : 90
  };

  const simulatedCompatibilityResult = evaluateModelCompatibility(
    specs,
    "custom-simulation-id",
    analyzedResult?.name || "Custom Model",
    simulatedCustomFormat
  );

  const selectedCompatibilityResult = evaluateModelCompatibility(
    specs,
    selectedModel.id,
    selectedModel.name,
    selectedFormat
  );

  const handleAnalyzeCustomModel = async () => {
    setCustomFormError("");
    setAnalyzedResult(null);

    const trimInput = customModelInput.trim();
    if (!trimInput) {
      setCustomFormError("Please enter a model name first!");
      return;
    }

    setIsAnalyzingCustom(true);
    try {
      const res = await fetch("/api/analyze-model", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modelName: trimInput })
      });
      if (!res.ok) throw new Error("Analysis failed");
      const data = (await res.json()) as AnalyzedCustomModel;
      setAnalyzedResult(data);
    } catch (err) {
      console.error(err);
      setCustomFormError("Could not complete analysis. Please check your internet connection.");
    } finally {
      setIsAnalyzingCustom(false);
    }
  };

  const handlePinCustomModel = () => {
    if (!analyzedResult) return;

    const newModel: ModelDef = {
      id: `custom-${Date.now()}`,
      name: analyzedResult.name,
      creator: analyzedResult.creator,
      parameters: `${analyzedResult.parameterSize}B`,
      type: analyzedResult.useCase,
      description:
        analyzedResult.explanation ||
        `Custom model found on Hugging Face. Param size: ${analyzedResult.parameterSize}B.`,
      popularCommand:
        analyzedResult.popularCommand ||
        `ollama run ${
          analyzedResult.name
            .toLowerCase()
            .replace(/[^a-z0-9-]/g, "-")
            .replace(/^-+|-+$/g, "") || "custom-model"
        }`,
      ollamaName: analyzedResult.popularCommand
        ? analyzedResult.popularCommand.replace("ollama run ", "")
        : analyzedResult.name.toLowerCase(),
      useCase: analyzedResult.useCase,
      lastUpdated: new Date().toISOString().substring(0, 7),
      formats: [simulatedCustomFormat]
    };

    setCustomModels((prev) => [newModel, ...prev]);
    hasUserSelectedModelRef.current = true;
    setSelectedModel(newModel);
    setSelectedFormat(simulatedCustomFormat);
    setCustomModelInput("");
    setCustomPinSuccess(true);
    setTimeout(() => setCustomPinSuccess(false), 4000);
  };

  const handleChangeCatalogSource = useCallback(
    (source: "hf_top_100" | "offline_curated") => {
      setCatalogSource(source);
      const list = source === "hf_top_100" ? modelsList : MODELS_DATABASE;
      if (list.length > 0 && !list.some((m) => m.id === selectedModel.id)) {
        setSelectedModel(list[0]);
        const q4 = list[0].formats.find((f) => f.quant === "Q4_K_M");
        setSelectedFormat(q4 || list[0].formats[0]);
      }
    },
    [modelsList, selectedModel.id]
  );

  const handleSelectRow = useCallback((model: ModelDef, format: ModelFormat) => {
    hasUserSelectedModelRef.current = true;
    setSelectedModel(model);
    setSelectedFormat(format);
    setCopiedCommand(false);
  }, []);

  const handleClearFilters = useCallback(() => {
    setSearchQuery("");
    setUseCaseFilter("All");
    setFitFilter("All");
  }, []);

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(selectedModel.popularCommand);
      setCopiedCommand(true);
      setTimeout(() => setCopiedCommand(false), 2000);
    } catch {
      // Clipboard API may be blocked in non-secure contexts
    }
  };

  const baseEvaluated = useMemo(() => {
    const activeBaseModels = catalogSource === "hf_top_100" ? modelsList : MODELS_DATABASE;
    const allModelsSource = [...activeBaseModels, ...customModels];

    return allModelsSource.flatMap((m) => {
      const formattedDownloads =
        m.hfDownloads !== undefined ? m.hfDownloads.toLocaleString() : undefined;
      return m.formats.map((f) => {
        const result = evaluateModelCompatibility(specs, m.id, m.name, f);
        const fitDetails = getFitStatusDetails(result);
        return {
          model: m,
          format: f,
          result,
          fitLabel: fitDetails.label,
          fitDetails,
          formattedDownloads
        };
      });
    });
  }, [catalogSource, modelsList, customModels, specs]);

  const filteredModels = useMemo(() => {
    const query = deferredSearchQuery.toLowerCase().trim();
    return baseEvaluated
      .filter((item) => {
        const matchesSearch =
          query === "" ||
          item.model.name.toLowerCase().includes(query) ||
          item.model.creator.toLowerCase().includes(query) ||
          item.model.description.toLowerCase().includes(query) ||
          item.format.quant.toLowerCase().includes(query);

        const matchesUseCase = useCaseFilter === "All" || item.model.useCase === useCaseFilter;
        const matchesFit = fitFilter === "All" || item.fitLabel === fitFilter;

        return matchesSearch && matchesUseCase && matchesFit;
      })
      .sort((a, b) => {
        if (sortBy === "date") {
          const dateA = a.model.lastUpdated || "2000-01";
          const dateB = b.model.lastUpdated || "2000-01";
          return dateB.localeCompare(dateA);
        }
        if (sortBy === "name") return a.model.name.localeCompare(b.model.name);
        if (sortBy === "speed") return b.result.estimatedTps - a.result.estimatedTps;
        if (sortBy === "size") return a.format.fileSizeGb - b.format.fileSizeGb;
        return 0;
      });
  }, [baseEvaluated, deferredSearchQuery, useCaseFilter, fitFilter, sortBy]);

  const llmHostScore = calculateLLMHostScore(specs);
  const projections = getResourceProjections(specs, selectedFormat);
  const backendInfo = getRecommendedBackend(specs);
  const customFitDetails = getFitStatusDetails(simulatedCompatibilityResult);

  return (
    <div
      className={`min-h-screen app-bg flex flex-col font-sans antialiased transition-colors duration-300 ${
        theme === "dark" ? "dark" : ""
      }`}
      id="main-view"
    >
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
        onOpenAnalytics={() => setShowAnalyticsModal(true)}
      />

      <AnalyticsModal
        isOpen={showAnalyticsModal}
        onClose={handleCloseAnalytics}
        analyticsData={analyticsData}
        analyticsLoading={analyticsLoading}
        analyticsAdminToken={analyticsAdminToken}
        onAdminTokenChange={setAnalyticsAdminToken}
        analyticsActionMsg={analyticsActionMsg}
        onExportCsv={handleExportAnalyticsCSV}
        onReset={handleResetAnalytics}
        onRefreshAnalytics={fetchAnalytics}
        theme={theme}
      />

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 p-2 sm:p-4 overflow-x-hidden">
        <aside className="lg:col-span-4 flex flex-col gap-4">
          <HardwareSpecsPanel
            specs={specs}
            formSpecs={formSpecs}
            setFormSpecs={setFormSpecs}
            hasSecondaryGpu={hasSecondaryGpu}
            setHasSecondaryGpu={setHasSecondaryGpu}
            isEditingSpecs={isEditingSpecs}
            onCancelEdit={() => {
              setSpecsFormError("");
              setIsEditingSpecs(false);
            }}
            onOpenEdit={handleOpenSpecsEditor}
            onApplyPreset={handleApplyPreset}
            onApplySpecs={handleApplyComputedSpecs}
            specsFormError={specsFormError}
            onClearError={() => setSpecsFormError("")}
            hasConfirmedSpecs={hasConfirmedSpecs}
            llmHostScore={llmHostScore}
          />

          <CustomModelChecker
            customModelInput={customModelInput}
            onInputChange={(val) => {
              setCustomModelInput(val);
              if (customFormError) setCustomFormError("");
            }}
            onAnalyze={handleAnalyzeCustomModel}
            isAnalyzing={isAnalyzingCustom}
            error={customFormError}
            analyzedResult={analyzedResult}
            simulatedFileSizeGb={simulatedCustomFileSizeGb}
            simulatedResult={simulatedCompatibilityResult}
            customFitDetails={customFitDetails}
            onPinModel={handlePinCustomModel}
            pinSuccess={customPinSuccess}
          />
        </aside>

        <main className="lg:col-span-8 flex flex-col gap-4">
          <CompatibilityMatrix
            isLoadingLiveModels={isLoadingLiveModels}
            catalogSource={catalogSource}
            onChangeCatalogSource={handleChangeCatalogSource}
            curatedCount={MODELS_DATABASE.length}
            lastCacheUpdateAt={lastCacheUpdateAt}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            useCaseFilter={useCaseFilter}
            onUseCaseChange={setUseCaseFilter}
            fitFilter={fitFilter}
            onFitChange={setFitFilter}
            sortBy={sortBy}
            onSortChange={setSortBy}
            filteredModels={filteredModels}
            selectedModelId={selectedModel.id}
            selectedFormatQuant={selectedFormat.quant}
            onSelectRow={handleSelectRow}
            onClearFilters={handleClearFilters}
          />

          <SelectedModelReport
            selectedModel={selectedModel}
            selectedFormat={selectedFormat}
            result={selectedCompatibilityResult}
            backendInfo={backendInfo}
            projections={projections}
            copiedCommand={copiedCommand}
            onCopyCommand={handleCopyCommand}
          />

          <LocalAiQuickGuide specs={specs} />
        </main>
      </div>

      <footer className="mt-auto bg-white dark:bg-[#0f172a] text-center p-4 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-500 transition-colors duration-300">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
          <span>
            LLM Host Checker Local Deploy Sandbox v2.4.0 • Built with High-Density optimization metrics
          </span>
          <span className="flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
            100% Free Local Hardware Math • Powered by Hugging Face Model Hub
          </span>
        </div>
      </footer>
    </div>
  );
}
