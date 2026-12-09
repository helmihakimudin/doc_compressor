import React from 'react';
import { ShieldAlert, Trash2 } from 'lucide-react';
import type { HistoryEntry } from '../types/compressor';
import { formatBytes, formatSavingsPercent, formatTimestamp, getCategoryLabel } from '../utils/format';

interface HistoryViewProps {
  entries: HistoryEntry[];
  saveHistoryEnabled: boolean;
  onToggleSaveHistory: (enabled: boolean) => void;
  onClearHistory: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  entries,
  saveHistoryEnabled,
  onToggleSaveHistory,
  onClearHistory,
}) => {
  const totalOriginal = entries.reduce((acc, e) => acc + e.originalSize, 0);
  const totalSaved = entries.reduce((acc, e) => acc + e.savedBytes, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Local Compression Log
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Stores only filenames and byte-savings statistics in this browser&apos;s local storage. File contents are never persisted.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={saveHistoryEnabled}
              onChange={(e) => onToggleSaveHistory(e.target.checked)}
              className="rounded border-slate-300 accent-blue-600"
            />
            Keep log on this device
          </label>

          {entries.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear All Logs
            </button>
          )}
        </div>
      </div>

      {!saveHistoryEnabled && (
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
          <ShieldAlert className="mt-0.5 h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
          <p>
            Strict Privacy Mode active: local logging is disabled. No filenames or statistics are retained after you close this tab.
          </p>
        </div>
      )}

      {entries.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-800">No compression entries yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Files you compress while local logging is enabled will appear summarized here.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-3 text-xs text-slate-600">
            <span>{entries.length} recorded files</span>
            <span className="font-mono tabular-nums">
              Total saved: <strong className="text-emerald-700">{formatBytes(totalSaved)}</strong> out of {formatBytes(totalOriginal)}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-500">
                  <th className="px-4 py-2.5">Filename</th>
                  <th className="px-4 py-2.5 text-right">Original</th>
                  <th className="px-4 py-2.5 text-right">Compressed</th>
                  <th className="px-4 py-2.5 text-right">Saved</th>
                  <th className="px-4 py-2.5 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{entry.filename}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {getCategoryLabel(entry.category)} · {entry.methodSummary}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {formatBytes(entry.originalSize)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                      {formatBytes(entry.compressedSize)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                      {formatSavingsPercent(entry.originalSize, entry.compressedSize)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-500 whitespace-nowrap">
                      {formatTimestamp(entry.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
