import { PDFDocument, PDFName, PDFNumber, PDFRawStream } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import * as fflate from 'fflate';
import type { CompressionSettings } from '../types/compressor';

// Configure PDF.js worker strictly from local Vite bundle (100% offline compatible)
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PdfCompressionResult {
  blob: Blob;
  keptOriginal: boolean;
  methodSummary: string;
  pageCount: number;
}

function canvasToJpegBytes(canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error('Gagal mengonversi halaman ke JPEG'));
          return;
        }
        const buf = await blob.arrayBuffer();
        resolve(new Uint8Array(buf));
      },
      'image/jpeg',
      quality
    );
  });
}

async function recompressJpegBytes(
  jpegBytes: Uint8Array,
  quality: number,
  maxSide: number
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  const blob = new Blob([new Uint8Array(jpegBytes)], { type: 'image/jpeg' });
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob);
  } catch {
    return null;
  }

  const origW = bitmap.width;
  const origH = bitmap.height;
  let targetW = origW;
  let targetH = origH;

  if (maxSide > 0 && Math.max(origW, origH) > maxSide) {
    const scale = maxSide / Math.max(origW, origH);
    targetW = Math.max(1, Math.round(origW * scale));
    targetH = Math.max(1, Math.round(origH * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return null;
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  bitmap.close();

  const outBytes = await canvasToJpegBytes(canvas, quality);
  return { bytes: outBytes, width: targetW, height: targetH };
}

async function recompressFlatePixelsToJpeg(
  flateBytes: Uint8Array,
  width: number,
  height: number,
  channels: 1 | 3,
  quality: number,
  maxSide: number
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  let raw: Uint8Array;
  try {
    raw = fflate.unzlibSync(flateBytes);
  } catch {
    return null;
  }

  if (raw.length !== width * height * channels) {
    return null;
  }

  const rgba = new Uint8ClampedArray(width * height * 4);
  if (channels === 3) {
    for (let i = 0, j = 0; i < raw.length; i += 3, j += 4) {
      rgba[j] = raw[i];
      rgba[j + 1] = raw[i + 1];
      rgba[j + 2] = raw[i + 2];
      rgba[j + 3] = 255;
    }
  } else {
    for (let i = 0, j = 0; i < raw.length; i++, j += 4) {
      const v = raw[i];
      rgba[j] = v;
      rgba[j + 1] = v;
      rgba[j + 2] = v;
      rgba[j + 3] = 255;
    }
  }

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = width;
  srcCanvas.height = height;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) return null;
  srcCtx.putImageData(new ImageData(rgba, width, height), 0, 0);

  let targetW = width;
  let targetH = height;
  if (maxSide > 0 && Math.max(width, height) > maxSide) {
    const scale = maxSide / Math.max(width, height);
    targetW = Math.max(1, Math.round(width * scale));
    targetH = Math.max(1, Math.round(height * scale));
  }

  let outCanvas = srcCanvas;
  if (targetW !== width || targetH !== height) {
    outCanvas = document.createElement('canvas');
    outCanvas.width = targetW;
    outCanvas.height = targetH;
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) return null;
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';
    outCtx.drawImage(srcCanvas, 0, 0, targetW, targetH);
  }

  const outBytes = await canvasToJpegBytes(outCanvas, quality);
  return { bytes: outBytes, width: targetW, height: targetH };
}

async function compressPdfSmart(
  file: File,
  settings: CompressionSettings,
  onProgress?: (note: string) => void
): Promise<PdfCompressionResult> {
  onProgress?.('Membaca struktur PDF...');
  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
  const pageCount = pdfDoc.getPageCount();

  if (settings.stripMetadata) {
    pdfDoc.setTitle('');
    pdfDoc.setAuthor('');
    pdfDoc.setSubject('');
    pdfDoc.setKeywords([]);
    pdfDoc.setCreator('');
    pdfDoc.setProducer('');
  }

  const quality = Math.max(0.5, Math.min(0.95, settings.pdfImageQuality / 100));
  const maxSide = settings.preset === 'compact' ? 1800 : settings.preset === 'balanced' ? 2400 : 3200;

  let optimizedImages = 0;
  const objects = pdfDoc.context.enumerateIndirectObjects();

  for (let idx = 0; idx < objects.length; idx++) {
    const [, obj] = objects[idx];
    if (!(obj instanceof PDFRawStream)) continue;

    const subtype = obj.dict.get(PDFName.of('Subtype'));
    if (subtype !== PDFName.of('Image')) continue;

    const widthObj = obj.dict.get(PDFName.of('Width'));
    const heightObj = obj.dict.get(PDFName.of('Height'));
    const bpcObj = obj.dict.get(PDFName.of('BitsPerComponent'));
    const width = widthObj instanceof PDFNumber ? widthObj.asNumber() : 0;
    const height = heightObj instanceof PDFNumber ? heightObj.asNumber() : 0;
    const bpc = bpcObj instanceof PDFNumber ? bpcObj.asNumber() : 8;

    // Skip tiny icons, 1-bit masks, or invalid dimensions
    if (width * height < 4096 || bpc === 1) continue;

    const filter = obj.dict.get(PDFName.of('Filter'));
    const colorSpace = obj.dict.get(PDFName.of('ColorSpace'));
    const decodeParms = obj.dict.get(PDFName.of('DecodeParms'));

    if (filter === PDFName.of('DCTDecode')) {
      onProgress?.(`Mengoptimasi gambar tertanam (${optimizedImages + 1})...`);
      const res = await recompressJpegBytes(obj.contents, quality, maxSide);
      if (res && res.bytes.length < obj.contents.length) {
        (obj as unknown as { contents: Uint8Array }).contents = res.bytes;
        obj.dict.set(PDFName.of('Width'), PDFNumber.of(res.width));
        obj.dict.set(PDFName.of('Height'), PDFNumber.of(res.height));
        obj.dict.set(PDFName.of('Length'), PDFNumber.of(res.bytes.length));
        optimizedImages++;
      }
    } else if (
      filter === PDFName.of('FlateDecode') &&
      !decodeParms &&
      bpc === 8 &&
      (colorSpace === PDFName.of('DeviceRGB') || colorSpace === PDFName.of('DeviceGray'))
    ) {
      onProgress?.(`Mengoptimasi bitmap PDF (${optimizedImages + 1})...`);
      const channels: 1 | 3 = colorSpace === PDFName.of('DeviceGray') ? 1 : 3;
      const res = await recompressFlatePixelsToJpeg(obj.contents, width, height, channels, quality, maxSide);
      if (res && res.bytes.length < obj.contents.length) {
        (obj as unknown as { contents: Uint8Array }).contents = res.bytes;
        obj.dict.set(PDFName.of('Filter'), PDFName.of('DCTDecode'));
        obj.dict.set(PDFName.of('ColorSpace'), PDFName.of('DeviceRGB'));
        obj.dict.set(PDFName.of('Width'), PDFNumber.of(res.width));
        obj.dict.set(PDFName.of('Height'), PDFNumber.of(res.height));
        obj.dict.set(PDFName.of('Length'), PDFNumber.of(res.bytes.length));
        optimizedImages++;
      }
    }
  }

  onProgress?.('Menyusun ulang stream PDF...');
  const savedBytes = await pdfDoc.save({
    useObjectStreams: true,
    addDefaultPage: false,
    updateFieldAppearances: false,
  });

  const outBlob = new Blob([new Uint8Array(savedBytes)], { type: 'application/pdf' });

  if (outBlob.size >= file.size) {
    return {
      blob: file,
      keptOriginal: true,
      methodSummary: 'PDF sudah padat (coba mode Dokumen Scan jika PDF hasil pindaian)',
      pageCount,
    };
  }

  const parts = ['Teks vektor terjaga', 'Object streams'];
  if (optimizedImages > 0) {
    parts.push(`${optimizedImages} gambar dioptimasi`);
  }
  if (settings.stripMetadata) {
    parts.push('metadata dibersihkan');
  }

  return {
    blob: outBlob,
    keptOriginal: false,
    methodSummary: parts.join(' · '),
    pageCount,
  };
}

async function compressPdfRaster(
  file: File,
  settings: CompressionSettings,
  onProgress?: (note: string) => void
): Promise<PdfCompressionResult> {
  onProgress?.('Memuat dokumen untuk render lokal...');
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const srcPdf = await loadingTask.promise;
  const pageCount = srcPdf.numPages;

  const outPdf = await PDFDocument.create();
  if (!settings.stripMetadata) {
    outPdf.setTitle(file.name);
  }

  const scale = settings.pdfRasterDpi / 72;
  const quality = Math.max(0.5, Math.min(0.95, settings.pdfImageQuality / 100));

  for (let p = 1; p <= pageCount; p++) {
    onProgress?.(`Merender halaman ${p} / ${pageCount}...`);
    const page = await srcPdf.getPage(p);
    const origViewport = page.getViewport({ scale: 1 });
    const renderViewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(renderViewport.width));
    canvas.height = Math.max(1, Math.round(renderViewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas tidak tersedia untuk render PDF');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport: renderViewport, canvas }).promise;
    const jpgBytes = await canvasToJpegBytes(canvas, quality);
    const embeddedImg = await outPdf.embedJpg(jpgBytes);

    const newPage = outPdf.addPage([origViewport.width, origViewport.height]);
    newPage.drawImage(embeddedImg, {
      x: 0,
      y: 0,
      width: origViewport.width,
      height: origViewport.height,
    });
    page.cleanup();
  }

  await loadingTask.destroy();

  onProgress?.('Menyusun file PDF hasil...');
  const savedBytes = await outPdf.save({ useObjectStreams: true });
  const outBlob = new Blob([new Uint8Array(savedBytes)], { type: 'application/pdf' });

  if (outBlob.size >= file.size) {
    return {
      blob: file,
      keptOriginal: true,
      methodSummary: 'Ukuran asli lebih kecil (dipertahankan)',
      pageCount,
    };
  }

  return {
    blob: outBlob,
    keptOriginal: false,
    methodSummary: `Render halaman ${settings.pdfRasterDpi} DPI · kualitas ${settings.pdfImageQuality}%`,
    pageCount,
  };
}

export async function compressPdfFile(
  file: File,
  settings: CompressionSettings,
  onProgress?: (note: string) => void
): Promise<PdfCompressionResult> {
  if (settings.pdfMode === 'raster') {
    return compressPdfRaster(file, settings, onProgress);
  }
  return compressPdfSmart(file, settings, onProgress);
}
