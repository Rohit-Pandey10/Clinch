/**
 * Client-Side Image Processing Utilities for PaperForge
 * 
 * Provides 100% in-browser manipulation:
 * - 90-degree clockwise image rotation
 * - Auto-cropping of document edges/margins using canvas pixel edge detection
 * - Compression to target byte size
 */

/**
 * Loads a File/Blob into an HTMLImageElement
 */
function loadImageElement(file: File | Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image for processing'));
    };
    img.src = url;
  });
}

/**
 * Rotates an image file by given degrees (e.g. 90, 180, 270)
 */
export async function rotateImageFile(file: File, angleDegrees: number): Promise<File> {
  const normAngle = ((angleDegrees % 360) + 360) % 360;
  if (normAngle === 0) return file;

  const img = await loadImageElement(file);
  const canvas = document.createElement('canvas');
  const isSwap = normAngle === 90 || normAngle === 270;

  canvas.width = isSwap ? img.height : img.width;
  canvas.height = isSwap ? img.width : img.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get 2D canvas context');

  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((normAngle * Math.PI) / 180);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);

  return new Promise((resolve, reject) => {
    const mimeType = file.type || 'image/jpeg';
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to generate rotated image blob'));
          return;
        }
        const rotatedFile = new File([blob], file.name, {
          type: mimeType,
          lastModified: Date.now(),
        });
        resolve(rotatedFile);
      },
      mimeType,
      0.92
    );
  });
}

/**
 * Automatically crops document borders and edge padding using canvas edge threshold analysis.
 */
export async function autoCropEdges(file: File): Promise<File> {
  const img = await loadImageElement(file);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get 2D canvas context');

  ctx.drawImage(img, 0, 0);

  // Downsampled canvas for fast edge bounding box scan
  const scanScale = Math.min(1.0, 600 / Math.max(img.width, img.height));
  const scanW = Math.max(10, Math.round(img.width * scanScale));
  const scanH = Math.max(10, Math.round(img.height * scanScale));

  const scanCanvas = document.createElement('canvas');
  scanCanvas.width = scanW;
  scanCanvas.height = scanH;
  const scanCtx = scanCanvas.getContext('2d');
  if (!scanCtx) return file;

  scanCtx.drawImage(img, 0, 0, scanW, scanH);
  const imgData = scanCtx.getImageData(0, 0, scanW, scanH);
  const data = imgData.data;

  // Sample corner pixel as background reference
  const cornerR = data[0];
  const cornerG = data[1];
  const cornerB = data[2];

  const isBackground = (idx: number) => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const diff = Math.abs(r - cornerR) + Math.abs(g - cornerG) + Math.abs(b - cornerB);
    return diff < 45; // Close to background
  };

  let minX = scanW;
  let maxX = 0;
  let minY = scanH;
  let maxY = 0;

  for (let y = 0; y < scanH; y++) {
    for (let x = 0; x < scanW; x++) {
      const idx = (y * scanW + x) * 4;
      if (!isBackground(idx)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  // If no bounding box found or difference is negligible, return original
  const boundW = maxX - minX;
  const boundH = maxY - minY;
  if (boundW <= 20 || boundH <= 20 || (boundW > scanW * 0.98 && boundH > scanH * 0.98)) {
    return file;
  }

  // Scale back bounding box to full resolution with safety padding
  const pad = 12;
  const origMinX = Math.max(0, Math.floor(minX / scanScale) - pad);
  const origMinY = Math.max(0, Math.floor(minY / scanScale) - pad);
  const origMaxX = Math.min(img.width, Math.ceil(maxX / scanScale) + pad);
  const origMaxY = Math.min(img.height, Math.ceil(maxY / scanScale) + pad);
  const cropW = origMaxX - origMinX;
  const cropH = origMaxY - origMinY;

  const croppedCanvas = document.createElement('canvas');
  croppedCanvas.width = cropW;
  croppedCanvas.height = cropH;
  const croppedCtx = croppedCanvas.getContext('2d');
  if (!croppedCtx) return file;

  croppedCtx.drawImage(
    img,
    origMinX,
    origMinY,
    cropW,
    cropH,
    0,
    0,
    cropW,
    cropH
  );

  return new Promise((resolve) => {
    const mimeType = file.type || 'image/jpeg';
    croppedCanvas.toBlob(
      (blob) => {
        if (!blob) {
          resolve(file);
          return;
        }
        resolve(
          new File([blob], file.name.replace(/\.[^.]+$/, '_cropped.jpg'), {
            type: mimeType,
            lastModified: Date.now(),
          })
        );
      },
      mimeType,
      0.92
    );
  });
}

/**
 * Compresses an image file (JPEG/PNG/WebP) to fit under target bytes.
 */
export async function compressImageToTargetSize(
  file: File,
  targetBytes: number
): Promise<{ file: File; newSize: number; targetReached: boolean }> {
  if (file.size <= targetBytes) {
    return { file, newSize: file.size, targetReached: true };
  }

  const img = await loadImageElement(file);
  let bestBlob: Blob | null = null;
  let bestSize = file.size;

  // Search over scale (1.0 -> 0.4) and quality (0.85 -> 0.4)
  const steps = [
    { scale: 1.0, quality: 0.75 },
    { scale: 0.85, quality: 0.65 },
    { scale: 0.7, quality: 0.55 },
    { scale: 0.55, quality: 0.45 },
    { scale: 0.4, quality: 0.4 },
  ];

  for (const step of steps) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * step.scale));
    canvas.height = Math.max(1, Math.round(img.height * step.scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((res) =>
      canvas.toBlob(res, 'image/jpeg', step.quality)
    );

    if (blob) {
      bestBlob = blob;
      bestSize = blob.size;
      if (bestSize <= targetBytes) {
        break;
      }
    }
  }

  if (bestBlob && bestSize < file.size) {
    const compressed = new File([bestBlob], file.name, {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
    return {
      file: compressed,
      newSize: bestSize,
      targetReached: bestSize <= targetBytes,
    };
  }

  return { file, newSize: file.size, targetReached: false };
}

