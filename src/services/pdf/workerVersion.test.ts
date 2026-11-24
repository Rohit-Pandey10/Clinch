import { describe, it, expect } from 'vitest';
import * as pdfjsLib from 'pdfjs-dist';
import { getVersionedWorkerSrc, configurePdfjsWorker } from './pdfjsConfig';
import fs from 'node:fs';
import path from 'node:path';

describe('PDF.js Worker Versioning and Update Safety', () => {
  it('resolves worker source URL matching the exact PDF.js library version', () => {
    const workerSrc = getVersionedWorkerSrc();
    expect(workerSrc).toBe(`/pdf.worker-${pdfjsLib.version}.mjs`);
  });

  it('simulates a version bump and prevents worker-version mismatch', () => {
    // Simulate updating pdfjs-dist from current version to a future version (e.g. 5.1.2)
    const mockPdfjs = {
      version: '5.1.2',
      GlobalWorkerOptions: {
        workerSrc: '',
      },
    };

    const assignedSrc = configurePdfjsWorker(mockPdfjs as unknown as typeof pdfjsLib);

    // The assigned workerSrc must match the new version exactly
    expect(assignedSrc).toBe('/pdf.worker-5.1.2.mjs');
    expect(mockPdfjs.GlobalWorkerOptions.workerSrc).toBe('/pdf.worker-5.1.2.mjs');
  });

  it('ensures the versioned worker file exists on disk in public and dist', () => {
    const versionedFilename = `pdf.worker-${pdfjsLib.version}.mjs`;
    const publicPath = path.resolve(process.cwd(), 'public', versionedFilename);
    const distPath = path.resolve(process.cwd(), 'dist', versionedFilename);

    expect(fs.existsSync(publicPath)).toBe(true);
    if (fs.existsSync(path.resolve(process.cwd(), 'dist'))) {
      expect(fs.existsSync(distPath)).toBe(true);
    }

    const publicStat = fs.statSync(publicPath);
    expect(publicStat.size).toBeGreaterThan(100_000); // Should be complete worker (~1.3MB)
  });

  it('verifies that dist/sw.js contains the injected build hash and versioned worker in PRECACHE_ASSETS', () => {
    const swPath = path.resolve(process.cwd(), 'dist', 'sw.js');
    if (!fs.existsSync(swPath)) {
      return;
    }

    const swContent = fs.readFileSync(swPath, 'utf-8');

    // CACHE_NAME must contain dynamic build hash
    expect(swContent).toMatch(/const CACHE_NAME = 'clinch-app-v[a-z0-9-]+';/);

    // PRECACHE_ASSETS must include the versioned worker
    const versionedWorkerName = `/pdf.worker-${pdfjsLib.version}.mjs`;
    expect(swContent).toContain(versionedWorkerName);
  });
});

