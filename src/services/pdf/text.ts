import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { readFileBytes } from '../../utils/readFile';

export interface TextAnnotationOptions {
  text: string;
  fontSize: number;
  color: string;
  xPercent: number; // 0-100%
  yPercent: number; // 0-100%
  pages: 'all' | number[];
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
  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const color = hexToRgb(options.color);

  const pages = pdfDoc.getPages();
  const targetIndices = new Set(
    options.pages === 'all'
      ? pages.map((_, i) => i)
      : options.pages.map(p => p - 1)
  );

  pages.forEach((page, index) => {
    if (!targetIndices.has(index)) return;

    const { width, height } = page.getSize();
    const x = (options.xPercent / 100) * width;
    const y = (options.yPercent / 100) * height;

    page.drawText(options.text, {
      x,
      y,
      size: options.fontSize,
      font,
      color,
    });
  });

  return await pdfDoc.save({ useObjectStreams: true });
}
