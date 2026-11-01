import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import { readFileBytes } from '../../utils/readFile';

export interface WatermarkOptions {
  text: string;
  fontSize: number;
  opacity: number;       // 0.0 to 1.0
  rotationAngle: number; // degrees
  color: string;         // hex e.g. '#202124' or '#E84B3C'
  pages: 'all' | number[]; // 'all' or array of 1-based page numbers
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
  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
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
    const textWidth = font.widthOfTextAtSize(options.text, options.fontSize);
    const textHeight = font.heightAtSize(options.fontSize);

    // Calculate center coordinates
    const centerX = width / 2;
    const centerY = height / 2;

    page.drawText(options.text, {
      x: centerX - (textWidth / 2) * Math.cos((options.rotationAngle * Math.PI) / 180),
      y: centerY - (textHeight / 2) * Math.sin((options.rotationAngle * Math.PI) / 180),
      size: options.fontSize,
      font,
      color,
      opacity: Math.max(0.05, Math.min(1, options.opacity)),
      rotate: degrees(options.rotationAngle),
    });
  });

  return await pdfDoc.save({ useObjectStreams: true });
}
