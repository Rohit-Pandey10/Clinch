import * as pdfjsLib from 'pdfjs-dist';

export function getVersionedWorkerSrc(version: string = pdfjsLib.version): string {
  return `/pdf.worker-${version}.mjs`;
}

export function configurePdfjsWorker(lib: typeof pdfjsLib = pdfjsLib): string {
  const workerSrc = getVersionedWorkerSrc(lib.version);
  lib.GlobalWorkerOptions.workerSrc = workerSrc;
  return workerSrc;
}

// Serve PDF.js worker from a versioned filename to eliminate worker-version mismatch
if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  configurePdfjsWorker(pdfjsLib);
}

export { pdfjsLib };
