import { pdfjsLib } from './pdfjsConfig';
import { PDFDocument } from 'pdf-lib';
import { getIsolatedPdfBytes } from '../../utils/readFile';

export interface DecryptionResult {
  success: boolean;
  unlockedPdfBytes?: Uint8Array;
  error?: string;
}

/**
 * Attempts to decrypt a password-protected PDF with the user-provided password using PDF.js
 * and reconstructs an unlocked document.
 */
export async function unlockPasswordProtectedPDF(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  password: string,
  onProgress?: (current: number, total: number) => void
): Promise<DecryptionResult> {
  const bytes = await getIsolatedPdfBytes(fileOrBuffer);

  try {
    const loadingTask = pdfjsLib.getDocument({
      data: bytes,
      password: password,
      cMapPacked: true,
    });

    const doc = await loadingTask.promise;
    try {
      const total = doc.numPages;
      const newDoc = await PDFDocument.create();

      for (let i = 1; i <= total; i++) {
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });

        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');

        if (!ctx) continue;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvasContext: ctx, viewport }).promise;

        const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
        const base64 = dataUrl.split(',')[1];
        const imgBytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
        const embeddedImg = await newDoc.embedJpg(imgBytes);

        const originalViewport = page.getViewport({ scale: 1.0 });
        const newPage = newDoc.addPage([originalViewport.width, originalViewport.height]);
        newPage.drawImage(embeddedImg, {
          x: 0,
          y: 0,
          width: originalViewport.width,
          height: originalViewport.height,
        });

        if (onProgress) {
          onProgress(i, total);
        }
      }

      const unlockedBytes = await newDoc.save({ useObjectStreams: true });
      return { success: true, unlockedPdfBytes: unlockedBytes };
    } finally {
      doc.destroy();
    }
  } catch (err: any) {
    if (err.name === 'PasswordException' || err.message?.includes('password') || err.message?.includes('Password')) {
      return { success: false, error: 'Incorrect password. Please verify and try again.' };
    }
    return { success: false, error: err.message || 'Failed to decrypt document.' };
  }
}
