import JSZip from 'jszip';
import {
  canvasToBMPBlob,
  canvasToICOBlob,
  supportsCanvasMimeEncoding,
} from './imageEncoders';

export { supportsCanvasMimeEncoding };

export type ImageStudioMode = 'resize' | 'compress' | 'convert' | 'edit';
export type ResolvedImageMime =
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp'
  | 'image/avif'
  | 'image/bmp'
  | 'image/x-icon';
export type OutputImageFormat = 'original' | ResolvedImageMime;
export type ResizeMode = 'none' | 'pixels' | 'percent' | 'maxEdge';
export type CropPreset = 'none' | '1:1' | '4:3' | '16:9' | '3:2' | '9:16' | 'auto';
export type WatermarkPosition = 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface ImageAdjustments {
  brightness: number; // 50..150, default 100
  contrast: number;   // 50..150, default 100
  saturation: number; // 0..200, default 100
  blur: number;       // 0..10 px, default 0
  grayscale: boolean;
  sepia: boolean;
  invert: boolean;
}

export interface ImageWatermark {
  text: string;
  opacity: number; // 0.1..1
  sizePercent: number; // 2..12 (% of min dimension)
  color: string;
  position: WatermarkPosition;
}

export interface ImageProcessOptions {
  // Transform
  rotation: 0 | 90 | 180 | 270;
  flipHorizontal: boolean;
  flipVertical: boolean;

  // Crop
  cropPreset: CropPreset;
  cropInsetPercent: number; // 0..35 uniform trim

  // Resize
  resizeMode: ResizeMode;
  targetWidth?: number;
  targetHeight?: number;
  lockAspectRatio: boolean;
  scalePercent: number; // 10..200
  maxEdge: number;      // e.g. 1920
  neverUpscale: boolean;

  // Adjustments
  adjustments: ImageAdjustments;

  // Watermark
  watermark: ImageWatermark;

  // Output & Compression
  outputFormat: OutputImageFormat;
  quality: number; // 10..100
  enableTargetSize: boolean;
  targetSizeKB: number;
  backgroundColor: string; // Used when flattening transparency to JPEG/BMP
  icoSizes: number[]; // Used when exporting .ico favicons
}

export interface LoadedImageMeta {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  width: number;
  height: number;
  previewUrl: string;
}

export interface ProcessedImageResult {
  id: string;
  sourceName: string;
  sourceSize: number;
  sourceWidth: number;
  sourceHeight: number;
  blob: Blob;
  url: string;
  outputName: string;
  outputFormat: string;
  outputSize: number;
  outputWidth: number;
  outputHeight: number;
  qualityUsed: number;
  targetReached?: boolean;
}

export const DEFAULT_ADJUSTMENTS: ImageAdjustments = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  blur: 0,
  grayscale: false,
  sepia: false,
  invert: false,
};

export const DEFAULT_WATERMARK: ImageWatermark = {
  text: '',
  opacity: 0.45,
  sizePercent: 5,
  color: '#FFFFFF',
  position: 'bottom-right',
};

export const DEFAULT_PROCESS_OPTIONS: ImageProcessOptions = {
  rotation: 0,
  flipHorizontal: false,
  flipVertical: false,
  cropPreset: 'none',
  cropInsetPercent: 0,
  resizeMode: 'none',
  targetWidth: undefined,
  targetHeight: undefined,
  lockAspectRatio: true,
  scalePercent: 100,
  maxEdge: 1920,
  neverUpscale: true,
  adjustments: { ...DEFAULT_ADJUSTMENTS },
  watermark: { ...DEFAULT_WATERMARK },
  outputFormat: 'original',
  quality: 82,
  enableTargetSize: false,
  targetSizeKB: 200,
  backgroundColor: '#FFFFFF',
  icoSizes: [16, 32, 48, 256],
};

export interface ResizePreset {
  id: string;
  label: string;
  detail: string;
  width: number;
  height: number;
}

export const RESIZE_PRESETS: ResizePreset[] = [
  { id: 'hd', label: '1080p HD', detail: '1920 × 1080', width: 1920, height: 1080 },
  { id: 'social', label: 'Social OG', detail: '1200 × 630', width: 1200, height: 630 },
  { id: 'square', label: 'Square', detail: '1080 × 1080', width: 1080, height: 1080 },
  { id: 'story', label: 'Story / Reel', detail: '1080 × 1920', width: 1080, height: 1920 },
  { id: 'web', label: 'Web 800', detail: '800 × 600', width: 800, height: 600 },
  { id: 'uhd', label: '4K UHD', detail: '3840 × 2160', width: 3840, height: 2160 },
];

export const CROP_RATIOS: { id: CropPreset; label: string; ratio?: number }[] = [
  { id: 'none', label: 'Original' },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '3:2', label: '3:2', ratio: 3 / 2 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
  { id: 'auto', label: 'Auto-trim' },
];

/**
 * Resolves the effective MIME type for encoding.
 */
export function resolveOutputMime(sourceType: string, requested: OutputImageFormat): ResolvedImageMime {
  if (requested !== 'original') return requested;
  const lower = (sourceType || '').toLowerCase();
  if (lower === 'image/png' || lower === 'image/svg+xml') return 'image/png';
  if (lower === 'image/webp') return 'image/webp';
  if (lower === 'image/avif' && supportsCanvasMimeEncoding('image/avif')) return 'image/avif';
  if (lower === 'image/bmp') return 'image/bmp';
  if (lower === 'image/x-icon' || lower === 'image/vnd.microsoft.icon') return 'image/x-icon';
  return 'image/jpeg';
}

export function isLossyFormat(mime: ResolvedImageMime): boolean {
  return mime === 'image/jpeg' || mime === 'image/webp' || mime === 'image/avif';
}

export function needsOpaqueBackground(mime: ResolvedImageMime): boolean {
  return mime === 'image/jpeg' || mime === 'image/bmp';
}

export function getExtensionForMime(mime: string): string {
  switch (mime) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/avif':
      return 'avif';
    case 'image/bmp':
      return 'bmp';
    case 'image/x-icon':
      return 'ico';
    case 'image/jpeg':
    default:
      return 'jpg';
  }
}

export function getShortFormatLabel(mime: string): string {
  switch (mime) {
    case 'image/png':
      return 'PNG';
    case 'image/webp':
      return 'WEBP';
    case 'image/avif':
      return 'AVIF';
    case 'image/bmp':
      return 'BMP';
    case 'image/x-icon':
      return 'ICO';
    case 'image/jpeg':
      return 'JPG';
    default:
      return 'IMG';
  }
}

/**
 * Formats an output filename cleanly while avoiding duplicate extensions.
 */
export function formatOutputFilename(originalName: string, mime: string, suffix?: string): string {
  const base = originalName.replace(/\.[^.]+$/, '') || 'image';
  const ext = getExtensionForMime(mime);
  const cleanSuffix = suffix ? `-${suffix}` : '';
  return `${base}${cleanSuffix}.${ext}`;
}

/**
 * Pure helper: computes a centered crop rectangle for a given aspect ratio preset.
 */
export function computeCropRect(
  sourceW: number,
  sourceH: number,
  cropPreset: CropPreset,
  cropInsetPercent = 0
): { sx: number; sy: number; sw: number; sh: number } {
  // Apply uniform edge inset first
  const insetFrac = Math.min(0.35, Math.max(0, cropInsetPercent / 100));
  const ix = Math.round(sourceW * insetFrac);
  const iy = Math.round(sourceH * insetFrac);
  let sx = ix;
  let sy = iy;
  let sw = Math.max(1, sourceW - ix * 2);
  let sh = Math.max(1, sourceH - iy * 2);

  const ratioEntry = CROP_RATIOS.find((r) => r.id === cropPreset);
  if (ratioEntry?.ratio) {
    const targetRatio = ratioEntry.ratio;
    const currentRatio = sw / sh;
    if (currentRatio > targetRatio) {
      const nextW = Math.max(1, Math.round(sh * targetRatio));
      sx += Math.floor((sw - nextW) / 2);
      sw = nextW;
    } else if (currentRatio < targetRatio) {
      const nextH = Math.max(1, Math.round(sw / targetRatio));
      sy += Math.floor((sh - nextH) / 2);
      sh = nextH;
    }
  }

  return { sx, sy, sw, sh };
}

/**
 * Pure helper: computes final output pixel dimensions respecting resize mode,
 * aspect-ratio lock, and no-upscale constraint.
 */
export function computeOutputDimensions(
  croppedW: number,
  croppedH: number,
  options: Pick<ImageProcessOptions, 'resizeMode' | 'targetWidth' | 'targetHeight' | 'lockAspectRatio' | 'scalePercent' | 'maxEdge' | 'neverUpscale'>
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(croppedW));
  const safeH = Math.max(1, Math.round(croppedH));
  const aspect = safeW / safeH;

  let outW = safeW;
  let outH = safeH;

  if (options.resizeMode === 'percent') {
    const factor = Math.max(0.05, Math.min(4, options.scalePercent / 100));
    outW = Math.max(1, Math.round(safeW * factor));
    outH = Math.max(1, Math.round(safeH * factor));
  } else if (options.resizeMode === 'maxEdge') {
    const limit = Math.max(16, Math.round(options.maxEdge || 1920));
    const currentMax = Math.max(safeW, safeH);
    if (currentMax > limit || (!options.neverUpscale && currentMax < limit)) {
      const factor = limit / currentMax;
      outW = Math.max(1, Math.round(safeW * factor));
      outH = Math.max(1, Math.round(safeH * factor));
    }
  } else if (options.resizeMode === 'pixels') {
    const reqW = options.targetWidth && options.targetWidth > 0 ? Math.round(options.targetWidth) : undefined;
    const reqH = options.targetHeight && options.targetHeight > 0 ? Math.round(options.targetHeight) : undefined;

    if (reqW && reqH) {
      if (options.lockAspectRatio) {
        const fitFactor = Math.min(reqW / safeW, reqH / safeH);
        outW = Math.max(1, Math.round(safeW * fitFactor));
        outH = Math.max(1, Math.round(safeH * fitFactor));
      } else {
        outW = reqW;
        outH = reqH;
      }
    } else if (reqW) {
      outW = reqW;
      outH = options.lockAspectRatio ? Math.max(1, Math.round(reqW / aspect)) : safeH;
    } else if (reqH) {
      outH = reqH;
      outW = options.lockAspectRatio ? Math.max(1, Math.round(reqH * aspect)) : safeW;
    }
  }

  if (options.neverUpscale && options.resizeMode !== 'percent') {
    if (outW > safeW || outH > safeH) {
      const downFactor = Math.min(safeW / outW, safeH / outH);
      outW = Math.max(1, Math.round(outW * downFactor));
      outH = Math.max(1, Math.round(outH * downFactor));
    }
  }

  return { width: outW, height: outH };
}

/**
 * Loads an image File into an HTMLImageElement.
 */
export function loadImageElement(file: File | Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode this image file. Try a standard JPG, PNG, or WebP.'));
    };
    img.src = url;
  });
}

/**
 * Loads file metadata and creates a preview URL (caller is responsible for revoking previewUrl).
 */
export async function loadImageMeta(file: File): Promise<LoadedImageMeta> {
  const previewUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Unable to read "${file.name}".`));
      el.src = previewUrl;
    });

    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      file,
      name: file.name,
      size: file.size,
      type: file.type || 'image/jpeg',
      width: img.naturalWidth,
      height: img.naturalHeight,
      previewUrl,
    };
  } catch (err) {
    URL.revokeObjectURL(previewUrl);
    throw err;
  }
}

function buildFilterString(adj: ImageAdjustments): string {
  const parts: string[] = [];
  if (adj.brightness !== 100) parts.push(`brightness(${adj.brightness}%)`);
  if (adj.contrast !== 100) parts.push(`contrast(${adj.contrast}%)`);
  if (adj.saturation !== 100) parts.push(`saturate(${adj.saturation}%)`);
  if (adj.blur > 0) parts.push(`blur(${adj.blur}px)`);
  if (adj.grayscale) parts.push('grayscale(100%)');
  if (adj.sepia) parts.push('sepia(100%)');
  if (adj.invert) parts.push('invert(100%)');
  return parts.length > 0 ? parts.join(' ') : 'none';
}

function detectAutoTrimBounds(
  canvas: HTMLCanvasElement
): { sx: number; sy: number; sw: number; sh: number } | null {
  const w = canvas.width;
  const h = canvas.height;
  const scanScale = Math.min(1, 500 / Math.max(w, h));
  const scanW = Math.max(8, Math.round(w * scanScale));
  const scanH = Math.max(8, Math.round(h * scanScale));

  const scanCanvas = document.createElement('canvas');
  scanCanvas.width = scanW;
  scanCanvas.height = scanH;
  const sCtx = scanCanvas.getContext('2d');
  if (!sCtx) return null;

  sCtx.drawImage(canvas, 0, 0, scanW, scanH);
  const data = sCtx.getImageData(0, 0, scanW, scanH).data;

  const refR = data[0];
  const refG = data[1];
  const refB = data[2];
  const refA = data[3];

  const isBg = (idx: number) => {
    const a = data[idx + 3];
    if (refA < 20 && a < 20) return true;
    const diff =
      Math.abs(data[idx] - refR) +
      Math.abs(data[idx + 1] - refG) +
      Math.abs(data[idx + 2] - refB) +
      Math.abs(a - refA);
    return diff < 48;
  };

  let minX = scanW;
  let maxX = 0;
  let minY = scanH;
  let maxY = 0;

  for (let y = 0; y < scanH; y++) {
    for (let x = 0; x < scanW; x++) {
      const idx = (y * scanW + x) * 4;
      if (!isBg(idx)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const bw = maxX - minX;
  const bh = maxY - minY;
  if (bw <= 12 || bh <= 12 || (bw > scanW * 0.97 && bh > scanH * 0.97)) {
    return null;
  }

  const pad = Math.max(4, Math.round(Math.min(w, h) * 0.01));
  const sx = Math.max(0, Math.floor(minX / scanScale) - pad);
  const sy = Math.max(0, Math.floor(minY / scanScale) - pad);
  const ex = Math.min(w, Math.ceil((maxX + 1) / scanScale) + pad);
  const ey = Math.min(h, Math.ceil((maxY + 1) / scanScale) + pad);

  return { sx, sy, sw: Math.max(1, ex - sx), sh: Math.max(1, ey - sy) };
}

function drawWatermark(ctx: CanvasRenderingContext2D, w: number, h: number, wm: ImageWatermark): void {
  const text = wm.text.trim();
  if (!text) return;

  const fontSize = Math.max(12, Math.round((Math.min(w, h) * wm.sizePercent) / 100));
  const margin = Math.max(12, Math.round(Math.min(w, h) * 0.04));

  ctx.save();
  ctx.globalAlpha = Math.max(0.05, Math.min(1, wm.opacity));
  ctx.font = `600 ${fontSize}px "Space Grotesk", "Inter Variable", system-ui, sans-serif`;
  ctx.fillStyle = wm.color || '#FFFFFF';

  let x: number;
  let y: number;

  switch (wm.position) {
    case 'top-left':
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      x = margin;
      y = margin;
      break;
    case 'top-right':
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      x = w - margin;
      y = margin;
      break;
    case 'bottom-left':
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      x = margin;
      y = h - margin;
      break;
    case 'bottom-right':
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      x = w - margin;
      y = h - margin;
      break;
    case 'center':
    default:
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      x = w / 2;
      y = h / 2;
      break;
  }

  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = Math.max(2, Math.round(fontSize * 0.14));
  ctx.fillText(text, x, y);
  ctx.restore();
}

function canvasToBlobAsync(
  canvas: HTMLCanvasElement,
  mime: ResolvedImageMime,
  quality: number,
  backgroundColor = '#FFFFFF',
  icoSizes: number[] = [16, 32, 48, 256]
): Promise<Blob> {
  if (mime === 'image/bmp') {
    return Promise.resolve(canvasToBMPBlob(canvas, backgroundColor));
  }
  if (mime === 'image/x-icon') {
    return canvasToICOBlob(canvas, icoSizes);
  }
  if (mime === 'image/avif' && !supportsCanvasMimeEncoding('image/avif')) {
    return Promise.reject(new Error('AVIF encoding is not supported by this browser. Try WebP or JPG instead.'));
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode processed image.'));
          return;
        }
        resolve(blob);
      },
      mime,
      mime === 'image/png' ? undefined : Math.max(0.05, Math.min(1, quality))
    );
  });
}

function deriveSuffix(options: ImageProcessOptions, activeMode: ImageStudioMode): string {
  switch (activeMode) {
    case 'resize':
      return 'resized';
    case 'compress':
      return 'compressed';
    case 'convert':
      return 'converted';
    case 'edit':
    default:
      return options.cropPreset !== 'none' ? 'cropped' : 'edited';
  }
}

/**
 * Full client-side image processing pipeline.
 * Runs 100% locally via HTML5 Canvas (automatically strips EXIF / GPS metadata).
 */
export async function processImage(
  meta: LoadedImageMeta,
  options: ImageProcessOptions,
  activeMode: ImageStudioMode = 'edit'
): Promise<ProcessedImageResult> {
  const img = await loadImageElement(meta.file);

  // 1. Transform stage (rotate + flip)
  const swap = options.rotation === 90 || options.rotation === 270;
  const rotW = swap ? img.naturalHeight : img.naturalWidth;
  const rotH = swap ? img.naturalWidth : img.naturalHeight;

  const transformCanvas = document.createElement('canvas');
  transformCanvas.width = rotW;
  transformCanvas.height = rotH;
  const tCtx = transformCanvas.getContext('2d');
  if (!tCtx) throw new Error('Canvas 2D context is unavailable in this browser.');

  tCtx.save();
  tCtx.translate(rotW / 2, rotH / 2);
  if (options.rotation !== 0) {
    tCtx.rotate((options.rotation * Math.PI) / 180);
  }
  tCtx.scale(options.flipHorizontal ? -1 : 1, options.flipVertical ? -1 : 1);
  tCtx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  tCtx.restore();

  // 2. Crop stage
  let crop = computeCropRect(rotW, rotH, options.cropPreset === 'auto' ? 'none' : options.cropPreset, options.cropInsetPercent);
  if (options.cropPreset === 'auto') {
    const trimmed = detectAutoTrimBounds(transformCanvas);
    if (trimmed) crop = trimmed;
  }

  // 3. Output dimensions
  const { width: outW, height: outH } = computeOutputDimensions(crop.sw, crop.sh, options);
  const outMime = resolveOutputMime(meta.type, options.outputFormat);

  const renderAtScale = (w: number, h: number): HTMLCanvasElement => {
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(w));
    out.height = Math.max(1, Math.round(h));
    const ctx = out.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable.');

    // Flatten transparent backgrounds when outputting JPEG or BMP
    if (needsOpaqueBackground(outMime)) {
      ctx.fillStyle = options.backgroundColor || '#FFFFFF';
      ctx.fillRect(0, 0, out.width, out.height);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.filter = buildFilterString(options.adjustments);
    ctx.drawImage(transformCanvas, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, out.width, out.height);
    ctx.filter = 'none';

    if (options.watermark.text.trim()) {
      drawWatermark(ctx, out.width, out.height, options.watermark);
    }

    return out;
  };

  let finalCanvas = renderAtScale(outW, outH);
  let qualityUsed = options.quality;
  let blob: Blob;
  let targetReached: boolean | undefined;

  if (options.enableTargetSize && isLossyFormat(outMime) && options.targetSizeKB > 0) {
    const targetBytes = options.targetSizeKB * 1024;
    let bestBlob: Blob | null = null;
    let bestQ = 82;

    // Binary search quality first (keeping target dimensions intact)
    let low = 0.12;
    let high = 0.96;
    for (let i = 0; i < 6; i++) {
      const mid = (low + high) / 2;
      const attempt = await canvasToBlobAsync(finalCanvas, outMime, mid, options.backgroundColor, options.icoSizes);
      if (attempt.size <= targetBytes) {
        bestBlob = attempt;
        bestQ = Math.round(mid * 100);
        low = mid;
      } else {
        high = mid;
      }
    }

    if (bestBlob) {
      blob = bestBlob;
      qualityUsed = bestQ;
      targetReached = true;
    } else {
      // Quality floor wasn't enough — gently downscale
      const floorAttempt = await canvasToBlobAsync(finalCanvas, outMime, 0.25, options.backgroundColor, options.icoSizes);
      blob = floorAttempt;
      qualityUsed = 25;
      targetReached = floorAttempt.size <= targetBytes;

      if (!targetReached) {
        for (const factor of [0.85, 0.7, 0.55, 0.42]) {
          const scaled = renderAtScale(outW * factor, outH * factor);
          const scaledBlob = await canvasToBlobAsync(scaled, outMime, 0.55, options.backgroundColor, options.icoSizes);
          finalCanvas = scaled;
          blob = scaledBlob;
          qualityUsed = 55;
          if (scaledBlob.size <= targetBytes) {
            targetReached = true;
            break;
          }
        }
      }
    }
  } else {
    blob = await canvasToBlobAsync(
      finalCanvas,
      outMime,
      options.quality / 100,
      options.backgroundColor,
      options.icoSizes
    );
  }

  const outputName = formatOutputFilename(meta.name, outMime, deriveSuffix(options, activeMode));
  const url = URL.createObjectURL(blob);

  return {
    id: meta.id,
    sourceName: meta.name,
    sourceSize: meta.size,
    sourceWidth: meta.width,
    sourceHeight: meta.height,
    blob,
    url,
    outputName,
    outputFormat: outMime,
    outputSize: blob.size,
    outputWidth: finalCanvas.width,
    outputHeight: finalCanvas.height,
    qualityUsed,
    targetReached,
  };
}

/**
 * Bundles multiple processed images into a downloadable ZIP archive.
 */
export async function createImagesZip(results: ProcessedImageResult[]): Promise<Blob> {
  const zip = new JSZip();
  const seenNames = new Map<string, number>();

  for (const item of results) {
    let name = item.outputName;
    const count = seenNames.get(name) || 0;
    if (count > 0) {
      const dotIdx = name.lastIndexOf('.');
      name = dotIdx > 0
        ? `${name.slice(0, dotIdx)}-${count + 1}${name.slice(dotIdx)}`
        : `${name}-${count + 1}`;
    }
    seenNames.set(item.outputName, count + 1);
    zip.file(name, item.blob);
  }

  return zip.generateAsync({ type: 'blob' });
}
