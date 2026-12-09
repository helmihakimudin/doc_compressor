import type { CompressionSettings, QueuedFile } from '../types/compressor';
import { compressImageBuffer } from './imageCompressor';
import { compressPdfFile } from './pdfCompressor';
import { compressOfficeFile, compressTextOrOtherFile } from './officeAndArchiveCompressor';

export interface CompressionOutput {
  blob: Blob;
  outputName: string;
  keptOriginal: boolean;
  methodSummary: string;
  durationMs: number;
  dimensions?: { width: number; height: number };
  pageCount?: number;
}

export async function compressQueuedFile(
  item: QueuedFile,
  settings: CompressionSettings,
  onProgress?: (note: string) => void
): Promise<CompressionOutput> {
  const start = performance.now();

  if (item.category === 'image') {
    onProgress?.('Memproses gambar secara lokal...');
    const res = await compressImageBuffer(item.file, item.name, settings);
    return {
      blob: res.blob,
      outputName: res.outputName,
      keptOriginal: res.keptOriginal,
      methodSummary: res.methodSummary,
      durationMs: Math.round(performance.now() - start),
      dimensions: res.dimensions,
    };
  }

  if (item.category === 'pdf') {
    const res = await compressPdfFile(item.file, settings, onProgress);
    return {
      blob: res.blob,
      outputName: item.name,
      keptOriginal: res.keptOriginal,
      methodSummary: res.methodSummary,
      durationMs: Math.round(performance.now() - start),
      pageCount: res.pageCount,
    };
  }

  if (item.category === 'office') {
    const res = await compressOfficeFile(item.file, settings, onProgress);
    return {
      blob: res.blob,
      outputName: res.outputName,
      keptOriginal: res.keptOriginal,
      methodSummary: res.methodSummary,
      durationMs: Math.round(performance.now() - start),
    };
  }

  const res = await compressTextOrOtherFile(item.file, settings, onProgress);
  return {
    blob: res.blob,
    outputName: res.outputName,
    keptOriginal: res.keptOriginal,
    methodSummary: res.methodSummary,
    durationMs: Math.round(performance.now() - start),
  };
}
