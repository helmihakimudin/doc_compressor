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
            Catatan Kompresi Lokal
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Hanya mencatat statistik nama file dan penghematan di penyimpanan browser perangkat ini. Isi file tidak pernah disimpan.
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
            Simpan catatan di perangkat ini
          </label>

          {entries.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Hapus Semua Catatan
            </button>
          )}
        </div>
      </div>

      {!saveHistoryEnabled && (
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
          <ShieldAlert className="mt-0.5 h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
          <p>
            Mode Rahasia Penuh aktif: pencatatan riwayat dinonaktifkan. Tidak ada nama file maupun statistik yang disimpan setelah tab ditutup.
          </p>
        </div>
      )}

      {entries.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-800">Belum ada catatan kompresi</p>
          <p className="mt-1 text-xs text-slate-500">
            File yang Anda kompres saat pencatatan aktif akan muncul ringkasannya di sini.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-3 text-xs text-slate-600">
            <span>{entries.length} berkas tercatat</span>
            <span className="font-mono tabular-nums">
              Total dihemat: <strong className="text-emerald-700">{formatBytes(totalSaved)}</strong> dari {formatBytes(totalOriginal)}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-500">
                  <th className="px-4 py-2.5">Nama Berkas</th>
                  <th className="px-4 py-2.5 text-right">Awal</th>
                  <th className="px-4 py-2.5 text-right">Akhir</th>
                  <th className="px-4 py-2.5 text-right">Hemat</th>
                  <th className="px-4 py-2.5 text-right">Waktu</th>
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
