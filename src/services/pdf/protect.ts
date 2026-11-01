import { readFileBytes } from '../../utils/readFile';

export interface DecryptionResult {
  success: boolean;
  unlockedPdfBytes?: Uint8Array;
  error?: string;
}

let cachedToolkit: any = null;

export async function getPdfToolkit() {
  if (!cachedToolkit) {
    const { createPdfToolkit } = await import('pdfstudio');
    cachedToolkit = await createPdfToolkit({ wasmUrl: '/qpdf.wasm' });
  }
  return cachedToolkit;
}

/**
 * Client-side PDF decryption using qpdf WASM (Apache-2.0).
 * Preserves 100% of vector page content, fonts, and selectable text without rasterization.
 */
export async function unlockPasswordProtectedPDF(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  password: string,
  onProgress?: (current: number, total: number) => void
): Promise<DecryptionResult> {
  const bytes = await readFileBytes(fileOrBuffer);

  try {
    if (onProgress) onProgress(25, 100);
    const pdf = await getPdfToolkit();
    if (onProgress) onProgress(60, 100);

    const unlocked = await pdf.unlock(bytes, { password });
    if (onProgress) onProgress(100, 100);

    return {
      success: true,
      unlockedPdfBytes: unlocked,
    };
  } catch (err: any) {
    const errMsg = err?.message || String(err);
    if (
      errMsg.includes('invalid password') ||
      errMsg.includes('password') ||
      errMsg.includes('Password') ||
      err?.name === 'PdfPasswordError'
    ) {
      return { success: false, error: 'Incorrect password. Please verify and try again.' };
    }
    return { success: false, error: errMsg || 'Failed to decrypt document.' };
  }
}

/**
 * Client-side standard AES-256 PDF encryption using qpdf WASM (Apache-2.0).
 * Offline, zero server calls, compatible with Adobe Acrobat, Chrome, and Apple Preview.
 */
export async function protectPDF(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  userPassword: string,
  ownerPassword?: string,
  onProgress?: (current: number, total: number) => void
): Promise<Uint8Array> {
  if (!userPassword) {
    throw new Error('A password is required to encrypt the document.');
  }

  const bytes = await readFileBytes(fileOrBuffer);

  if (onProgress) onProgress(20, 100);
  const pdf = await getPdfToolkit();
  if (onProgress) onProgress(60, 100);

  const locked = await pdf.lock(bytes, {
    userPassword,
    ownerPassword: ownerPassword || userPassword,
    keyLength: 256,
  });

  if (onProgress) onProgress(100, 100);
  return locked;
}
