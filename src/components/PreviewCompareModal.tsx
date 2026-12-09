import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Maximize2, Minimize2, X } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import type { QueuedFile } from '../types/compressor';
import { formatBytes, formatSavingsPercent } from '../utils/format';

interface PreviewCompareModalProps {
  item: QueuedFile | null;
  onClose: () => void;
  onDownload: (item: QueuedFile) => void;
}

export const PreviewCompareModal: React.FC<PreviewCompareModalProps> = ({
  item,
  onClose,
  onDownload,
}) => {
  const [zoomActual, setZoomActual] = useState(false);
  const [pdfPage, setPdfPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pdfPreviews, setPdfPreviews] = useState<{ orig?: string; comp?: string; loading: boolean; error?: string }>({
    loading: false,
  });

  useEffect(() => {
    setZoomActual(false);
    setPdfPage(1);
  }, [item?.id]);

  useEffect(() => {
    if (!item || item.category !== 'pdf' || !item.compressedBlob) {
      return;
    }

    let cancelled = false;
    const renderBothPages = async () => {
      setPdfPreviews({ loading: true });
      try {
        const origBuf = new Uint8Array(await item.file.arrayBuffer());
        const compBuf = new Uint8Array(await item.compressedBlob!.arrayBuffer());

        const origTask = pdfjsLib.getDocument({ data: origBuf });
        const compTask = pdfjsLib.getDocument({ data: compBuf });

        const [origDoc, compDoc] = await Promise.all([
          origTask.promise,
          compTask.promise,
        ]);

        if (cancelled) {
          await origTask.destroy();
          await compTask.destroy();
          return;
        }

        const count = origDoc.numPages;
        setTotalPages(count);
        const safePage = Math.min(pdfPage, count);

        const renderToDataUrl = async (doc: pdfjsLib.PDFDocumentProxy, pNum: number) => {
          const page = await doc.getPage(pNum);
          const viewport = page.getViewport({ scale: 1.5 });
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext('2d');
          if (!ctx) return undefined;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport, canvas }).promise;
          page.cleanup();
          return canvas.toDataURL('image/png');
        };

        const [origUrl, compUrl] = await Promise.all([
          renderToDataUrl(origDoc, safePage),
          renderToDataUrl(compDoc, Math.min(safePage, compDoc.numPages)),
        ]);

        await origTask.destroy();
        await compTask.destroy();

        if (!cancelled) {
          setPdfPreviews({ orig: origUrl, comp: compUrl, loading: false });
        }
      } catch {
        if (!cancelled) {
          setPdfPreviews({ loading: false, error: 'Failed to render PDF page preview.' });
        }
      }
    };

    renderBothPages();
    return () => {
      cancelled = true;
    };
  }, [item, pdfPage]);

  if (!item) return null;

  const compressedSize = item.compressedSize ?? item.originalSize;
  const savedBytes = Math.max(0, item.originalSize - compressedSize);
  const savingsLabel = formatSavingsPercent(item.originalSize, compressedSize);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5">
          <div className="min-w-0">
            <h3 id="compare-modal-title" className="truncate text-sm font-semibold text-slate-900">
              Quality Comparison: {item.name}
            </h3>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono tabular-nums">Original: {formatBytes(item.originalSize)}</span>
              <span aria-hidden="true">→</span>
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                Compressed: {formatBytes(compressedSize)}
              </span>
              {savedBytes > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                    Saved {formatBytes(savedBytes)} ({savingsLabel})
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {item.category === 'pdf' && totalPages > 1 && (
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs">
                <button
                  type="button"
                  disabled={pdfPage <= 1}
                  onClick={() => setPdfPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                  className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-1.5 font-mono tabular-nums text-slate-700">
                  {pdfPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={pdfPage >= totalPages}
                  onClick={() => setPdfPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Next page"
                  className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setZoomActual((z) => !z)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              {zoomActual ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Fit Screen
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  1:1 Detail
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onDownload(item)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Comparison Viewport */}
        <div className="grid flex-1 grid-cols-1 gap-px overflow-auto bg-slate-200 md:grid-cols-2">
          {/* Original Pane */}
          <div className="flex flex-col bg-slate-50">
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2 text-xs">
              <span className="font-semibold text-slate-700">Before Compression (Original)</span>
              <span className="font-mono text-slate-500 tabular-nums">
                {formatBytes(item.originalSize)}
              </span>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto p-4">
              {item.category === 'image' && item.originalUrl && (
                <img
                  src={item.originalUrl}
                  alt={`Original ${item.name}`}
                  referrerPolicy="no-referrer"
                  className={
                    zoomActual
                      ? 'max-w-none shadow-sm'
                      : 'max-h-[64vh] max-w-full object-contain shadow-sm'
                  }
                />
              )}
              {item.category === 'pdf' && (
                <>
                  {pdfPreviews.loading && (
                    <p className="text-xs text-slate-500">Rendering original page...</p>
                  )}
                  {pdfPreviews.error && (
                    <p className="text-xs text-red-600">{pdfPreviews.error}</p>
                  )}
                  {!pdfPreviews.loading && pdfPreviews.orig && (
                    <img
                      src={pdfPreviews.orig}
                      alt={`Original page ${pdfPage}`}
                      referrerPolicy="no-referrer"
                      className={
                        zoomActual
                          ? 'max-w-none border border-slate-200 bg-white shadow-sm'
                          : 'max-h-[64vh] max-w-full border border-slate-200 bg-white object-contain shadow-sm'
                      }
                    />
                  )}
                </>
              )}
            </div>
          </div>

          {/* Compressed Pane */}
          <div className="flex flex-col bg-slate-50">
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2 text-xs">
              <span className="font-semibold text-slate-900">After Compression</span>
              <span className="font-mono font-medium text-emerald-700 tabular-nums">
                {formatBytes(compressedSize)}
              </span>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto p-4">
              {item.category === 'image' && item.compressedUrl && (
                <img
                  src={item.compressedUrl}
                  alt={`Compressed ${item.compressedName || item.name}`}
                  referrerPolicy="no-referrer"
                  className={
                    zoomActual
                      ? 'max-w-none shadow-sm'
                      : 'max-h-[64vh] max-w-full object-contain shadow-sm'
                  }
                />
              )}
              {item.category === 'pdf' && (
                <>
                  {pdfPreviews.loading && (
                    <p className="text-xs text-slate-500">Rendering compressed page...</p>
                  )}
                  {!pdfPreviews.loading && pdfPreviews.comp && (
                    <img
                      src={pdfPreviews.comp}
                      alt={`Compressed page ${pdfPage}`}
                      referrerPolicy="no-referrer"
                      className={
                        zoomActual
                          ? 'max-w-none border border-slate-200 bg-white shadow-sm'
                          : 'max-h-[64vh] max-w-full border border-slate-200 bg-white object-contain shadow-sm'
                      }
                    />
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
