import type { FileCategory, PresetMode, CompressionSettings } from '../types/compressor';

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const abs = Math.abs(bytes);
  const k = 1024;
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(abs) / Math.log(k)), units.length - 1);
  const value = bytes / Math.pow(k, i);
  const decimals = i === 0 ? 0 : value >= 100 ? 0 : value >= 10 ? 1 : 2;
  return `${value.toFixed(decimals)} ${units[i]}`;
}

export function formatSavingsPercent(original: number, compressed: number): string {
  if (original <= 0) return '0%';
  const pct = ((original - compressed) / original) * 100;
  if (pct <= 0) return '0%';
  return `-${pct.toFixed(1)}%`;
}

export function getExtension(filename: string): string {
  const parts = filename.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

export function detectFileCategory(file: File): FileCategory {
  const ext = getExtension(file.name);
  if (['jpg', 'jpeg', 'png', 'webp', 'svg', 'bmp', 'gif', 'avif'].includes(ext) || file.type.startsWith('image/')) {
    return 'image';
  }
  if (ext === 'pdf' || file.type === 'application/pdf') {
    return 'pdf';
  }
  if (['docx', 'xlsx', 'pptx'].includes(ext)) {
    return 'office';
  }
  if (['json', 'xml', 'html', 'htm', 'css', 'txt', 'csv', 'log', 'md', 'yaml', 'yml', 'sql'].includes(ext) || file.type.startsWith('text/')) {
    return 'text';
  }
  return 'other';
}

export function getCategoryLabel(category: FileCategory): string {
  switch (category) {
    case 'image':
      return 'Image';
    case 'pdf':
      return 'PDF';
    case 'office':
      return 'Office Document';
    case 'text':
      return 'Text & Data';
    case 'other':
      return 'Archive / Other';
  }
}

export const PRESET_SETTINGS: Record<Exclude<PresetMode, 'custom'>, Omit<CompressionSettings, 'preset'>> = {
  'lossless-visual': {
    imageFormat: 'original',
    imageQuality: 88,
    pngColorCount: 512,
    maxImageDimension: 0,
    stripMetadata: true,
    pdfMode: 'smart',
    pdfImageQuality: 86,
    pdfRasterDpi: 200,
    officeOptimizeMedia: true,
    packOtherToZip: true,
  },
  balanced: {
    imageFormat: 'original',
    imageQuality: 80,
    pngColorCount: 256,
    maxImageDimension: 0,
    stripMetadata: true,
    pdfMode: 'smart',
    pdfImageQuality: 78,
    pdfRasterDpi: 150,
    officeOptimizeMedia: true,
    packOtherToZip: true,
  },
  compact: {
    imageFormat: 'webp',
    imageQuality: 70,
    pngColorCount: 128,
    maxImageDimension: 1920,
    stripMetadata: true,
    pdfMode: 'smart',
    pdfImageQuality: 65,
    pdfRasterDpi: 120,
    officeOptimizeMedia: true,
    packOtherToZip: true,
  },
};

export function replaceFileExtension(filename: string, newExt: string): string {
  const idx = filename.lastIndexOf('.');
  const base = idx > 0 ? filename.slice(0, idx) : filename;
  return `${base}.${newExt}`;
}

export function formatTimestamp(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) +
    ' · ' +
    d.toLocaleDateString('en-US', { day: '2-digit', month: 'short' });
}
