import { readFileBytes, getIsolatedPdfBytes } from '../../utils/readFile';
import { pdfjsLib } from './pdfjsConfig';

export interface DecryptionResult {
  success: boolean;
  unlockedPdfBytes?: Uint8Array;
  error?: string;
}

export interface ProtectPDFOptions {
  ownerPassword?: string;
  allowPrinting?: boolean;
  allowCopying?: boolean;
  allowModifying?: boolean;
}

let cachedToolkit: any = null;

export function setPdfToolkit(toolkit: any) {
  cachedToolkit = toolkit;
}

export async function getPdfToolkit() {
  if (!cachedToolkit) {
    const { createPdfToolkit } = await import('pdfstudio');
    let wasmUrl = '/qpdf.wasm';
    if (typeof process !== 'undefined' && process.versions?.node) {
      const path = await import('path');
      wasmUrl = path.resolve(process.cwd(), 'public/qpdf.wasm');
    }
    cachedToolkit = await createPdfToolkit({ wasmUrl });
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
    // Requirement 5: Use qpdf/pdf.js error codes or names, not message substrings
    const isPasswordError =
      err?.name === 'PdfPasswordError' ||
      err?.name === 'PasswordException' ||
      err?.exitCode === 2 ||
      err?.code === 2 ||
      err?.code === 1;

    if (isPasswordError) {
      return { success: false, error: 'Incorrect password. Please verify and try again.' };
    }
    return { success: false, error: err?.message || 'Failed to decrypt document.' };
  }
}

/**
 * Run encryption off the main UI thread in a dedicated Web Worker.
 */
async function runInWorker(
  bytes: Uint8Array,
  userPassword: string,
  effectiveOwnerPassword: string,
  permissions: { allowPrinting?: boolean; allowCopying?: boolean; allowModifying?: boolean }
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    try {
      const worker = new Worker(new URL('../../workers/protect.worker.ts', import.meta.url), {
        type: 'module',
      });

      const id = Math.random().toString(36).substring(2);

      const timeout = setTimeout(() => {
        worker.terminate();
        reject(new Error('Encryption worker timed out'));
      }, 60000);

      worker.onmessage = (e: MessageEvent) => {
        clearTimeout(timeout);
        worker.terminate();
        if (e.data.success && e.data.protectedBytes) {
          resolve(new Uint8Array(e.data.protectedBytes));
        } else {
          reject(new Error(e.data.error || 'Failed to encrypt document.'));
        }
      };

      worker.onerror = (err) => {
        clearTimeout(timeout);
        worker.terminate();
        reject(err);
      };

      // Clone a dedicated transferable buffer for the worker
      const transferableBytes = new Uint8Array(bytes.length);
      transferableBytes.set(bytes);
      worker.postMessage(
        {
          id,
          pdfBytes: transferableBytes,
          userPassword,
          ownerPassword: effectiveOwnerPassword,
          permissions,
        },
        [transferableBytes.buffer]
      );
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Fallback direct execution using dynamically imported @pdfsmaller/pdf-encrypt.
 */
async function runDirect(
  bytes: Uint8Array,
  userPassword: string,
  effectiveOwnerPassword: string,
  permissions: { allowPrinting?: boolean; allowCopying?: boolean; allowModifying?: boolean }
): Promise<Uint8Array> {
  const { encryptPDF, AlreadyEncryptedError } = await import('@pdfsmaller/pdf-encrypt');
  try {
    return await encryptPDF(bytes, userPassword, {
      ownerPassword: effectiveOwnerPassword,
      algorithm: 'AES-256',
      allowPrinting: permissions.allowPrinting ?? true,
      allowCopying: permissions.allowCopying ?? true,
      allowModifying: permissions.allowModifying ?? true,
    });
  } catch (err: any) {
    if (
      err instanceof AlreadyEncryptedError ||
      err?.code === 'ALREADY_ENCRYPTED' ||
      err?.message?.toLowerCase().includes('already password-protected') ||
      err?.message?.toLowerCase().includes('already encrypted')
    ) {
      throw new Error('This document is already password protected. Unlock it first before applying new encryption.', { cause: err });
    }
    throw err;
  }
}

/**
 * Client-side standard AES-256 PDF encryption (MIT, ~17 kB gzipped).
 * Offline, zero server calls, compatible with Adobe Acrobat, Google Chrome, Safari, and Apple Preview.
 */
export async function protectPDF(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  userPassword: string,
  options?: ProtectPDFOptions,
  onProgress?: (current: number, total: number) => void
): Promise<Uint8Array> {
  if (!userPassword) {
    throw new Error('A password is required to encrypt the document.');
  }

  const bytes = await readFileBytes(fileOrBuffer);
  if (onProgress) onProgress(15, 100);

  // Early probe for already-encrypted PDFs
  try {
    const probeBytes = await getIsolatedPdfBytes(bytes);
    const loadingTask = pdfjsLib.getDocument({ data: probeBytes });
    const doc = await loadingTask.promise;
    await doc.destroy();
  } catch (err: any) {
    if (
      err?.name === 'PasswordException' ||
      err?.message?.toLowerCase().includes('password')
    ) {
      throw new Error('This document is already password protected. Unlock it first before applying new encryption.', { cause: err });
    }
  }

  if (onProgress) onProgress(35, 100);

  // If restrictions are requested and no explicit owner password was supplied,
  // generate a secure cryptographic owner key so permissions are strictly enforced.
  const hasRestrictions =
    options?.allowPrinting === false ||
    options?.allowCopying === false ||
    options?.allowModifying === false;

  let effectiveOwner = options?.ownerPassword;
  if (!effectiveOwner && hasRestrictions) {
    effectiveOwner = Array.from(crypto.getRandomValues(new Uint8Array(24)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  const permissions = {
    allowPrinting: options?.allowPrinting ?? true,
    allowCopying: options?.allowCopying ?? true,
    allowModifying: options?.allowModifying ?? true,
  };

  if (onProgress) onProgress(60, 100);

  let encrypted: Uint8Array;
  try {
    encrypted = await runInWorker(bytes, userPassword, effectiveOwner || userPassword, permissions);
  } catch {
    encrypted = await runDirect(bytes, userPassword, effectiveOwner || userPassword, permissions);
  }

  if (onProgress) onProgress(100, 100);
  return encrypted;
}
