import { Activity, Moon, Sun } from "lucide-react";

interface HeaderProps {
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onOpenAnalytics: () => void;
}

export function Header({ theme, onToggleTheme, onOpenAnalytics }: HeaderProps) {
  return (
    <header
      className={`flex flex-col sm:flex-row justify-between items-start sm:items-center ${
        theme === "dark"
          ? "bg-[#1e293b] border-slate-700 text-slate-100"
          : "bg-white border-slate-200 text-slate-900 shadow-sm"
      } p-3 sm:p-4 rounded-b-lg border-b shadow-xl gap-3 sm:gap-4 md:gap-0 transition-colors duration-300`}
    >
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 sm:w-10 sm:h-10 bg-indigo-600 rounded flex items-center justify-center font-bold text-sm sm:text-base tracking-tight text-white shadow-inner select-none">
          LHC
        </div>
        <div>
          <h1 className="text-base sm:text-lg font-bold leading-none tracking-tight flex items-center gap-1.5">
            LLM Host Checker
            <span className="text-[10px] bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-mono tracking-normal px-2 py-0.5 rounded-full border border-indigo-500/30">
              PRO v2.4.0
            </span>
          </h1>
          <p
            className={`text-[11px] sm:text-xs ${
              theme === "dark" ? "text-slate-400" : "text-slate-600"
            } mt-1 sm:mt-0.5`}
          >
            Local LLM Compatibility &amp; Hardware Optimization Engine
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
        <button
          type="button"
          onClick={onOpenAnalytics}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all cursor-pointer font-mono text-xs shadow-sm ${
            theme === "dark"
              ? "bg-slate-800 text-indigo-300 border-indigo-500/30 hover:bg-indigo-900/40"
              : "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100"
          }`}
          title="View Server Rate Limiting & Request Analytics"
        >
          <Activity className="w-4 h-4 text-indigo-500" />
          <span>API Analytics</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all cursor-pointer font-mono text-xs shadow-sm ${
            theme === "dark"
              ? "bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700"
              : "bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200"
          }`}
          title={
            theme === "dark"
              ? "Switch to Pristine Light Mode"
              : "Switch to Rich Dark Luxury Canvas"
          }
        >
          {theme === "dark" ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" />
              <span>Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-indigo-600" />
              <span>Dark Mode</span>
            </>
          )}
        </button>

        <div
          className={`text-left sm:text-right ${
            theme === "dark"
              ? "bg-slate-800/40 border-slate-700/60"
              : "bg-slate-100 border-slate-200"
          } border rounded-lg px-3 py-1 sm:px-3.5 sm:py-1.5 shadow-inner w-auto`}
        >
          <span className="text-[9px] uppercase text-slate-500 font-extrabold tracking-widest block leading-none">
            System Status
          </span>
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5 mt-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
            Inference Ready
          </span>
        </div>
      </div>
    </header>
  );
}
