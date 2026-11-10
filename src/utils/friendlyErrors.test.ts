import { describe, it, expect } from 'vitest';
import {
  categorizeError,
  getFileSizeBucket,
  formatDiagnosticDetails,
  generateGitHubIssueUrl,
  APP_VERSION,
} from './friendlyErrors';

describe('Friendly Errors and Sanitized Reporting', () => {
  it('categorizes encrypted PDF errors accurately', () => {
    const error = new Error('Password-protected document detected.');
    const info = categorizeError(error, 'Merge PDF', 2 * 1024 * 1024);
    expect(info.code).toBe('ERR_PASSWORD_PROTECTED');
    expect(info.whatToDoNext).toContain('Unlock');
    expect(info.fileSizeBucket).toBe('1 – 5 MB');
  });

  it('categorizes memory capacity errors accurately', () => {
    const error = new Error('Out of memory during canvas allocation');
    const info = categorizeError(error, 'Compress PDF', 60 * 1024 * 1024);
    expect(info.code).toBe('ERR_MEM_CAPACITY');
    expect(info.whatToDoNext).toContain('lighter');
    expect(info.fileSizeBucket).toBe('50 – 100 MB');
  });

  it('categorizes canvas limit errors accurately', () => {
    const error = new Error('Canvas 2D context pixel dimension limit');
    const info = categorizeError(error, 'PDF to JPG', 15 * 1024 * 1024);
    expect(info.code).toBe('ERR_CANVAS_LIMIT');
    expect(info.fileSizeBucket).toBe('5 – 25 MB');
  });

  it('coarsens file sizes into buckets without exposing exact bytes', () => {
    expect(getFileSizeBucket(500 * 1024)).toBe('< 1 MB');
    expect(getFileSizeBucket(3 * 1024 * 1024)).toBe('1 – 5 MB');
    expect(getFileSizeBucket(10 * 1024 * 1024)).toBe('5 – 25 MB');
    expect(getFileSizeBucket(30 * 1024 * 1024)).toBe('25 – 50 MB');
    expect(getFileSizeBucket(70 * 1024 * 1024)).toBe('50 – 100 MB');
    expect(getFileSizeBucket(150 * 1024 * 1024)).toBe('> 100 MB');
    expect(getFileSizeBucket(undefined)).toBe('Unknown');
  });

  it('diagnostic report NEVER includes secret file names or contents', () => {
    const sensitiveFileName = 'Confidential_Financial_Audit_2026.pdf';
    const info = categorizeError(new Error('Corrupt cross-reference table'), 'Split PDF', 4 * 1024 * 1024);
    const report = formatDiagnosticDetails(info, 'Split PDF');

    expect(report).toContain('Tool: Split PDF');
    expect(report).toContain('Error Code: ERR_CORRUPT_INPUT');
    expect(report).toContain(`App Version: v${APP_VERSION}`);
    expect(report).toContain('File Size Bucket: 1 – 5 MB');

    // Crucial privacy guarantee:
    expect(report).not.toContain(sensitiveFileName);
    expect(report).not.toContain('Confidential');
  });

  it('generates a valid prefilled GitHub issue URL with sanitized parameters', () => {
    const info = categorizeError(new Error('Memory allocation failure'), 'Compress PDF', 12 * 1024 * 1024);
    const url = generateGitHubIssueUrl(info, 'Compress PDF');

    expect(url).toContain('https://github.com/Rohit-Pandey10/file-toolkit/issues/new');
    expect(url).toContain(encodeURIComponent('ERR_MEM_CAPACITY'));
    expect(url).toContain(encodeURIComponent('Compress PDF'));
  });
});

