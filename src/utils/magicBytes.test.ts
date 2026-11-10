import { describe, it, expect } from 'vitest';
import { isPdfHeader, validatePDFFile } from './fileValidation';

describe('PDF Magic Byte Sniffing (First 1024 bytes)', () => {
  it('accepts %PDF- at offset 0', () => {
    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
    expect(isPdfHeader(bytes)).toBe(true);
  });

  it('accepts %PDF- with leading junk / BOM within first 1024 bytes (offset 50)', () => {
    const buffer = new Uint8Array(200);
    // Fill leading 50 bytes with whitespace/BOM/noise
    buffer.fill(0x20, 0, 50);
    // Insert %PDF- at index 50
    buffer.set([0x25, 0x50, 0x44, 0x46, 0x2d], 50);
    expect(isPdfHeader(buffer)).toBe(true);
  });

  it('accepts %PDF- at offset 1019 (within 1024 bytes limit)', () => {
    const buffer = new Uint8Array(2000);
    buffer.set([0x25, 0x50, 0x44, 0x46, 0x2d], 1019);
    expect(isPdfHeader(buffer)).toBe(true);
  });

  it('rejects %PDF- when only present beyond first 1024 bytes (offset 1025)', () => {
    const buffer = new Uint8Array(2000);
    buffer.set([0x25, 0x50, 0x44, 0x46, 0x2d], 1025);
    expect(isPdfHeader(buffer)).toBe(false);
  });

  it('rejects files without %PDF- signature', () => {
    const buffer = new Uint8Array([0x00, 0x01, 0x02, 0x03, 0x04]);
    expect(isPdfHeader(buffer)).toBe(false);
  });
});

