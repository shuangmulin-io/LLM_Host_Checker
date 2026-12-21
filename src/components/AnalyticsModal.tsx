import { useEffect, useRef } from "react";
import { AnalyticsData } from "../types";

interface AnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  analyticsData: AnalyticsData | null;
  analyticsLoading: boolean;
  analyticsAdminToken: string;
  onAdminTokenChange: (value: string) => void;
  analyticsActionMsg: string;
  onExportCsv: () => void;
  onReset: () => void;
  onRefreshAnalytics: () => void;
  theme: "dark" | "light";
}

export function AnalyticsModal({
  isOpen,
  onClose,
  analyticsData,
  analyticsLoading,
  analyticsAdminToken,
  onAdminTokenChange,
  analyticsActionMsg,
  onExportCsv,
  onReset,
  onRefreshAnalytics,
  theme
}: AnalyticsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };

    dialog.addEventListener("close", handleClose);

    // Fallback light-dismiss for browsers without native <dialog closedby> (e.g. Safari)
    let cleanupFallback: (() => void) | undefined;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e) && dialog.open) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
      cleanupFallback = () => {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      cleanupFallback?.();
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="analytics-dialog-title"
      {...({ closedby: "any" } as Record<string, string>)}
      className="m-auto w-[calc(100%-2rem)] max-w-3xl max-h-[90vh] p-0 bg-transparent border-0 open:flex flex-col overflow-visible animate-fade-in"
    >
      <div
        className={`w-full rounded-xl border ${
          theme === "dark"
            ? "bg-[#1e293b] border-slate-700 text-slate-100 shadow-2xl"
            : "bg-white border-slate-200 text-slate-900 shadow-xl"
        } flex flex-col max-h-[90vh] overflow-hidden`}
      >
        {/* Modal Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-700/50 flex items-center justify-between bg-indigo-50 dark:bg-indigo-600/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold">
              📊
            </div>
            <div>
              <h1 id="analytics-dialog-title" className="text-base font-bold flex items-center gap-2">
                Server-Side Rate Limiting &amp; Request Analytics
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Track API call frequency, active endpoints, and rate limits
              </p>
            </div>
          </div>
          <button
            type="button"
            autoFocus
            onClick={() => dialogRef.current?.close()}
            className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer transition-colors font-mono text-sm"
            aria-label="Close analytics modal"
          >
            ✕ Close
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-xs">
          {analyticsLoading && !analyticsData ? (
            <div className="py-12 text-center text-slate-500 dark:text-slate-400 font-mono animate-pulse">
              Loading live server metrics...
            </div>
          ) : analyticsData ? (
            <>
              {/* Top Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-lg bg-indigo-50/70 dark:bg-slate-950/40 border border-indigo-200 dark:border-indigo-500/25 flex flex-col gap-1">
                  <span className="text-[10px] font-mono text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Total API Calls
                  </span>
                  <span className="text-2xl font-bold font-mono text-indigo-700 dark:text-indigo-400">
                    {analyticsData.totalRequests}
                  </span>
                  <span className="text-[10px] text-slate-500">Processed securely on server</span>
                </div>

                <div className="p-3.5 rounded-lg bg-emerald-50/70 dark:bg-slate-950/40 border border-emerald-200 dark:border-emerald-500/25 flex flex-col gap-1">
                  <span className="text-[10px] font-mono text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Tracked Endpoints
                  </span>
                  <span className="text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-400">
                    {Object.keys(analyticsData.requestsByEndpoint || {}).length}
                  </span>
                  <span className="text-[10px] text-slate-500">Active API routes monitored</span>
                </div>

                <div className="p-3.5 rounded-lg bg-amber-50/70 dark:bg-slate-950/40 border border-amber-200 dark:border-amber-500/25 flex flex-col gap-1">
                  <span className="text-[10px] font-mono text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Rate Limit Policy
                  </span>
                  <span className="text-xl font-bold font-mono text-amber-700 dark:text-amber-400">
                    {analyticsData.rateLimitMax} req / min
                  </span>
                  <span className="text-[10px] text-slate-500">Anti-abuse bucket enforced</span>
                </div>
              </div>

              {/* Endpoints Breakdown */}
              <div className="space-y-2">
                <h2 className="font-bold text-slate-700 dark:text-slate-300 font-mono text-xs uppercase tracking-wider">
                  Requests by Endpoint
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Object.entries(analyticsData.requestsByEndpoint || {}).map(([ep, count]) => (
                    <div
                      key={ep}
                      className="p-2.5 rounded bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between font-mono"
                    >
                      <span className="text-indigo-700 dark:text-indigo-300 truncate">{ep}</span>
                      <span className="bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-200 px-2 py-0.5 rounded text-[11px] font-bold">
                        {count} calls
                      </span>
                    </div>
                  ))}
                  {Object.keys(analyticsData.requestsByEndpoint || {}).length === 0 && (
                    <div className="text-slate-500 italic p-2">No API requests recorded yet.</div>
                  )}
                </div>
              </div>

              {/* Recent Request Logs */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-slate-700 dark:text-slate-300 font-mono text-xs uppercase tracking-wider">
                    Recent Request Audit Log
                  </h2>
                  {analyticsData.adminActionsEnabled === false ? (
                    <span className="text-[10px] font-mono text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 px-2 py-0.5 rounded">
                      Read-only in production
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3">
                      {analyticsData.requiresAdminToken && (
                        <>
                          <input
                            type="password"
                            aria-label="Analytics admin token"
                            value={analyticsAdminToken}
                            onChange={(e) => onAdminTokenChange(e.target.value)}
                            placeholder="Admin token"
                            className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-0.5 text-[10px] font-mono text-slate-900 dark:text-slate-200 focus:outline-none focus:border-indigo-500 w-32"
                          />
                          <button
                            type="button"
                            onClick={onRefreshAnalytics}
                            className="text-[10px] text-emerald-700 dark:text-emerald-400 hover:text-emerald-500 dark:hover:text-emerald-300 font-mono underline cursor-pointer"
                          >
                            Unlock
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={onExportCsv}
                        className="text-[10px] text-indigo-700 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 font-mono underline cursor-pointer"
                      >
                        Export CSV
                      </button>
                      <button
                        type="button"
                        onClick={onReset}
                        className="text-[10px] text-rose-700 dark:text-rose-400 hover:text-rose-500 dark:hover:text-rose-300 font-mono underline cursor-pointer"
                      >
                        Reset Analytics
                      </button>
                    </div>
                  )}
                </div>

                {analyticsActionMsg && (
                  <p className="text-[10px] font-mono text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/25 rounded px-2.5 py-1">
                    {analyticsActionMsg}
                  </p>
                )}

                {analyticsData.isEphemeralStorage && (
                  <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    Note: Serverless analytics uses ephemeral temp storage and may reset between cold starts.
                  </p>
                )}

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950/75 max-h-[220px] overflow-y-auto">
                  <table className="w-full text-left font-mono text-[11px]">
                    <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 uppercase text-[9px] border-b border-slate-200 dark:border-slate-800 sticky top-0">
                      <tr>
                        <th scope="col" className="p-2.5">Time</th>
                        <th scope="col" className="p-2.5">Endpoint</th>
                        <th scope="col" className="p-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {analyticsData.requestLogs.map((log) => (
                        <tr
                          key={log.id}
                          className="hover:bg-slate-100 dark:hover:bg-slate-900/50 transition-colors"
                        >
                          <td className="p-2.5 text-slate-600 dark:text-slate-400">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </td>
                          <td className="p-2.5 text-indigo-700 dark:text-indigo-300">
                            {log.endpoint}
                          </td>
                          <td className="p-2.5">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                log.status === 200
                                  ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30"
                                  : "bg-rose-500/20 text-rose-700 dark:text-rose-400 border border-rose-500/30"
                              }`}
                            >
                              {log.status}{" "}
                              {log.status === 429
                                ? "Rate Limited"
                                : log.status === 200
                                ? "OK"
                                : "Error"}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {analyticsData.requestLogs.length === 0 && (
                        <tr>
                          <td colSpan={3} className="p-6 text-center text-slate-500 italic">
                            {analyticsData.logsRestricted
                              ? "Detailed request logs require an admin token in production."
                              : "No request audit logs found."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-rose-600 dark:text-rose-400 font-mono">
              Failed to load analytics metrics from server.
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="px-4 py-1.5 rounded bg-indigo-600 text-white font-mono text-xs hover:bg-indigo-500 cursor-pointer transition-colors"
          >
            Close Analytics
          </button>
        </div>
      </div>
    </dialog>
  );
}
