import { describe, it, expect, beforeEach } from 'vitest';
import { unlockPasswordProtectedPDF, setPdfToolkit } from './protect';

describe('Unlock Error Handling (Error codes/names instead of message substrings)', () => {
  beforeEach(() => {
    setPdfToolkit(null);
  });

  it('identifies PdfPasswordError correctly', async () => {
    const error = new Error('Some internal message');
    error.name = 'PdfPasswordError';

    setPdfToolkit({
      unlock: async () => {
        throw error;
      },
    });

    const result = await unlockPasswordProtectedPDF(new Uint8Array([1, 2, 3]), 'wrong');
    expect(result.success).toBe(false);
    expect(result.error).toBe('Incorrect password. Please verify and try again.');
  });

  it('identifies PasswordException with code 2 (INCORRECT_PASSWORD)', async () => {
    const error: any = new Error('Password error');
    error.name = 'PasswordException';
    error.code = 2;

    setPdfToolkit({
      unlock: async () => {
        throw error;
      },
    });

    const result = await unlockPasswordProtectedPDF(new Uint8Array([1, 2, 3]), 'wrong');
    expect(result.success).toBe(false);
    expect(result.error).toBe('Incorrect password. Please verify and try again.');
  });

  it('identifies qpdf exitCode 2 as password failure', async () => {
    const error: any = new Error('Command failed');
    error.exitCode = 2;

    setPdfToolkit({
      unlock: async () => {
        throw error;
      },
    });

    const result = await unlockPasswordProtectedPDF(new Uint8Array([1, 2, 3]), 'wrong');
    expect(result.success).toBe(false);
    expect(result.error).toBe('Incorrect password. Please verify and try again.');
  });

  it('does not classify unrelated errors containing "password" substring without error name/code', async () => {
    const error: any = new Error('Corrupt file structure referencing password table');
    error.name = 'CorruptDataError';
    error.code = 999;

    setPdfToolkit({
      unlock: async () => {
        throw error;
      },
    });

    const result = await unlockPasswordProtectedPDF(new Uint8Array([1, 2, 3]), 'pass');
    expect(result.success).toBe(false);
    expect(result.error).toBe('Corrupt file structure referencing password table');
  });
});
