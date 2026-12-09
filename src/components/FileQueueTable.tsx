import React, { useMemo, useRef, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderUp,
  Image as ImageIcon,
  Loader2,
  Play,
  RotateCw,
  Search,
  Trash2,
  Upload,
  AlertCircle,
} from 'lucide-react';
import type { FileCategory, QueuedFile } from '../types/compressor';
import { formatBytes, formatSavingsPercent, getCategoryLabel } from '../utils/format';

interface FileQueueTableProps {
  files: QueuedFile[];
  isProcessingAll: boolean;
  onAddFiles: (newFiles: File[]) => void;
  onCompressAll: () => void;
  onCompressOne: (id: string) => void;
  onDownloadOne: (item: QueuedFile) => void;
  onDownloadAllZip: () => void;
  onRemoveOne: (id: string) => void;
  onClearAll: () => void;
  onPreview: (item: QueuedFile) => void;
}

type FilterTab = 'all' | FileCategory;

function getCategoryIcon(cat: FileCategory) {
  switch (cat) {
    case 'image':
      return ImageIcon;
    case 'pdf':
      return FileText;
    case 'office':
      return FileSpreadsheet;
    case 'text':
      return FileText;
    case 'other':
      return Archive;
  }
}

async function extractDroppedFiles(dataTransfer: DataTransfer): Promise<File[]> {
  const items = dataTransfer.items;
  if (!items || items.length === 0) {
    return Array.from(dataTransfer.files);
  }

  const collected: File[] = [];

  const traverseEntry = async (entry: FileSystemEntry): Promise<void> => {
    if (entry.isFile) {
      await new Promise<void>((resolve) => {
        (entry as FileSystemFileEntry).file(
          (f) => {
            collected.push(f);
            resolve();
          },
          () => resolve()
        );
      });
    } else if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      await new Promise<void>((resolve) => {
        const readBatch = () => {
          reader.readEntries(
            async (entries) => {
              if (entries.length === 0) {
                resolve();
                return;
              }
              for (const child of entries) {
                await traverseEntry(child);
              }
              readBatch();
            },
            () => resolve()
          );
        };
        readBatch();
      });
    }
  };

  let usedEntries = false;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.kind === 'file' && typeof item.webkitGetAsEntry === 'function') {
      const entry = item.webkitGetAsEntry();
      if (entry) {
        usedEntries = true;
        await traverseEntry(entry);
      }
    }
  }

  return usedEntries ? collected : Array.from(dataTransfer.files);
}

export const FileQueueTable: React.FC<FileQueueTableProps> = ({
  files,
  isProcessingAll,
  onAddFiles,
  onCompressAll,
  onCompressOne,
  onDownloadOne,
  onDownloadAllZip,
  onRemoveOne,
  onClearAll,
  onPreview,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return files.filter((f) => {
      if (filter !== 'all' && f.category !== filter) return false;
      if (q && !f.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [files, filter, searchQuery]);

  const pendingCount = files.filter((f) => f.status === 'pending' || f.status === 'error').length;
  const completedFiles = files.filter((f) => f.status === 'done' || f.status === 'kept-original');

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = await extractDroppedFiles(e.dataTransfer);
    if (dropped.length > 0) {
      onAddFiles(dropped);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  return (
    <div className="space-y-4">
      {/* Hidden inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onAddFiles(Array.from(e.target.files));
            e.target.value = '';
          }
        }}
        className="hidden"
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onAddFiles(Array.from(e.target.files));
            e.target.value = '';
          }
        }}
        className="hidden"
      />

      {/* Dropzone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`rounded-xl border border-dashed transition-colors ${
          isDragging
            ? 'border-blue-600 bg-blue-50/70'
            : 'border-slate-300 bg-white hover:border-slate-400'
        } p-6 md:p-8`}
      >
        <div className="flex flex-col items-center text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700">
            <Upload className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-3.5 text-base font-semibold text-slate-900">
            Seret & lepaskan file atau folder di sini
          </h2>
          <p className="mt-1 max-w-lg text-xs leading-relaxed text-slate-500">
            Semua file diproses langsung di memori perangkat Anda tanpa dikirim ke internet atau server mana pun.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Pilih File
            </button>
            <button
              type="button"
              onClick={() => folderInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer whitespace-nowrap"
            >
              <FolderUp className="h-3.5 w-3.5" aria-hidden="true" />
              Pilih Folder
            </button>
          </div>

          <p className="mt-4 text-[11px] text-slate-400">
            JPG · PNG · WebP · SVG · PDF · DOCX · XLSX · PPTX · JSON · TXT · CSV · Arsip lainnya
          </p>
        </div>
      </div>

      {/* File Queue Workspace */}
      {files.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              {/* Filter segmented tabs */}
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                {(
                  [
                    { id: 'all', label: `Semua (${files.length})` },
                    { id: 'image', label: 'Gambar' },
                    { id: 'pdf', label: 'PDF' },
                    { id: 'office', label: 'Office' },
                    { id: 'text', label: 'Lainnya' },
                  ] as { id: FilterTab; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      filter === tab.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Search */}
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama file..."
                  aria-label="Cari nama file"
                  className="w-44 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Batch actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isProcessingAll || files.length === 0}
                onClick={onCompressAll}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {isProcessingAll ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Memproses...
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    {pendingCount > 0 ? `Kompres (${pendingCount})` : 'Kompres Ulang Semua'}
                  </>
                )}
              </button>

              {completedFiles.length > 1 && (
                <button
                  type="button"
                  disabled={isProcessingAll}
                  onClick={onDownloadAllZip}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Unduh Semua (.zip)
                </button>
              )}

              <button
                type="button"
                disabled={isProcessingAll}
                onClick={onClearAll}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Bersihkan
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-500">
                  <th className="px-4 py-2.5">File & Metode</th>
                  <th className="px-4 py-2.5 text-right whitespace-nowrap">Ukuran Awal</th>
                  <th className="px-4 py-2.5 text-right whitespace-nowrap">Ukuran Akhir</th>
                  <th className="px-4 py-2.5 text-right whitespace-nowrap">Penghematan</th>
                  <th className="px-4 py-2.5 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFiles.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-500">
                      Tidak ada file yang cocok dengan filter saat ini.
                    </td>
                  </tr>
                ) : (
                  filteredFiles.map((item) => {
                    const Icon = getCategoryIcon(item.category);
                    const hasResult = item.compressedSize !== undefined;
                    const saved = hasResult ? item.originalSize - (item.compressedSize ?? 0) : 0;
                    const canPreview =
                      hasResult && (item.category === 'image' || item.category === 'pdf');

                    return (
                      <tr
                        key={item.id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-4 py-3 max-w-md">
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-slate-900">
                                {item.compressedName && item.compressedName !== item.name
                                  ? `${item.name} → ${item.compressedName}`
                                  : item.name}
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                                <span>{getCategoryLabel(item.category)}</span>
                                {item.pageCount && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="tabular-nums">{item.pageCount} halaman</span>
                                  </>
                                )}
                                {item.dimensions && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums">
                                      {item.dimensions.width}×{item.dimensions.height}
                                    </span>
                                  </>
                                )}
                                {item.status === 'processing' && item.progressNote && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-blue-700 font-medium">
                                      {item.progressNote}
                                    </span>
                                  </>
                                )}
                                {(item.status === 'done' || item.status === 'kept-original') &&
                                  item.methodSummary && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span>{item.methodSummary}</span>
                                    </>
                                  )}
                                {item.status === 'error' && item.errorMessage && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-red-600 font-medium">
                                      {item.errorMessage}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                          {formatBytes(item.originalSize)}
                        </td>

                        <td className="px-4 py-3 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                          {item.status === 'processing' ? (
                            <span className="inline-flex items-center gap-1 text-blue-700 font-sans text-xs">
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              Memproses
                            </span>
                          ) : hasResult ? (
                            formatBytes(item.compressedSize!)
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {item.status === 'done' && saved > 0 ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              {formatSavingsPercent(item.originalSize, item.compressedSize!)}
                            </span>
                          ) : item.status === 'kept-original' ? (
                            <span className="text-slate-500">0% (Asli)</span>
                          ) : item.status === 'error' ? (
                            <span className="inline-flex items-center gap-1 text-red-600 font-sans">
                              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              Gagal
                            </span>
                          ) : (
                            <span className="text-slate-400">Menunggu</span>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            {canPreview && (
                              <button
                                type="button"
                                onClick={() => onPreview(item)}
                                title="Bandingkan kualitas sebelum & sesudah"
                                aria-label={`Bandingkan ${item.name}`}
                                className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={item.status === 'processing' || isProcessingAll}
                              onClick={() => onCompressOne(item.id)}
                              title={hasResult ? 'Kompres ulang dengan pengaturan saat ini' : 'Kompres file ini'}
                              aria-label={`Kompres ${item.name}`}
                              className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                            >
                              <RotateCw className="h-4 w-4" />
                            </button>

                            {hasResult && (
                              <button
                                type="button"
                                onClick={() => onDownloadOne(item)}
                                title="Unduh hasil kompresi"
                                aria-label={`Unduh ${item.compressedName || item.name}`}
                                className="rounded-lg p-2 text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                              >
                                <Download className="h-4 w-4" />
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={item.status === 'processing'}
                              onClick={() => onRemoveOne(item.id)}
                              title="Hapus dari daftar"
                              aria-label={`Hapus ${item.name}`}
                              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-40 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
