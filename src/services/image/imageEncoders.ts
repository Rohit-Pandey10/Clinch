/**
 * Pure client-side binary image encoders for formats browsers don't always emit
 * natively via canvas.toBlob:
 *  - BMP (24-bit uncompressed Windows bitmap)
 *  - ICO (multi-size PNG-in-ICO favicon container)
 *  - Runtime feature detection for AVIF / WebP canvas encoding
 */

const mimeSupportCache = new Map<string, boolean>();

/**
 * Checks whether the current browser actually encodes the requested MIME type
 * (browsers silently fall back to image/png for unsupported formats).
 */
export function supportsCanvasMimeEncoding(mime: string): boolean {
  if (mime === 'image/png' || mime === 'image/jpeg' || mime === 'image/bmp' || mime === 'image/x-icon') {
    return true;
  }
  const cached = mimeSupportCache.get(mime);
  if (cached !== undefined) return cached;

  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 2;
    const dataUrl = c.toDataURL(mime, 0.8);
    const supported = dataUrl.startsWith(`data:${mime}`);
    mimeSupportCache.set(mime, supported);
    return supported;
  } catch {
    mimeSupportCache.set(mime, false);
    return false;
  }
}

/**
 * Pure-JS 24-bit uncompressed BMP encoder from RGBA ImageData.
 * Works identically in every browser and in Node unit tests.
 */
export function encodeRGBAAsBMP(width: number, height: number, rgba: Uint8ClampedArray): Uint8Array {
  const rowSize = Math.floor((24 * width + 31) / 32) * 4;
  const pixelArraySize = rowSize * height;
  const headerSize = 14 + 40; // BITMAPFILEHEADER + BITMAPINFOHEADER
  const fileSize = headerSize + pixelArraySize;

  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  // BITMAPFILEHEADER (14 bytes)
  bytes[0] = 0x42; // 'B'
  bytes[1] = 0x4d; // 'M'
  view.setUint32(2, fileSize, true);
  view.setUint16(6, 0, true);
  view.setUint16(8, 0, true);
  view.setUint32(10, headerSize, true);

  // BITMAPINFOHEADER (40 bytes)
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true); // Positive = bottom-up rows
  view.setUint16(26, 1, true); // Color planes
  view.setUint16(28, 24, true); // Bits per pixel
  view.setUint32(30, 0, true); // BI_RGB (no compression)
  view.setUint32(34, pixelArraySize, true);
  view.setInt32(38, 2835, true); // ~72 DPI X
  view.setInt32(42, 2835, true); // ~72 DPI Y
  view.setUint32(46, 0, true);
  view.setUint32(50, 0, true);

  // Write pixel rows bottom-to-top in BGR order (alpha composited against white handled by caller)
  for (let y = 0; y < height; y++) {
    const srcRow = (height - 1 - y) * width * 4;
    const dstRow = headerSize + y * rowSize;
    for (let x = 0; x < width; x++) {
      const s = srcRow + x * 4;
      const d = dstRow + x * 3;
      bytes[d] = rgba[s + 2];     // B
      bytes[d + 1] = rgba[s + 1]; // G
      bytes[d + 2] = rgba[s];     // R
    }
  }

  return bytes;
}

/**
 * Encodes an HTMLCanvasElement as a 24-bit BMP Blob.
 * Transparent pixels are flattened onto `backgroundColor` (defaults to white).
 */
export function canvasToBMPBlob(sourceCanvas: HTMLCanvasElement, backgroundColor = '#FFFFFF'): Blob {
  const flat = document.createElement('canvas');
  flat.width = sourceCanvas.width;
  flat.height = sourceCanvas.height;
  const ctx = flat.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');

  ctx.fillStyle = backgroundColor || '#FFFFFF';
  ctx.fillRect(0, 0, flat.width, flat.height);
  ctx.drawImage(sourceCanvas, 0, 0);

  const imageData = ctx.getImageData(0, 0, flat.width, flat.height);
  const bmpBytes = encodeRGBAAsBMP(flat.width, flat.height, imageData.data);
  return new Blob([bmpBytes.buffer as ArrayBuffer], { type: 'image/bmp' });
}

/**
 * Pure-JS ICO container builder from an array of { size, pngBytes } entries.
 * Uses PNG-compressed ICO frames (supported by Windows Vista+, macOS, Linux, and all modern browsers).
 */
export function buildICOFromPNGFrames(frames: { size: number; pngBytes: Uint8Array }[]): Uint8Array {
  if (frames.length === 0) {
    throw new Error('At least one ICO frame is required.');
  }

  const headerSize = 6;
  const dirEntrySize = 16;
  const tableEnd = headerSize + dirEntrySize * frames.length;
  const totalSize = tableEnd + frames.reduce((sum, f) => sum + f.pngBytes.length, 0);

  const buffer = new ArrayBuffer(totalSize);
  const view = new DataView(buffer);
  const out = new Uint8Array(buffer);

  // ICONDIR header
  view.setUint16(0, 0, true); // Reserved
  view.setUint16(2, 1, true); // Type 1 = ICO
  view.setUint16(4, frames.length, true);

  let offset = tableEnd;
  frames.forEach((frame, idx) => {
    const entryOffset = headerSize + idx * dirEntrySize;
    const dimByte = frame.size >= 256 ? 0 : frame.size; // 0 means 256 in ICO spec
    out[entryOffset] = dimByte;
    out[entryOffset + 1] = dimByte;
    out[entryOffset + 2] = 0; // Palette count
    out[entryOffset + 3] = 0; // Reserved
    view.setUint16(entryOffset + 4, 1, true);  // Color planes
    view.setUint16(entryOffset + 6, 32, true); // Bits per pixel
    view.setUint32(entryOffset + 8, frame.pngBytes.length, true);
    view.setUint32(entryOffset + 12, offset, true);

    out.set(frame.pngBytes, offset);
    offset += frame.pngBytes.length;
  });

  return out;
}

/**
 * Renders a source canvas into one or more square ICO sizes (aspect-fit centered).
 */
export async function canvasToICOBlob(
  sourceCanvas: HTMLCanvasElement,
  sizes: number[] = [32, 48, 256]
): Promise<Blob> {
  const uniqueSizes = Array.from(
    new Set(sizes.map((s) => Math.max(16, Math.min(256, Math.round(s)))))
  ).sort((a, b) => a - b);

  const frames: { size: number; pngBytes: Uint8Array }[] = [];

  for (const size of uniqueSizes) {
    const square = document.createElement('canvas');
    square.width = size;
    square.height = size;
    const ctx = square.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable.');

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const scale = Math.min(size / sourceCanvas.width, size / sourceCanvas.height);
    const drawW = Math.max(1, Math.round(sourceCanvas.width * scale));
    const drawH = Math.max(1, Math.round(sourceCanvas.height * scale));
    const dx = Math.floor((size - drawW) / 2);
    const dy = Math.floor((size - drawH) / 2);
    ctx.drawImage(sourceCanvas, dx, dy, drawW, drawH);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      square.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to encode ICO frame.'))), 'image/png');
    });
    const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
    frames.push({ size, pngBytes });
  }

  const icoBytes = buildICOFromPNGFrames(frames);
  return new Blob([icoBytes.buffer as ArrayBuffer], { type: 'image/x-icon' });
}
