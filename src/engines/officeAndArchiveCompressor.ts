import * as fflate from 'fflate';
import type { CompressionSettings } from '../types/compressor';
import { getExtension } from '../utils/format';
import { compressImageBuffer } from './imageCompressor';

export interface GeneralCompressionResult {
  blob: Blob;
  outputName: string;
  keptOriginal: boolean;
  methodSummary: string;
}

export async function compressOfficeFile(
  file: File,
  settings: CompressionSettings,
  onProgress?: (note: string) => void
): Promise<GeneralCompressionResult> {
  onProgress?.('Membuka arsip dokumen Office...');
  const buffer = new Uint8Array(await file.arrayBuffer());
  let entries: fflate.Zippable;
  try {
    entries = fflate.unzipSync(buffer);
  } catch {
    throw new Error('Dokumen Office tidak valid atau terenkripsi');
  }

  const outEntries: Record<string, Uint8Array> = {};
  const keys = Object.keys(entries);
  let optimizedMediaCount = 0;

  for (const entryPath of keys) {
    const data = entries[entryPath];
    if (!(data instanceof Uint8Array)) continue;

    const isMedia = /^(word|xl|ppt)\/media\/.+\.(png|jpe?g|webp|bmp)$/i.test(entryPath);
    if (settings.officeOptimizeMedia && isMedia && data.length > 4096) {
      onProgress?.(`Mengoptimasi media internal (${optimizedMediaCount + 1})...`);
      const ext = getExtension(entryPath);
      const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
      const mediaBlob = new Blob([new Uint8Array(data)], { type: mime });
      try {
        // Keep original internal media format so Office XML relationships remain 100% intact
        const imgRes = await compressImageBuffer(mediaBlob, entryPath, {
          ...settings,
          imageFormat: 'original',
        });
        if (!imgRes.keptOriginal && imgRes.blob.size < data.length) {
          outEntries[entryPath] = new Uint8Array(await imgRes.blob.arrayBuffer());
          optimizedMediaCount++;
          continue;
        }
      } catch {
        // Keep original embedded media on decode edge cases
      }
    }

    outEntries[entryPath] = data;
  }

  onProgress?.('Mengemas ulang dokumen (DEFLATE Level 9)...');
  const zipped = fflate.zipSync(outEntries, { level: 9 });
  const outBlob = new Blob([new Uint8Array(zipped)], {
    type: file.type || 'application/octet-stream',
  });

  if (outBlob.size >= file.size) {
    return {
      blob: file,
      outputName: file.name,
      keptOriginal: true,
      methodSummary: 'Dokumen Office sudah optimal',
    };
  }

  return {
    blob: outBlob,
    outputName: file.name,
    keptOriginal: false,
    methodSummary:
      optimizedMediaCount > 0
        ? `DEFLATE Level 9 · ${optimizedMediaCount} media internal dioptimasi`
        : 'Kompresi ulang arsip Office (DEFLATE Level 9)',
  };
}

function minifyTextContent(text: string, ext: string): string | null {
  if (ext === 'json') {
    try {
      return JSON.stringify(JSON.parse(text));
    } catch {
      return null;
    }
  }
  if (ext === 'xml' || ext === 'html' || ext === 'htm') {
    return text
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/>\s+</g, '><')
      .trim();
  }
  if (ext === 'css') {
    return text
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s*([{}:;,])\s*/g, '$1')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }
  return null;
}

export async function compressTextOrOtherFile(
  file: File,
  settings: CompressionSettings,
  onProgress?: (note: string) => void
): Promise<GeneralCompressionResult> {
  const ext = getExtension(file.name);

  if (['json', 'xml', 'html', 'htm', 'css'].includes(ext) && !settings.packOtherToZip) {
    onProgress?.(`Meminimalkan struktur ${ext.toUpperCase()}...`);
    const rawText = await file.text();
    const minified = minifyTextContent(rawText, ext);
    if (minified !== null) {
      const outBlob = new Blob([minified], { type: file.type || 'text/plain;charset=utf-8' });
      if (outBlob.size < file.size) {
        return {
          blob: outBlob,
          outputName: file.name,
          keptOriginal: false,
          methodSummary: `Minifikasi ${ext.toUpperCase()} tanpa mengubah data`,
        };
      }
    }
  }

  // If already a zip/rar/7z/gz/mp4/mp3 and user didn't force packing, or if text/data -> compress to .zip
  const alreadyCompressedExts = ['zip', 'rar', '7z', 'gz', 'bz2', 'xz', 'zst'];
  if (alreadyCompressedExts.includes(ext)) {
    return {
      blob: file,
      outputName: file.name,
      keptOriginal: true,
      methodSummary: 'File sudah berupa arsip terkompresi',
    };
  }

  onProgress?.('Mengompresi file ke arsip ZIP (Level 9)...');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const zipped = fflate.zipSync({ [file.name]: bytes }, { level: 9 });
  const zipBlob = new Blob([new Uint8Array(zipped)], { type: 'application/zip' });

  if (zipBlob.size >= file.size) {
    return {
      blob: file,
      outputName: file.name,
      keptOriginal: true,
      methodSummary: 'Format sudah terkompresi maksimal',
    };
  }

  return {
    blob: zipBlob,
    outputName: `${file.name}.zip`,
    keptOriginal: false,
    methodSummary: 'Arsip ZIP lokal (DEFLATE Level 9)',
  };
}

export async function createBatchZip(
  items: { filename: string; blob: Blob }[]
): Promise<Blob> {
  const entries: Record<string, Uint8Array> = {};
  const usedNames = new Map<string, number>();

  for (const item of items) {
    let targetName = item.filename;
    const count = usedNames.get(targetName) ?? 0;
    if (count > 0) {
      const dotIdx = targetName.lastIndexOf('.');
      targetName =
        dotIdx > 0
          ? `${targetName.slice(0, dotIdx)} (${count})${targetName.slice(dotIdx)}`
          : `${targetName} (${count})`;
    }
    usedNames.set(item.filename, count + 1);
    entries[targetName] = new Uint8Array(await item.blob.arrayBuffer());
  }

  const zipped = fflate.zipSync(entries, { level: 6 });
  return new Blob([new Uint8Array(zipped)], { type: 'application/zip' });
}
