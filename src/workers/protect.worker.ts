import { encryptPDF, AlreadyEncryptedError } from '@pdfsmaller/pdf-encrypt';

export interface ProtectWorkerRequest {
  id: string;
  pdfBytes: Uint8Array;
  userPassword: string;
  ownerPassword?: string;
  permissions?: {
    allowPrinting?: boolean;
    allowCopying?: boolean;
    allowModifying?: boolean;
  };
}

export interface ProtectWorkerResponse {
  id: string;
  success: boolean;
  protectedBytes?: Uint8Array;
  error?: string;
}

// In dedicated worker scope
const ctx: Worker = self as any;

ctx.onmessage = async (event: MessageEvent<ProtectWorkerRequest>) => {
  const { id, pdfBytes, userPassword, ownerPassword, permissions } = event.data;

  try {
    const encrypted = await encryptPDF(pdfBytes, userPassword, {
      ownerPassword,
      algorithm: 'AES-256',
      allowPrinting: permissions?.allowPrinting ?? true,
      allowCopying: permissions?.allowCopying ?? true,
      allowModifying: permissions?.allowModifying ?? true,
    });

    const response: ProtectWorkerResponse = {
      id,
      success: true,
      protectedBytes: encrypted,
    };

    // Transfer buffer for performance
    ctx.postMessage(response, [encrypted.buffer]);
  } catch (err: any) {
    let message = err?.message || 'Failed to encrypt document.';
    if (
      err instanceof AlreadyEncryptedError ||
      err?.code === 'ALREADY_ENCRYPTED' ||
      message.toLowerCase().includes('already password-protected') ||
      message.toLowerCase().includes('already encrypted')
    ) {
      message = 'This document is already password protected. Unlock it first before applying new encryption.';
    }

    const response: ProtectWorkerResponse = {
      id,
      success: false,
      error: message,
    };
    ctx.postMessage(response);
  }
};
