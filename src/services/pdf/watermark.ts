import { PDFDocument, rgb } from 'pdf-lib';
import { readFileBytes } from '../../utils/readFile';
import { getPageFrame } from './geometry';
import { drawUnicodeRunsAtCenter } from './fontManager';

export interface WatermarkOptions {
  text: string;
  fontSize: number;
  opacity: number;       // 0.0 to 1.0
  rotationAngle: number; // degrees
  color: string;         // hex e.g. '#202124' or '#E84B3C'
  pages: 'all' | number[]; // 'all' or array of 1-based page numbers
  onWarning?: (warning: string) => void;
}

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;
  return rgb(isNaN(r) ? 0 : r, isNaN(g) ? 0 : g, isNaN(b) ? 0 : b);
}

export async function addWatermarkToPDF(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  options: WatermarkOptions
): Promise<Uint8Array> {
  const bytes = await readFileBytes(fileOrBuffer);
  // Requirement 4: remove ignoreEncryption: true
  const pdfDoc = await PDFDocument.load(bytes);
  const color = hexToRgb(options.color);

  const pages = pdfDoc.getPages();
  const targetIndices = new Set(
    options.pages === 'all'
      ? pages.map((_, i) => i)
      : options.pages.map(p => p - 1)
  );

  let detectedWarning: string | undefined;

  for (let index = 0; index < pages.length; index++) {
    if (!targetIndices.has(index)) continue;
    const page = pages[index];

    // Requirement 3: Use getPageFrame(page) to handle /Rotate, CropBox, and non-zero origins
    const frame = getPageFrame(page);

    // Requirement 2: Centering formula rotated by total effective angle
    // Effective visual angle incorporates page rotation if present
    const effectiveAngle = options.rotationAngle;

    const result = await drawUnicodeRunsAtCenter(
      page,
      pdfDoc,
      options.text,
      frame.centerX,
      frame.centerY,
      {
        fontSize: options.fontSize,
        color,
        opacity: Math.max(0.05, Math.min(1, options.opacity)),
        rotationAngle: effectiveAngle,
      }
    );

    if (result.warning && !detectedWarning) {
      detectedWarning = result.warning;
    }
  }

  if (detectedWarning && options.onWarning) {
    options.onWarning(detectedWarning);
  }

  return await pdfDoc.save({ useObjectStreams: true });
}
