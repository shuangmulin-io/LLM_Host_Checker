import { BookOpen, ChevronRight } from "lucide-react";
import { SystemSpecs } from "../types";

interface LocalAiQuickGuideProps {
  specs: SystemSpecs;
}

export function LocalAiQuickGuide({ specs }: LocalAiQuickGuideProps) {
  return (
    <div
      className="glass rounded-lg border border-indigo-200 dark:border-indigo-500/20 p-4 sm:p-5 flex flex-col gap-3"
      id="local-ai-quick-guide"
    >
      <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-200 dark:border-slate-700/80 pb-2.5">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
            Local AI Quick Guide
          </h3>
        </div>
        <span className="text-[10px] text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/25 font-mono font-semibold">
          100% Free • No API Key
        </span>
      </div>

      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
        New to running AI on your own computer? Expand any topic below — everything here is built-in and requires zero accounts, API keys, or downloads.
      </p>

      <div className="space-y-2 text-xs">
        <details
          open
          className="group rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/40 p-3"
        >
          <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer font-semibold text-slate-800 dark:text-slate-200 select-none flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 transition-transform duration-200 group-open:rotate-90 shrink-0" />
              <span>🧠 What is VRAM vs. System RAM?</span>
            </span>
            <span className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 shrink-0">
              Your PC: {specs.vram} GB / {specs.ram} GB
            </span>
          </summary>
          <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pl-5">
            Think of <strong>VRAM (Graphics Memory)</strong> as your kitchen table — if the AI model fits entirely on it (
            {specs.gpuClass === "apple_unified" ? "Apple Unified Memory" : `${specs.vram} GB VRAM`}
            ), answers feel instant. <strong>System RAM ({specs.ram} GB)</strong> is the nearby pantry: when a model is too big for VRAM, parts spill into RAM. It still works, just noticeably slower.
          </p>
        </details>

        <details className="group rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/40 p-3">
          <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer font-semibold text-slate-800 dark:text-slate-200 select-none flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 transition-transform duration-200 group-open:rotate-90 shrink-0" />
              <span>📦 What do Q4_K_M, Q8_0, and FP16 mean?</span>
            </span>
          </summary>
          <ul className="mt-2 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed list-disc list-inside space-y-1 pl-5">
            <li>
              <strong>Q4_K_M (4-bit):</strong> Best everyday choice — shrinks file size by ~70% while keeping nearly all intelligence.
            </li>
            <li>
              <strong>Q8_0 (8-bit):</strong> Larger download and higher memory use, slightly sharper for nuanced writing or coding.
            </li>
            <li>
              <strong>FP16 (16-bit):</strong> Original full precision — huge files meant mostly for high-VRAM workstations or servers.
            </li>
          </ul>
        </details>

        <details className="group rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/40 p-3">
          <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer font-semibold text-slate-800 dark:text-slate-200 select-none flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 transition-transform duration-200 group-open:rotate-90 shrink-0" />
              <span>🚀 How do I actually run a model at home? (3 simple steps)</span>
            </span>
          </summary>
          <ol className="mt-2 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed list-decimal list-inside space-y-1 pl-5">
            <li>
              Install a free local runner like <strong>Ollama</strong> (terminal/background) or{" "}
              <strong>LM Studio</strong> (easy visual app).
            </li>
            <li>
              Pick a <strong>Perfect</strong> or <strong>Good</strong> model from the table above and copy the{" "}
              <strong>Quick Local Run Command</strong>.
            </li>
            <li>
              Paste it into your terminal — once downloaded, the AI runs privately offline with zero subscription fees.
            </li>
          </ol>
        </details>

        <details className="group rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/40 p-3">
          <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer font-semibold text-slate-800 dark:text-slate-200 select-none flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 transition-transform duration-200 group-open:rotate-90 shrink-0" />
              <span>⚡ What should I upgrade first for faster local AI?</span>
            </span>
          </summary>
          <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pl-5">
            {specs.gpuClass === "apple_unified"
              ? specs.ram < 16
                ? `On Apple Silicon (${specs.ram} GB unified memory), upgrading to a Mac with 16–32 GB+ unified memory gives the biggest jump because the CPU and GPU share that same pool.`
                : `Your Mac's ${specs.ram} GB unified memory is already well-suited for local AI! You can comfortably run 7B–14B (or larger) Q4_K_M models natively via Metal.`
              : specs.vram < 8
              ? `With ${specs.vram} GB VRAM, a dedicated GPU with 12–16 GB+ VRAM is the single biggest speed upgrade — it keeps popular 7B–14B models running 100% on the graphics card.`
              : specs.ram < 16
              ? `Your GPU VRAM (${specs.vram} GB) is solid, so upgrading System RAM from ${specs.ram} GB to 32 GB helps when loading larger hybrid models smoothly.`
              : `Your setup (${specs.vram} GB VRAM / ${specs.ram} GB RAM) is already strong for local AI! Try 4-bit Q4_K_M versions of 8B–14B+ models for the best speed-to-quality balance.`}
          </p>
        </details>
      </div>
    </div>
  );
}
