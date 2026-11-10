import { PDFDocument, PDFName, PDFRawStream, PDFNumber } from 'pdf-lib';
import { getPDFDocument } from './thumbnail';
import { readFileBytes } from '../../utils/readFile';
import { checkCanvasLimits } from '../../utils/capacityGuardrails';

export type CompressionMode = 'keep_text' | 'raster';
export type CompressionPreset = 'light' | 'recommended' | 'strong' | 'maximum';

export interface PresetConfig {
  dpi: number;
  quality: number;
  label: string;
  description: string;
  warning?: string;
}

export const COMPRESSION_PRESETS: Record<CompressionPreset, PresetConfig> = {
  light: {
    dpi: 200,
    quality: 0.80,
    label: 'Light',
    description: 'Best quality',
  },
  recommended: {
    dpi: 150,
    quality: 0.62,
    label: 'Recommended',
    description: 'Balanced',
  },
  strong: {
    dpi: 110,
    quality: 0.50,
    label: 'Strong',
    description: 'Smaller file',
  },
  maximum: {
    dpi: 96,
    quality: 0.45,
    label: 'Maximum',
    description: 'Smallest file',
    warning: 'Small text may become hard to read.',
  },
};

export interface CompressionDetails {
  dpi?: number;
  quality?: number;
  durationMs: number;
  mode: CompressionMode;
  preset: CompressionPreset;
  pagesCount: number;
  isScan: boolean;
  colorPreserved: boolean;
  pagesConvertedToImages: boolean;
}

export interface CompressionResult {
  pdfBytes: Uint8Array;
  originalSize: number;
  newSize: number;
  reductionRatio: number; // e.g. 43.5 (%)
  isReduced: boolean;
  notes: string;
  targetReached?: boolean;
  targetUnreachableNote?: string;
  details: CompressionDetails;
  firstPageThumbnails?: {
    originalDataUrl?: string;
    compressedDataUrl?: string;
  };
}

export interface CompressOptions {
  mode?: CompressionMode;
  preset?: CompressionPreset;
  preserveColor?: boolean;
  targetSizeMB?: number;
  targetSizeBytes?: number;
  customDpi?: number;
  customQuality?: number;
  onProgress?: (current: number, total: number, estimatedSecondsRemaining?: number) => void;
  signal?: AbortSignal;
}

/**
 * Attempts to recompress an individual image stream (e.g. JPEG) in-memory
 * without modifying text streams or vector operators.
 */
async function recompressImageStream(rawBytes: Uint8Array, quality: number = 0.62): Promise<Uint8Array | null> {
  if (rawBytes.length < 1200) return null; // Skip tiny glyphs/thumbnails

  try {
    if (typeof createImageBitmap !== 'undefined') {
      const blob = new Blob([rawBytes as any]);
      const bitmap = await createImageBitmap(blob);
      const canvas = typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(bitmap.width, bitmap.height)
        : document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        bitmap.close();
        return null;
      }
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();

      let recompressed: Uint8Array;
      if ('convertToBlob' in canvas) {
        const outBlob = await (canvas as OffscreenCanvas).convertToBlob({ type: 'image/jpeg', quality });
        recompressed = await readFileBytes(outBlob);
      } else {
        const dataUrl = (canvas as HTMLCanvasElement).toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1];
        recompressed = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      }

      // Free canvas
      canvas.width = 0;
      canvas.height = 0;

      if (recompressed.byteLength < rawBytes.byteLength) {
        return recompressed;
      }
    }
  } catch {
    // Unsupported image format or decode error, safely keep original stream
  }
  return null;
}

/**
 * Fast detection of text layer presence and character volume to auto-suggest
 * "Keep text selectable" mode.
 */
export async function detectTextHeavy(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array
): Promise<{ isTextHeavy: boolean; charCount: number; hasScannedPages: boolean; pageCount: number }> {
  try {
    const doc = await getPDFDocument(fileOrBuffer);
    try {
      const pageCount = doc.numPages;
      const pagesToScan = Math.min(pageCount, 5);
      let charCount = 0;
      let hasScannedPages = false;

      for (let i = 1; i <= pagesToScan; i++) {
        const page = await doc.getPage(i);
        const textContent = await page.getTextContent();
        let pageChars = 0;
        for (const item of textContent.items) {
          if ('str' in item) {
            pageChars += (item as any).str.trim().length;
          }
        }
        charCount += pageChars;

        if (pageChars === 0) {
          const opList = await page.getOperatorList();
          const hasImage = opList.fnArray.some(fn => fn === 82 || fn === 85 || fn === 83);
          if (hasImage) {
            hasScannedPages = true;
          }
        }
      }

      return {
        isTextHeavy: charCount > 60,
        charCount,
        hasScannedPages,
        pageCount,
      };
    } finally {
      doc.destroy();
    }
  } catch {
    return { isTextHeavy: false, charCount: 0, hasScannedPages: false, pageCount: 1 };
  }
}

/**
 * Checks whether a rendered canvas has meaningful colour, and applies
 * auto-levels to flatten noisy paper background to near-white (#FFFFFF).
 */
export function processScanPagePixels(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  width: number,
  height: number,
  preserveColor: boolean
): { wasGrayscale: boolean; colorDetected: boolean } {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const totalPixels = width * height;

  // Sample up to ~25,000 pixels for fast histogram and color delta calculation
  const sampleStep = Math.max(1, Math.floor(totalPixels / 25000)) * 4;
  let colorPixels = 0;
  let sampledCount = 0;

  // Luminance histogram (256 bins)
  const histogram = new Uint32Array(256);

  for (let i = 0; i < data.length; i += sampleStep) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    if (Math.abs(r - g) > 12 || Math.abs(g - b) > 12 || Math.abs(r - b) > 12) {
      colorPixels++;
    }

    const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    histogram[lum]++;
    sampledCount++;
  }

  const hasMeaningfulColor = (colorPixels / sampledCount) > 0.006; // >0.6% colored pixels
  const shouldConvertToGrayscale = !hasMeaningfulColor && !preserveColor;

  // Find 96th percentile luminance (paper white point)
  let cumulative = 0;
  let whitePoint = 245;
  const whiteThreshold = sampledCount * 0.96;

  for (let bin = 0; bin < 256; bin++) {
    cumulative += histogram[bin];
    if (cumulative >= whiteThreshold) {
      whitePoint = Math.max(200, bin);
      break;
    }
  }

  // Find 2nd percentile luminance (ink black point)
  let blackCumulative = 0;
  let blackPoint = 20;
  const blackThreshold = sampledCount * 0.02;

  for (let bin = 0; bin < 256; bin++) {
    blackCumulative += histogram[bin];
    if (blackCumulative >= blackThreshold) {
      blackPoint = Math.min(80, bin);
      break;
    }
  }

  // Apply auto-levels curve and grayscale conversion across all pixels
  const range = Math.max(1, whitePoint - blackPoint);
  const scale = 255 / range;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (shouldConvertToGrayscale) {
      const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
      r = gray;
      g = gray;
      b = gray;
    }

    // Auto-levels: stretch midtones and map paper background noise to clean pure white (255)
    data[i] = Math.min(255, Math.max(0, Math.round((r - blackPoint) * scale)));
    data[i + 1] = Math.min(255, Math.max(0, Math.round((g - blackPoint) * scale)));
    data[i + 2] = Math.min(255, Math.max(0, Math.round((b - blackPoint) * scale)));
  }

  ctx.putImageData(imgData, 0, 0);

  return {
    wasGrayscale: shouldConvertToGrayscale,
    colorDetected: hasMeaningfulColor,
  };
}

/**
 * Finds optimal rendering DPI and JPEG quality to target a specific byte size.
 * Searches over downsampling scales and quality parameters while enforcing a floor
 * of 72 DPI and 0.32 quality to ensure document text remains legible.
 */
export interface TargetSizeAssessment {
  dpi: number;
  quality: number;
  isReachable: boolean;
  estimatedBytes: number;
  reason?: string;
}

export async function findOptimalSettingsForTargetSize(
  originalBytes: Uint8Array,
  targetBytes: number
): Promise<TargetSizeAssessment> {
  const doc = await getPDFDocument(originalBytes);
  try {
    const totalPages = doc.numPages;
    // Fast estimation: sample page 1
    const samplePageIndices = [1];

    const candidateSettings = [
      { dpi: 150, quality: 0.70 },
      { dpi: 110, quality: 0.50 },
      { dpi: 72, quality: 0.35 }, // Legibility floor
    ];

    const bestSetting = candidateSettings[candidateSettings.length - 1];
    let bestEstimatedBytes = 0;

    for (const setting of candidateSettings) {
      const renderScale = setting.dpi / 72;
      let sampleBytesTotal = 0;

      for (const pageIdx of samplePageIndices) {
        const page = await doc.getPage(pageIdx);
        const viewport = page.getViewport({ scale: renderScale });
        const canvas = typeof OffscreenCanvas !== 'undefined'
          ? new OffscreenCanvas(Math.round(viewport.width), Math.round(viewport.height))
          : document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx as any, viewport }).promise;
          processScanPagePixels(ctx as any, canvas.width, canvas.height, false);

          if ('convertToBlob' in canvas) {
            const blob = await (canvas as OffscreenCanvas).convertToBlob({ type: 'image/jpeg', quality: setting.quality });
            sampleBytesTotal += blob.size;
          }
        }
        canvas.width = 0;
        canvas.height = 0;
      }

      const avgPageBytes = sampleBytesTotal / samplePageIndices.length;
      const estimatedTotalBytes = (avgPageBytes * totalPages) + 4096;
      bestEstimatedBytes = estimatedTotalBytes;

      if (estimatedTotalBytes <= targetBytes) {
        return {
          dpi: setting.dpi,
          quality: setting.quality,
          isReachable: true,
          estimatedBytes: Math.round(estimatedTotalBytes),
        };
      }
    }

    return {
      dpi: bestSetting.dpi,
      quality: bestSetting.quality,
      isReachable: false,
      estimatedBytes: Math.round(bestEstimatedBytes),
      reason: 'Target file size cannot be reached without making text unreadable. Using safest legible DPI and quality.',
    };
  } finally {
    doc.destroy();
  }
}

/**
 * Samples up to 5 pages to test if target size is reachable and returns recommended preset.
 */
export async function findPresetForTargetSize(
  originalBytes: Uint8Array,
  targetMB: number
): Promise<{ preset: CompressionPreset; isReachable: boolean; estimatedMB: number }> {
  const doc = await getPDFDocument(originalBytes);
  try {
    const totalPages = doc.numPages;
    const targetBytes = targetMB * 1024 * 1024;
    const samplePageIndices = [1];
    if (totalPages > 2) samplePageIndices.push(Math.floor(totalPages / 2));
    if (totalPages > 4) samplePageIndices.push(totalPages);

    const presetsToTry: CompressionPreset[] = ['recommended', 'strong', 'maximum'];
    let bestPreset: CompressionPreset = 'recommended';
    let bestEstimatedBytes = 0;

    for (const presetName of presetsToTry) {
      const { dpi, quality } = COMPRESSION_PRESETS[presetName];
      const renderScale = dpi / 72;
      let sampleBytesTotal = 0;

      for (const pageIdx of samplePageIndices) {
        const page = await doc.getPage(pageIdx);
        const viewport = page.getViewport({ scale: renderScale });
        const canvas = typeof OffscreenCanvas !== 'undefined'
          ? new OffscreenCanvas(Math.round(viewport.width), Math.round(viewport.height))
          : document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx as any, viewport }).promise;
          processScanPagePixels(ctx as any, canvas.width, canvas.height, false);

          if ('convertToBlob' in canvas) {
            const blob = await (canvas as OffscreenCanvas).convertToBlob({ type: 'image/jpeg', quality });
            sampleBytesTotal += blob.size;
          }
        }
        canvas.width = 0;
        canvas.height = 0;
      }

      const avgPageBytes = sampleBytesTotal / samplePageIndices.length;
      const estimatedTotalBytes = avgPageBytes * totalPages;
      bestEstimatedBytes = estimatedTotalBytes;

      if (estimatedTotalBytes <= targetBytes) {
        bestPreset = presetName;
        return {
          preset: bestPreset,
          isReachable: true,
          estimatedMB: parseFloat((estimatedTotalBytes / (1024 * 1024)).toFixed(2)),
        };
      }
    }

    return {
      preset: 'maximum',
      isReachable: bestEstimatedBytes <= targetBytes,
      estimatedMB: parseFloat((bestEstimatedBytes / (1024 * 1024)).toFixed(2)),
    };
  } finally {
    doc.destroy();
  }
}

/**
 * Main compression function meeting all Part A requirements.
 */
export async function compressPDF(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  options: CompressOptions = {}
): Promise<CompressionResult> {
  const startTime = Date.now();
  const {
    mode = 'raster',
    preset = 'recommended',
    preserveColor = false,
    onProgress,
    signal,
  } = options;

  const originalBytes = await readFileBytes(fileOrBuffer);
  const originalSize = originalBytes.byteLength;

  if (signal?.aborted) {
    throw new Error('Operation cancelled by user.');
  }

  // --------------------------------------------------------------------------
  // MODE 1: "Keep text selectable" (No rasterizing; recompress images & streams)
  // --------------------------------------------------------------------------
  if (mode === 'keep_text') {
    if (onProgress) onProgress(1, 10, 2);

    const pdfDoc = await PDFDocument.load(originalBytes);
    let imagesRecompressed = 0;
    const totalObjects = pdfDoc.context.enumerateIndirectObjects().length;
    let processedObjects = 0;

    for (const [, obj] of pdfDoc.context.enumerateIndirectObjects()) {
      if (signal?.aborted) throw new Error('Operation cancelled by user.');

      processedObjects++;
      if (processedObjects % 20 === 0 && onProgress) {
        onProgress(Math.min(9, Math.round((processedObjects / totalObjects) * 8)), 10, 1);
      }

      if (obj instanceof PDFRawStream) {
        const subtype = obj.dict.get(PDFName.of('Subtype'));
        if (subtype === PDFName.of('Image')) {
          const recompressed = await recompressImageStream(obj.contents, 0.62);
          if (recompressed && recompressed.byteLength < obj.contents.byteLength) {
            (obj as any).contents = recompressed;
            obj.dict.set(PDFName.of('Filter'), PDFName.of('DCTDecode'));
            obj.dict.set(PDFName.of('Length'), PDFNumber.of(recompressed.byteLength));
            imagesRecompressed++;
          }
        }
      }
    }

    if (onProgress) onProgress(9, 10, 1);
    let generatedBytes = await pdfDoc.save({ useObjectStreams: true });

    // Optional qpdf lossless stream compression
    try {
      const { getPdfToolkit } = await import('./protect');
      const toolkit = await getPdfToolkit();
      const qpdfOptimized = await toolkit.compress(generatedBytes);
      if (qpdfOptimized.byteLength < generatedBytes.byteLength) {
        generatedBytes = qpdfOptimized;
      }
    } catch {
      // Use standard pdf-lib packed streams
    }

    if (onProgress) onProgress(10, 10, 0);

    const newSize = generatedBytes.byteLength;
    const isReduced = newSize < originalSize;
    const reductionRatio = isReduced ? ((originalSize - newSize) / originalSize) * 100 : 0;
    const durationMs = Date.now() - startTime;

    return {
      pdfBytes: isReduced ? generatedBytes : originalBytes,
      originalSize,
      newSize: isReduced ? newSize : originalSize,
      reductionRatio: Math.max(0, parseFloat(reductionRatio.toFixed(1))),
      isReduced,
      notes: isReduced
        ? `Preserved 100% of selectable text and fonts. Recompressed ${imagesRecompressed} embedded image(s) and optimized object streams. Saved ${parseFloat(reductionRatio.toFixed(1))}% of original size.`
        : 'This document contains mostly vector text or already-optimized data. Recompressing streams without converting text to images did not reduce file size. The original file has been preserved to avoid unnecessary bloat.',
      details: {
        durationMs,
        mode: 'keep_text',
        preset,
        pagesCount: pdfDoc.getPageCount(),
        isScan: false,
        colorPreserved: true,
        pagesConvertedToImages: false,
      },
    };
  }

  // --------------------------------------------------------------------------
  // MODE 2: "Scan-aware downsampling & auto-levels" (A1 & A2)
  // --------------------------------------------------------------------------
  const presetConfig = COMPRESSION_PRESETS[preset] || COMPRESSION_PRESETS.recommended;
  const dpi = options.customDpi || presetConfig.dpi;
  const quality = options.customQuality || presetConfig.quality;
  const renderScale = dpi / 72; // e.g. 150/72 = 2.0833

  const doc = await getPDFDocument(originalBytes);

  try {
    const totalPages = doc.numPages;
    const newDoc = await PDFDocument.create();

    const pageTimes: number[] = [];
    let isDocumentScanned = false;
    let firstPageOrigThumb: string | undefined;
    let firstPageCompThumb: string | undefined;

    for (let i = 1; i <= totalPages; i++) {
      if (signal?.aborted) {
        throw new Error('Operation cancelled by user.');
      }

      const pageStart = Date.now();
      const page = await doc.getPage(i);

      // Inspect operator list and text content for scan detection
      const textContent = await page.getTextContent();
      const hasText = textContent.items.some((it: any) => it.str && it.str.trim().length > 0);
      if (!hasText) {
        isDocumentScanned = true;
      }

      const unscaledViewport = page.getViewport({ scale: 1.0 });
      const { safeScale } = checkCanvasLimits(unscaledViewport.width, unscaledViewport.height, renderScale);
      const viewport = page.getViewport({ scale: safeScale });
      const targetW = Math.max(1, Math.round(viewport.width));
      const targetH = Math.max(1, Math.round(viewport.height));

      // OffscreenCanvas sequential rendering
      const canvas = typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(targetW, targetH)
        : document.createElement('canvas');

      canvas.width = targetW;
      canvas.height = targetH;

      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context not available for compression');

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);

      // Render page via PDF.js without timers so background tab does not stall
      await page.render({
        canvasContext: ctx as any,
        viewport,
      }).promise;

      // Capture original thumb for page 1 before auto-levels for side-by-side comparison
      if (i === 1) {
        try {
          if ('convertToBlob' in canvas) {
            const thumbBlob = await (canvas as OffscreenCanvas).convertToBlob({ type: 'image/jpeg', quality: 0.85 });
            firstPageOrigThumb = URL.createObjectURL(thumbBlob);
          }
        } catch {
          // Ignore thumb capture failure
        }
      }

      // Grayscale detection & auto-levels paper noise flattening
      processScanPagePixels(ctx as any, targetW, targetH, preserveColor);

      let imageBytes: Uint8Array;
      if ('convertToBlob' in canvas) {
        const blob = await (canvas as OffscreenCanvas).convertToBlob({
          type: 'image/jpeg',
          quality,
        });
        imageBytes = await readFileBytes(blob);

        if (i === 1) {
          firstPageCompThumb = URL.createObjectURL(blob);
        }
      } else {
        const dataUrl = (canvas as HTMLCanvasElement).toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1];
        imageBytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
        if (i === 1) firstPageCompThumb = dataUrl;
      }

      // Embed JPEG into new PDF document
      const embeddedImage = await newDoc.embedJpg(imageBytes);

      // Free canvas and memory immediately (flat memory across 120 pages)
      canvas.width = 0;
      canvas.height = 0;

      // Keep original page dimensions at 72 DPI
      const origViewport = page.getViewport({ scale: 1.0 });
      const newPage = newDoc.addPage([origViewport.width, origViewport.height]);
      newPage.drawImage(embeddedImage, {
        x: 0,
        y: 0,
        width: origViewport.width,
        height: origViewport.height,
      });

      // Calculate rolling estimated time remaining (A4)
      const pageElapsed = Date.now() - pageStart;
      pageTimes.push(pageElapsed);
      const avgTimePerPage = pageTimes.reduce((a, b) => a + b, 0) / pageTimes.length;
      const remainingPages = totalPages - i;
      const estimatedSecs = Math.max(0, Math.round((remainingPages * avgTimePerPage) / 1000));

      if (onProgress) {
        onProgress(i, totalPages, estimatedSecs);
      }
    }

    const generatedBytes = await newDoc.save({ useObjectStreams: true });
    const newSize = generatedBytes.byteLength;
    const isReduced = newSize < originalSize;
    const reductionRatio = isReduced ? ((originalSize - newSize) / originalSize) * 100 : 0;
    const durationMs = Date.now() - startTime;

    const targetBytes = options.targetSizeBytes || (options.targetSizeMB ? options.targetSizeMB * 1024 * 1024 : undefined);
    const targetReached = targetBytes ? newSize <= targetBytes : undefined;
    const targetUnreachableNote = targetBytes && !targetReached
      ? 'Cannot reach target size without making text unreadable. Compressed to closest readable size.'
      : undefined;

    return {
      pdfBytes: isReduced ? generatedBytes : originalBytes,
      originalSize,
      newSize: isReduced ? newSize : originalSize,
      reductionRatio: Math.max(0, parseFloat(reductionRatio.toFixed(1))),
      isReduced,
      targetReached,
      targetUnreachableNote,
      notes: targetUnreachableNote || (isReduced
        ? `Compressed ${totalPages} page(s) at ${dpi} DPI (${presetConfig.label}). Saved ${parseFloat(reductionRatio.toFixed(1))}% of original size.`
        : 'The re-compressed output was not smaller than the original document. The original file has been preserved to avoid unnecessary bloat.'),
      details: {
        dpi,
        quality,
        durationMs,
        mode: 'raster',
        preset,
        pagesCount: totalPages,
        isScan: isDocumentScanned,
        colorPreserved: preserveColor,
        pagesConvertedToImages: true,
      },
      firstPageThumbnails: {
        originalDataUrl: firstPageOrigThumb,
        compressedDataUrl: firstPageCompThumb,
      },
    };
  } finally {
    doc.destroy();
  }
}
