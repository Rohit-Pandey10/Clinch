import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import {
  MacFileKind,
  detectMacFileKind,
  getMacKindLabel,
  parseIcnsFrames,
  replaceFileExtension,
  selectIWorkPreviewPath,
} from './macFormats';
import { canvasToICOBlob } from '../image/imageEncoders';

export type MacOutputFormat = 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf' | 'image/x-icon';

export interface MacConversionOptions {
  outputFormat: MacOutputFormat;
  quality: number; // 10..100
  backgroundColor: string; // Used when flattening transparency to JPG
}

export interface MacConversionResult {
  id: string;
  sourceName: string;
  sourceSize: number;
  sourceKind: MacFileKind;
  sourceKindLabel: string;
  blob: Blob;
  url: string;
  outputName: string;
  outputMime: string;
  outputSize: number;
  pageCount?: number;
  note?: string;
  extraFiles?: { name: string; blob: Blob }[]; // e.g. extra TIFF pages or ICNS sizes
}

export async function inspectMacFile(file: File): Promise<{ kind: MacFileKind; label: string }> {
  const headerBuf = await file.slice(0, 64).arrayBuffer();
  const kind = detectMacFileKind(file.name, new Uint8Array(headerBuf));
  return { kind, label: getMacKindLabel(kind) };
}

function getExtForOutput(format: MacOutputFormat): string {
  switch (format) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'application/pdf':
      return 'pdf';
    case 'image/x-icon':
      return 'ico';
    case 'image/jpeg':
    default:
      return 'jpg';
  }
}

function loadBlobAsImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Browser could not decode image.'));
    };
    img.src = url;
  });
}

function canvasToImageBlob(
  canvas: HTMLCanvasElement,
  format: 'image/jpeg' | 'image/png' | 'image/webp',
  quality: number,
  bgColor = '#FFFFFF'
): Promise<Blob> {
  const out = document.createElement('canvas');
  out.width = canvas.width;
  out.height = canvas.height;
  const ctx = out.getContext('2d');
  if (!ctx) return Promise.reject(new Error('Canvas 2D context is unavailable.'));

  if (format === 'image/jpeg') {
    ctx.fillStyle = bgColor || '#FFFFFF';
    ctx.fillRect(0, 0, out.width, out.height);
  }
  ctx.drawImage(canvas, 0, 0);

  return new Promise((resolve, reject) => {
    out.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode output image.'))),
      format,
      format === 'image/png' ? undefined : Math.max(0.1, Math.min(1, quality / 100))
    );
  });
}

function imageElementToCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');
  ctx.drawImage(img, 0, 0);
  return canvas;
}

async function wrapCanvasesIntoPDF(canvases: HTMLCanvasElement[], quality: number): Promise<Blob> {
  const doc = await PDFDocument.create();
  for (const canvas of canvases) {
    const jpgBlob = await canvasToImageBlob(canvas, 'image/jpeg', Math.max(70, quality), '#FFFFFF');
    const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
    const embedded = await doc.embedJpg(jpgBytes);
    const page = doc.addPage([embedded.width, embedded.height]);
    page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
  }
  const pdfBytes = await doc.save();
  return new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
}

async function convertHeicToCanvases(file: File): Promise<HTMLCanvasElement[]> {
  // Try native browser decode first (instant on Safari / macOS WebKit)
  try {
    const img = await loadBlobAsImage(file);
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      return [imageElementToCanvas(img)];
    }
  } catch {
    // Fall through to bundled libheif decoder
  }

  const mod = await import('heic2any');
  const heic2any = mod.default || (mod as unknown as typeof mod.default);
  const decoded = await heic2any({
    blob: file,
    toType: 'image/png',
    quality: 0.95,
  });

  const blobs = Array.isArray(decoded) ? decoded : [decoded];
  const canvases: HTMLCanvasElement[] = [];
  for (const b of blobs) {
    const img = await loadBlobAsImage(b);
    canvases.push(imageElementToCanvas(img));
  }
  return canvases;
}

async function convertTiffToCanvases(file: File): Promise<HTMLCanvasElement[]> {
  const buffer = await file.arrayBuffer();
  const mod = await import('utif2');
  const UTIF = (mod as unknown as { default?: typeof mod }).default ?? mod;
  const ifds = UTIF.decode(buffer);
  if (!ifds || ifds.length === 0) {
    throw new Error('Could not find any image frames inside this TIFF file.');
  }

  const canvases: HTMLCanvasElement[] = [];
  for (const ifd of ifds) {
    UTIF.decodeImage(buffer, ifd);
    const width = ifd.width;
    const height = ifd.height;
    if (!width || !height) continue;

    const rgba = UTIF.toRGBA8(ifd);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable.');

    const clamped = new Uint8ClampedArray(rgba.length);
    clamped.set(rgba);
    const imgData = new ImageData(clamped, width, height);
    ctx.putImageData(imgData, 0, 0);
    canvases.push(canvas);
  }

  if (canvases.length === 0) {
    throw new Error('No readable pages found inside this TIFF file.');
  }
  return canvases;
}

async function emitFromCanvases(
  file: File,
  sourceKind: MacFileKind,
  canvases: HTMLCanvasElement[],
  options: MacConversionOptions,
  id: string
): Promise<MacConversionResult> {
  const outFormat = options.outputFormat;

  if (outFormat === 'application/pdf') {
    const pdfBlob = await wrapCanvasesIntoPDF(canvases, options.quality);
    return {
      id,
      sourceName: file.name,
      sourceSize: file.size,
      sourceKind,
      sourceKindLabel: getMacKindLabel(sourceKind),
      blob: pdfBlob,
      url: URL.createObjectURL(pdfBlob),
      outputName: replaceFileExtension(file.name, 'pdf'),
      outputMime: 'application/pdf',
      outputSize: pdfBlob.size,
      pageCount: canvases.length,
    };
  }

  if (outFormat === 'image/x-icon') {
    const icoBlob = await canvasToICOBlob(canvases[0], [16, 32, 48, 256]);
    return {
      id,
      sourceName: file.name,
      sourceSize: file.size,
      sourceKind,
      sourceKindLabel: getMacKindLabel(sourceKind),
      blob: icoBlob,
      url: URL.createObjectURL(icoBlob),
      outputName: replaceFileExtension(file.name, 'ico'),
      outputMime: 'image/x-icon',
      outputSize: icoBlob.size,
    };
  }

  const ext = getExtForOutput(outFormat);
  const firstBlob = await canvasToImageBlob(canvases[0], outFormat, options.quality, options.backgroundColor);

  const extraFiles: { name: string; blob: Blob }[] = [];
  if (canvases.length > 1) {
    for (let i = 1; i < canvases.length; i++) {
      const b = await canvasToImageBlob(canvases[i], outFormat, options.quality, options.backgroundColor);
      extraFiles.push({
        name: replaceFileExtension(file.name, `${i + 1}.${ext}`),
        blob: b,
      });
    }
  }

  return {
    id,
    sourceName: file.name,
    sourceSize: file.size,
    sourceKind,
    sourceKindLabel: getMacKindLabel(sourceKind),
    blob: firstBlob,
    url: URL.createObjectURL(firstBlob),
    outputName: replaceFileExtension(file.name, ext),
    outputMime: outFormat,
    outputSize: firstBlob.size,
    pageCount: canvases.length,
    extraFiles: extraFiles.length > 0 ? extraFiles : undefined,
    note: canvases.length > 1 ? `Extracted ${canvases.length} pages/frames.` : undefined,
  };
}

async function convertIWorkFile(
  file: File,
  kind: 'pages' | 'numbers' | 'key',
  options: MacConversionOptions,
  id: string
): Promise<MacConversionResult> {
  const bytes = await file.arrayBuffer();
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(bytes);
  } catch {
    const appName = kind === 'pages' ? 'Pages' : kind === 'numbers' ? 'Numbers' : 'Keynote';
    throw new Error(
      `This .${kind} file is not a standard archive. In ${appName}, export it using File → Export To → PDF.`
    );
  }

  const entryNames = Object.keys(zip.files).filter((k) => !zip.files[k].dir);
  const preview = selectIWorkPreviewPath(entryNames);

  if (!preview) {
    const appName = kind === 'pages' ? 'Pages' : kind === 'numbers' ? 'Numbers' : 'Keynote';
    throw new Error(
      `No embedded preview was found in this .${kind} file. Open it in ${appName} and choose File → Export To → PDF (or save with preview enabled).`
    );
  }

  const entryData = await zip.files[preview.path].async('uint8array');

  if (preview.kind === 'pdf') {
    const pdfBlob = new Blob([entryData.buffer as ArrayBuffer], { type: 'application/pdf' });
    return {
      id,
      sourceName: file.name,
      sourceSize: file.size,
      sourceKind: kind,
      sourceKindLabel: getMacKindLabel(kind),
      blob: pdfBlob,
      url: URL.createObjectURL(pdfBlob),
      outputName: replaceFileExtension(file.name, 'pdf'),
      outputMime: 'application/pdf',
      outputSize: pdfBlob.size,
      note: 'Extracted embedded QuickLook PDF preview.',
    };
  }

  // Image preview fallback
  const imgMime = preview.path.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
  const imgBlob = new Blob([entryData.buffer as ArrayBuffer], { type: imgMime });
  const img = await loadBlobAsImage(imgBlob);
  const canvas = imageElementToCanvas(img);

  const result = await emitFromCanvases(file, kind, [canvas], options, id);
  return {
    ...result,
    note:
      options.outputFormat === 'application/pdf'
        ? 'Wrapped embedded cover preview into PDF (document had no QuickLook PDF).'
        : 'Extracted embedded cover preview image.',
  };
}

async function convertIcnsFile(
  file: File,
  options: MacConversionOptions,
  id: string
): Promise<MacConversionResult> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const frames = parseIcnsFrames(bytes);
  if (frames.length === 0) {
    throw new Error('No modern PNG or JPEG icon frames were found in this .icns file.');
  }

  const largest = frames[0];
  const largestBlob = new Blob([largest.bytes.buffer as ArrayBuffer], { type: largest.mime });
  const img = await loadBlobAsImage(largestBlob);
  const canvas = imageElementToCanvas(img);

  const result = await emitFromCanvases(file, 'icns', [canvas], options, id);

  const extraFiles =
    frames.length > 1
      ? frames.map((f) => ({
          name: replaceFileExtension(file.name, `${f.size}x${f.size}-${f.type}.${f.mime === 'image/png' ? 'png' : 'jpg'}`),
          blob: new Blob([f.bytes.buffer as ArrayBuffer], { type: f.mime }),
        }))
      : undefined;

  return {
    ...result,
    extraFiles,
    note: `Extracted ${largest.size}×${largest.size} px icon (${frames.length} size${frames.length > 1 ? 's' : ''} inside container).`,
  };
}

/**
 * Converts a single macOS / Apple file to a universal cross-platform format.
 * Runs 100% locally in the browser with zero uploads.
 */
export async function convertMacFile(
  file: File,
  options: MacConversionOptions
): Promise<MacConversionResult> {
  const { kind } = await inspectMacFile(file);
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  if (kind === 'heic') {
    const canvases = await convertHeicToCanvases(file);
    return emitFromCanvases(file, kind, canvases, options, id);
  }

  if (kind === 'tiff') {
    const canvases = await convertTiffToCanvases(file);
    return emitFromCanvases(file, kind, canvases, options, id);
  }

  if (kind === 'pages' || kind === 'numbers' || kind === 'key') {
    return convertIWorkFile(file, kind, options, id);
  }

  if (kind === 'icns') {
    return convertIcnsFile(file, options, id);
  }

  throw new Error(
    `Unsupported file "${file.name}". Choose HEIC, HEIF, TIFF, Pages, Numbers, Keynote, or ICNS files.`
  );
}

/**
 * Packages conversion outputs (and any extracted extra pages/sizes) into one ZIP.
 */
export async function createMacResultsZip(results: MacConversionResult[]): Promise<Blob> {
  const zip = new JSZip();
  const seen = new Map<string, number>();

  const addUnique = (name: string, blob: Blob) => {
    const count = seen.get(name) || 0;
    let finalName = name;
    if (count > 0) {
      const dot = name.lastIndexOf('.');
      finalName = dot > 0 ? `${name.slice(0, dot)}-${count + 1}${name.slice(dot)}` : `${name}-${count + 1}`;
    }
    seen.set(name, count + 1);
    zip.file(finalName, blob);
  };

  for (const res of results) {
    addUnique(res.outputName, res.blob);
    if (res.extraFiles) {
      for (const extra of res.extraFiles) {
        addUnique(extra.name, extra.blob);
      }
    }
  }

  return zip.generateAsync({ type: 'blob' });
}
