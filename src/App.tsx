import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  CompressionSettings,
  HistoryEntry,
  QueuedFile,
} from './types/compressor';
import {
  detectFileCategory,
  formatBytes,
  formatSavingsPercent,
  getExtension,
  PRESET_SETTINGS,
} from './utils/format';
import { compressQueuedFile } from './engines/compressDispatcher';
import { createBatchZip } from './engines/officeAndArchiveCompressor';
import { FileQueueTable } from './components/FileQueueTable';
import { SettingsSidebar } from './components/SettingsSidebar';
import { PreviewCompareModal } from './components/PreviewCompareModal';
import { HistoryView } from './components/HistoryView';
import { OfflineGuideView } from './components/OfflineGuideView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineBanner } from './components/OfflineBanner';
import { usePWAInstall } from './hooks/usePWAInstall';

type ActiveTab = 'compressor' | 'history' | 'guide';

const HISTORY_STORAGE_KEY = 'ringkaslokal_history_v1';
const HISTORY_PREF_KEY = 'ringkaslokal_save_history_v1';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('compressor');
  const [settings, setSettings] = useState<CompressionSettings>({
    preset: 'lossless-visual',
    ...PRESET_SETTINGS['lossless-visual'],
  });
  const [files, setFiles] = useState<QueuedFile[]>([]);
  const [isProcessingAll, setIsProcessingAll] = useState(false);
  const [previewItemId, setPreviewItemId] = useState<string | null>(null);

  const [saveHistoryEnabled, setSaveHistoryEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_PREF_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
    } catch {
      return [];
    }
  });

  const { isInstallable, isInstalled, isIOS } = usePWAInstall();
  const headerFileInputRef = useRef<HTMLInputElement | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const filesRef = useRef(files);
  filesRef.current = files;

  // Persist history preference and entries locally when enabled
  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_PREF_KEY, String(saveHistoryEnabled));
      if (!saveHistoryEnabled) {
        localStorage.removeItem(HISTORY_STORAGE_KEY);
      } else {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 100)));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [history, saveHistoryEnabled]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      filesRef.current.forEach((item) => {
        if (item.originalUrl) URL.revokeObjectURL(item.originalUrl);
        if (item.compressedUrl) URL.revokeObjectURL(item.compressedUrl);
      });
    };
  }, []);

  const recordHistoryEntry = useCallback(
    (item: QueuedFile, compressedSize: number, methodSummary: string) => {
      if (!saveHistoryEnabled) return;
      const entry: HistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        filename: item.name,
        category: item.category,
        originalSize: item.originalSize,
        compressedSize,
        savedBytes: Math.max(0, item.originalSize - compressedSize),
        methodSummary,
        timestamp: Date.now(),
      };
      setHistory((prev) => [entry, ...prev].slice(0, 100));
    },
    [saveHistoryEnabled]
  );

  const processSingleItem = useCallback(
    async (item: QueuedFile) => {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === item.id
            ? { ...f, status: 'processing', progressNote: 'Memulai...', errorMessage: undefined }
            : f
        )
      );

      try {
        const result = await compressQueuedFile(item, settingsRef.current, (note) => {
          setFiles((prev) =>
            prev.map((f) => (f.id === item.id ? { ...f, progressNote: note } : f))
          );
        });

        const nextCompressedUrl =
          item.category === 'image' ? URL.createObjectURL(result.blob) : undefined;

        setFiles((prev) =>
          prev.map((f) => {
            if (f.id !== item.id) return f;
            if (f.compressedUrl) URL.revokeObjectURL(f.compressedUrl);
            return {
              ...f,
              status: result.keptOriginal ? 'kept-original' : 'done',
              compressedBlob: result.blob,
              compressedUrl: nextCompressedUrl,
              compressedName: result.outputName,
              compressedSize: result.blob.size,
              methodSummary: result.methodSummary,
              durationMs: result.durationMs,
              dimensions: result.dimensions ?? f.dimensions,
              pageCount: result.pageCount ?? f.pageCount,
              progressNote: undefined,
            };
          })
        );

        recordHistoryEntry(item, result.blob.size, result.methodSummary);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memproses file';
        setFiles((prev) =>
          prev.map((f) =>
            f.id === item.id
              ? { ...f, status: 'error', errorMessage: msg, progressNote: undefined }
              : f
          )
        );
      }
    },
    [recordHistoryEntry]
  );

  const runQueue = useCallback(
    async (itemsToProcess: QueuedFile[]) => {
      if (itemsToProcess.length === 0) return;
      setIsProcessingAll(true);
      for (const item of itemsToProcess) {
        await processSingleItem(item);
      }
      setIsProcessingAll(false);
    },
    [processSingleItem]
  );

  const handleAddFiles = useCallback(
    (incoming: File[]) => {
      const queued: QueuedFile[] = incoming.map((file) => {
        const category = detectFileCategory(file);
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          file,
          name: file.name,
          extension: getExtension(file.name),
          category,
          originalSize: file.size,
          originalUrl: category === 'image' ? URL.createObjectURL(file) : undefined,
          status: 'pending',
        };
      });

      setFiles((prev) => [...prev, ...queued]);
      setActiveTab('compressor');
      void runQueue(queued);
    },
    [runQueue]
  );

  const handleCompressAll = useCallback(() => {
    const pending = filesRef.current.filter(
      (f) => f.status === 'pending' || f.status === 'error'
    );
    const targets = pending.length > 0 ? pending : filesRef.current;
    void runQueue(targets);
  }, [runQueue]);

  const handleCompressOne = useCallback(
    (id: string) => {
      const target = filesRef.current.find((f) => f.id === id);
      if (!target) return;
      void runQueue([target]);
    },
    [runQueue]
  );

  const handleDownloadOne = useCallback((item: QueuedFile) => {
    if (!item.compressedBlob) return;
    triggerDownload(item.compressedBlob, item.compressedName || item.name);
  }, []);

  const handleDownloadAllZip = useCallback(async () => {
    const ready = filesRef.current.filter((f) => f.compressedBlob);
    if (ready.length === 0) return;
    const zipBlob = await createBatchZip(
      ready.map((f) => ({
        filename: f.compressedName || f.name,
        blob: f.compressedBlob!,
      }))
    );
    triggerDownload(zipBlob, `ringkaslokal-${new Date().toISOString().slice(0, 10)}.zip`);
  }, []);

  const handleRemoveOne = useCallback((id: string) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.originalUrl) URL.revokeObjectURL(target.originalUrl);
      if (target?.compressedUrl) URL.revokeObjectURL(target.compressedUrl);
      return prev.filter((f) => f.id !== id);
    });
    if (previewItemId === id) setPreviewItemId(null);
  }, [previewItemId]);

  const handleClearAll = useCallback(() => {
    filesRef.current.forEach((target) => {
      if (target.originalUrl) URL.revokeObjectURL(target.originalUrl);
      if (target.compressedUrl) URL.revokeObjectURL(target.compressedUrl);
    });
    setFiles([]);
    setPreviewItemId(null);
  }, []);

  const stats = useMemo(() => {
    const completed = files.filter((f) => f.compressedSize !== undefined);
    const totalOrig = completed.reduce((sum, f) => sum + f.originalSize, 0);
    const totalComp = completed.reduce((sum, f) => sum + (f.compressedSize ?? f.originalSize), 0);
    const totalSaved = Math.max(0, totalOrig - totalComp);
    return {
      totalFiles: files.length,
      completedCount: completed.length,
      totalOrig,
      totalComp,
      totalSaved,
      savingsPct: formatSavingsPercent(totalOrig, totalComp),
    };
  }, [files]);

  const previewItem = useMemo(
    () => files.find((f) => f.id === previewItemId) ?? null,
    [files, previewItemId]
  );

  const showPWAInHeader = !isInstalled && (isInstallable || isIOS);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Hidden input for header primary action */}
      <input
        ref={headerFileInputRef}
        type="file"
        multiple
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleAddFiles(Array.from(e.target.files));
            e.target.value = '';
          }
        }}
        className="hidden"
      />

      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('compressor')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            RingkasLokal
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav aria-label="Navigasi utama" className="flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('compressor')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeTab === 'compressor'
                  ? 'border-blue-600 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Kompresor
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeTab === 'history'
                  ? 'border-blue-600 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Catatan Lokal
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeTab === 'guide'
                  ? 'border-blue-600 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Panduan Offline
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            {showPWAInHeader ? (
              <PWAInstallButton />
            ) : (
              <button
                type="button"
                onClick={() => headerFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Tambah File
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-7">
        {/* Concise Hero Header */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
              Kompres Gambar, PDF & Dokumen Secara Lokal
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Pemrosesan murni di perangkat Anda tanpa upload server · Bekerja penuh saat offline
            </p>
          </div>
        </div>

        {activeTab === 'compressor' && (
          <div className="space-y-6">
            {/* 4-column session summary strip */}
            <section
              aria-label="Ringkasan kompresi sesi ini"
              className="grid grid-cols-2 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0"
            >
              <div className="px-5 py-3.5">
                <p className="text-xs text-slate-500">Total Berkas</p>
                <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {stats.completedCount} / {stats.totalFiles}
                </p>
              </div>
              <div className="px-5 py-3.5">
                <p className="text-xs text-slate-500">Ukuran Awal</p>
                <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {formatBytes(stats.totalOrig)}
                </p>
              </div>
              <div className="px-5 py-3.5">
                <p className="text-xs text-slate-500">Ukuran Akhir</p>
                <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {formatBytes(stats.totalComp)}
                </p>
              </div>
              <div className="px-5 py-3.5">
                <p className="text-xs text-slate-500">Ruang Dihemat</p>
                <p className="mt-1 font-mono text-lg font-semibold text-emerald-700 tabular-nums">
                  {formatBytes(stats.totalSaved)}{' '}
                  <span className="text-xs font-medium text-emerald-600">
                    ({stats.savingsPct})
                  </span>
                </p>
              </div>
            </section>

            {/* 2-Column Workbench */}
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_310px]">
              <FileQueueTable
                files={files}
                isProcessingAll={isProcessingAll}
                onAddFiles={handleAddFiles}
                onCompressAll={handleCompressAll}
                onCompressOne={handleCompressOne}
                onDownloadOne={handleDownloadOne}
                onDownloadAllZip={handleDownloadAllZip}
                onRemoveOne={handleRemoveOne}
                onClearAll={handleClearAll}
                onPreview={(item) => setPreviewItemId(item.id)}
              />

              <SettingsSidebar
                settings={settings}
                onChange={setSettings}
                disabled={isProcessingAll}
              />
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <HistoryView
            entries={history}
            saveHistoryEnabled={saveHistoryEnabled}
            onToggleSaveHistory={(enabled) => {
              setSaveHistoryEnabled(enabled);
              if (!enabled) setHistory([]);
            }}
            onClearHistory={() => {
              setHistory([]);
              try {
                localStorage.removeItem(HISTORY_STORAGE_KEY);
              } catch {
                // ignore
              }
            }}
          />
        )}

        {activeTab === 'guide' && <OfflineGuideView />}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs text-slate-500">
          <span>RingkasLokal · Seluruh pemrosesan berlangsung 100% di browser lokal Anda</span>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className="text-slate-600 hover:text-slate-900 hover:underline cursor-pointer"
          >
            Cara pasang offline
          </button>
        </div>
      </footer>

      <PreviewCompareModal
        item={previewItem}
        onClose={() => setPreviewItemId(null)}
        onDownload={handleDownloadOne}
      />

      <OfflineBanner />
    </div>
  );
}
