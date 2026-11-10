import { describe, it, expect } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { encryptPDF } from '@pdfsmaller/pdf-encrypt';
import { detectEncryption, validatePDFFile } from './fileValidation';

describe('Encryption Detection and Validation', () => {
  async function generatePlainAndEncrypted(): Promise<{ plainBytes: Uint8Array; encBytes: Uint8Array }> {
    const doc = await PDFDocument.create();
    doc.addPage([400, 400]);
    const plainBytes = await doc.save();
    const encBytes = await encryptPDF(plainBytes, 'testpassword123');
    return { plainBytes, encBytes };
  }

  it('detects unencrypted PDF as not encrypted', async () => {
    const { plainBytes } = await generatePlainAndEncrypted();
    const isEnc = await detectEncryption(plainBytes);
    expect(isEnc).toBe(false);
  });

  it('detects encrypted PDF fixture correctly', async () => {
    const { encBytes } = await generatePlainAndEncrypted();
    const isEnc = await detectEncryption(encBytes);
    expect(isEnc).toBe(true);
  });

  it('validates PDF file and returns suggested Unlock tool with error message', async () => {
    const { encBytes } = await generatePlainAndEncrypted();
    const file = new File([encBytes as unknown as BlobPart], 'locked.pdf', { type: 'application/pdf' });

    const result = await validatePDFFile(file);
    expect(result.valid).toBe(false);
    expect(result.isEncrypted).toBe(true);
    expect(result.error).toBe('This PDF is password-protected. Unlock it first');
    expect(result.suggestedTool?.path).toBe('/unlock-pdf');
  });

  it('verifies PDFDocument.load fails on encrypted PDF when ignoreEncryption is removed', async () => {
    const { encBytes } = await generatePlainAndEncrypted();
    await expect(PDFDocument.load(encBytes)).rejects.toThrow();
  });
});
