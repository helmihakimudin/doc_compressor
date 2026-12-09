import UPNG from 'upng-js';
import type { CompressionSettings } from '../types/compressor';
import { getExtension, replaceFileExtension } from '../utils/format';

export interface ImageCompressionResult {
  blob: Blob;
  outputName: string;
  keptOriginal: boolean;
  methodSummary: string;
  dimensions?: { width: number; height: number };
}

function optimizeSvgText(svgText: string): string {
  let out = svgText
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
    .replace(/<title[\s\S]*?<\/title>/gi, '')
    .replace(/<desc[\s\S]*?<\/desc>/gi, '')
    .replace(/\s+(?:inkscape|sodipodi|sketch|figma):[a-zA-Z0-9_-]+="[^"]*"/g, '')
    .replace(/\s+xmlns:(?:inkscape|sodipodi|sketch)="[^"]*"/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim();

  // Reduce excessive floating-point precision in path/transform coordinates (e.g. 12.345678 -> 12.35)
  out = out.replace(/(\d+\.\d{3})\d+/g, '$1');
  return out;
}

async function decodeImageToCanvas(
  blob: Blob,
  maxDimension: number,
  fillWhiteBackground: boolean
): Promise<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; width: number; height: number; originalWidth: number; originalHeight: number }> {
  let bitmap: ImageBitmap | null = null;
  let imgEl: HTMLImageElement | null = null;
  let objectUrl: string | null = null;

  let origW = 0;
  let origH = 0;

  if (typeof createImageBitmap === 'function') {
    try {
      bitmap = await createImageBitmap(blob);
      origW = bitmap.width;
      origH = bitmap.height;
    } catch {
      bitmap = null;
    }
  }

  if (!bitmap) {
    objectUrl = URL.createObjectURL(blob);
    imgEl = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Gagal membaca data gambar'));
      img.src = objectUrl!;
    });
    origW = imgEl.naturalWidth || imgEl.width;
    origH = imgEl.naturalHeight || imgEl.height;
  }

  let targetW = origW;
  let targetH = origH;

  if (maxDimension > 0 && Math.max(origW, origH) > maxDimension) {
    const ratio = maxDimension / Math.max(origW, origH);
    targetW = Math.max(1, Math.round(origW * ratio));
    targetH = Math.max(1, Math.round(origH * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    if (bitmap) bitmap.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    throw new Error('Canvas 2D tidak tersedia');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (fillWhiteBackground) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
  }

  if (bitmap) {
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close();
  } else if (imgEl) {
    ctx.drawImage(imgEl, 0, 0, targetW, targetH);
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }

  return { canvas, ctx, width: targetW, height: targetH, originalWidth: origW, originalHeight: origH };
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Gagal mengenkode gambar'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

export async function compressImageBuffer(
  inputBlob: Blob,
  filename: string,
  settings: CompressionSettings
): Promise<ImageCompressionResult> {
  const ext = getExtension(filename);

  if (ext === 'svg') {
    const rawText = await inputBlob.text();
    const optimized = optimizeSvgText(rawText);
    const outBlob = new Blob([optimized], { type: 'image/svg+xml' });
    if (outBlob.size < inputBlob.size) {
      return {
        blob: outBlob,
        outputName: filename,
        keptOriginal: false,
        methodSummary: 'Optimasi vektor SVG · metadata dibersihkan',
      };
    }
    return {
      blob: inputBlob,
      outputName: filename,
      keptOriginal: true,
      methodSummary: 'Sudah optimal (ukuran asli dipertahankan)',
    };
  }

  // Decide target format
  let targetExt = ext;
  if (settings.imageFormat === 'webp') {
    targetExt = 'webp';
  } else if (settings.imageFormat === 'jpeg') {
    targetExt = 'jpg';
  } else if (ext === 'bmp') {
    targetExt = 'png';
  }

  const targetMime =
    targetExt === 'webp'
      ? 'image/webp'
      : targetExt === 'png'
        ? 'image/png'
        : 'image/jpeg';

  const fillWhite = targetMime === 'image/jpeg';
  const { canvas, ctx, width, height, originalWidth, originalHeight } = await decodeImageToCanvas(
    inputBlob,
    settings.maxImageDimension,
    fillWhite
  );

  const resized = width !== originalWidth || height !== originalHeight;
  let resultBlob: Blob;
  let methodSummary = '';

  if (targetMime === 'image/png') {
    const imgData = ctx.getImageData(0, 0, width, height);
    const rgbaCopy = new Uint8Array(imgData.data).buffer;
    const cnum = settings.pngColorCount;
    const encoded = UPNG.encode([rgbaCopy], width, height, cnum);
    resultBlob = new Blob([encoded], { type: 'image/png' });

    // If lossless or quantized wasn't smaller than lossless cnum=256 when user didn't force 0, try lossless vs original
    const modeLabel = cnum === 0 ? 'PNG Lossless' : `PNG Kuantisasi ${cnum} warna`;
    methodSummary = `${modeLabel}${resized ? ` · ${width}×${height}` : ''}${settings.stripMetadata ? ' · tanpa EXIF' : ''}`;
  } else {
    const q = Math.max(0.45, Math.min(0.98, settings.imageQuality / 100));
    resultBlob = await canvasToBlob(canvas, targetMime, q);
    const fmtLabel = targetMime === 'image/webp' ? 'WebP' : 'JPEG';
    methodSummary = `${fmtLabel} kualitas ${settings.imageQuality}%${resized ? ` · ${width}×${height}` : ''}${settings.stripMetadata ? ' · tanpa EXIF' : ''}`;
  }

  const formatChanged = targetExt !== ext;
  const outputName = formatChanged ? replaceFileExtension(filename, targetExt) : filename;

  // Never output a larger file if format & dimensions didn't change
  if (!formatChanged && !resized && resultBlob.size >= inputBlob.size) {
    return {
      blob: inputBlob,
      outputName: filename,
      keptOriginal: true,
      methodSummary: 'Sudah optimal (ukuran asli dipertahankan)',
      dimensions: { width: originalWidth, height: originalHeight },
    };
  }

  return {
    blob: resultBlob,
    outputName,
    keptOriginal: false,
    methodSummary,
    dimensions: { width, height },
  };
}
