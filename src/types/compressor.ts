export type FileCategory = 'image' | 'pdf' | 'office' | 'text' | 'other';

export type PresetMode = 'lossless-visual' | 'balanced' | 'compact' | 'custom';

export type ImageOutputFormat = 'original' | 'webp' | 'jpeg';

export type PdfCompressionMode = 'smart' | 'raster';

export interface CompressionSettings {
  preset: PresetMode;
  imageFormat: ImageOutputFormat;
  imageQuality: number; // 50 - 98
  pngColorCount: number; // 0 = pure lossless, 512, 256, 128
  maxImageDimension: number; // 0 = original, 3840, 1920, 1280
  stripMetadata: boolean;
  pdfMode: PdfCompressionMode;
  pdfImageQuality: number; // 55 - 95
  pdfRasterDpi: number; // 120, 150, 200
  officeOptimizeMedia: boolean;
  packOtherToZip: boolean;
}

export type FileStatus = 'pending' | 'processing' | 'done' | 'kept-original' | 'error';

export interface QueuedFile {
  id: string;
  file: File;
  name: string;
  extension: string;
  category: FileCategory;
  originalSize: number;
  originalUrl?: string;
  compressedBlob?: Blob;
  compressedUrl?: string;
  compressedName?: string;
  compressedSize?: number;
  status: FileStatus;
  progressNote?: string;
  errorMessage?: string;
  methodSummary?: string;
  durationMs?: number;
  dimensions?: { width: number; height: number };
  pageCount?: number;
}

export interface HistoryEntry {
  id: string;
  filename: string;
  category: FileCategory;
  originalSize: number;
  compressedSize: number;
  savedBytes: number;
  methodSummary: string;
  timestamp: number;
}
