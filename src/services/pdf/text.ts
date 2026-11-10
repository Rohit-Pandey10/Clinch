import { PDFDocument, rgb } from 'pdf-lib';
import { readFileBytes } from '../../utils/readFile';
import { getPageFrame } from './geometry';
import { drawUnicodeRunsAt } from './fontManager';

export interface TextAnnotationOptions {
  text: string;
  fontSize: number;
  color: string;
  xPercent: number; // 0-100%
  yPercent: number; // 0-100%
  pages: 'all' | number[];
  onWarning?: (warning: string) => void;
}

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;
  return rgb(isNaN(r) ? 0 : r, isNaN(g) ? 0 : g, isNaN(b) ? 0 : b);
}

export async function addTextToPDF(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  options: TextAnnotationOptions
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

    const x = frame.x + (options.xPercent / 100) * frame.width;
    const y = frame.y + (options.yPercent / 100) * frame.height;

    const result = await drawUnicodeRunsAt(
      page,
      pdfDoc,
      options.text,
      x,
      y,
      {
        fontSize: options.fontSize,
        color,
        rotationAngle: 0,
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
