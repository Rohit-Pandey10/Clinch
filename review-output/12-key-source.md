# 12 Key Source Excerpts for Senior Review

This document contains verbatim code excerpts for critical application modules, buffer isolation utilities, service workers, and core processing engines.

---

## 1. Buffer Isolation Helpers (`src/utils/readFile.ts`)
```typescript
/**
 * Safely reads fresh bytes from a File or Blob each time.
 * If passed a Uint8Array or ArrayBuffer, returns a cloned copy so the
 * underlying buffer can never be detached by PDF.js worker transfers.
 */
export async function readFileBytes(
  fileOrData: File | Blob | ArrayBuffer | Uint8Array
): Promise<Uint8Array> {
  if (fileOrData instanceof File || fileOrData instanceof Blob) {
    const buffer = await fileOrData.arrayBuffer();
    return new Uint8Array(buffer);
  }
  if (fileOrData instanceof Uint8Array) {
    return new Uint8Array(fileOrData.buffer.slice(fileOrData.byteOffset, fileOrData.byteOffset + fileOrData.byteLength));
  }
  if (fileOrData instanceof ArrayBuffer) {
    return new Uint8Array(fileOrData.slice(0));
  }
  throw new Error('Unsupported file or data type provided to readFileBytes');
}

/**
 * Creates an isolated, transferable copy of bytes specifically for PDF.js getDocument,
 * preventing any possibility of detaching stored buffers or interfering with retries.
 */
export async function getIsolatedPdfBytes(
  fileOrData: File | Blob | ArrayBuffer | Uint8Array
): Promise<Uint8Array> {
  const bytes = await readFileBytes(fileOrData);
  // Ensure we allocate a completely separate copy for worker consumption
  const clone = new Uint8Array(bytes.length);
  clone.set(bytes);
  return clone;
}
```

---

## 2. Service Worker (`public/sw.js`)
```javascript
const CACHE_NAME = 'paperforge-app-v4';

const PRECACHE_ASSETS = [
  '/index.html',
  '/favicon.svg',
  '/manifest.webmanifest',
  '/pdf.worker.min.mjs',
  '/fonts/LiberationSans-Regular.ttf',
  '/fonts/LiberationSans-Bold.ttf'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch(() => {});
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // PRIVACY: Never intercept non-GET requests or user blob/data URIs
  if (event.request.method !== 'GET') return;
  if (url.protocol === 'blob:' || url.protocol === 'data:') return;

  // Same-origin assets only
  if (url.origin !== self.location.origin) return;

  // Never cache or intercept the service worker itself
  if (url.pathname === '/sw.js') {
    return;
  }

  // 1. Navigation requests & index.html: NETWORK-FIRST strategy
  // Ensures updates are picked up immediately on deploy while keeping offline capability
  if (event.request.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html') {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put('/index.html', responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // Offline fallback
          return caches.match('/index.html');
        })
    );
    return;
  }

  // 2. Hashed and static assets: CACHE-FIRST strategy with Content-Type safety check
  // Cache only immutable hashed assets in /assets/ or known static assets
  const isHashedAsset = url.pathname.startsWith('/assets/');
  const isStaticAsset = (
    url.pathname.startsWith('/fonts/') ||
    url.pathname.startsWith('/tesseract/') ||
    url.pathname.endsWith('.wasm') ||
    url.pathname.endsWith('.mjs') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.ttf') ||
    url.pathname.endsWith('.webmanifest')
  );

  if (isHashedAsset || isStaticAsset) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(event.request).then((networkResponse) => {
          if (!networkResponse || networkResponse.status !== 200) {
            return networkResponse;
          }

          const contentType = networkResponse.headers.get('content-type') || '';
          
          // Safety guard: Never cache HTML when a JavaScript chunk was requested
          // (prevents caching 404 fallback HTML as JS chunks)
          if (url.pathname.endsWith('.js') && !contentType.includes('javascript')) {
            return networkResponse;
          }

          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
          return networkResponse;
        });
      })
    );
    return;
  }
});
```

---

## 3. Deployment Security Configuration (`vercel.json`)
```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [
    {
      "source": "/((?!assets/|.*\\..*).*)",
      "destination": "/index.html"
    }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'self'; worker-src 'self' blob:; img-src 'self' data: blob:; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self' blob: data:;"
        },
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "Referrer-Policy",
          "value": "no-referrer"
        }
      ]
    },
    {
      "source": "/index.html",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "no-cache, no-store, must-revalidate"
        }
      ]
    },
    {
      "source": "/sw.js",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "no-cache, no-store, must-revalidate"
        }
      ]
    },
    {
      "source": "/assets/(.*)",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "public, max-age=31536000, immutable"
        }
      ]
    }
  ]
}
```

---

## 4. Local OCR Service (`src/services/pdf/ocr.ts`)
```typescript
import { createWorker } from 'tesseract.js';
import { getPDFDocument } from './thumbnail';

export interface OCRResult {
  text: string;
  confidence: number;
}

export async function runOCROnPDF(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  language: string = 'eng',
  onProgress?: (progress: number, statusText: string) => void
): Promise<{ fullText: string; pageResults: { page: number; text: string }[] }> {
  const doc = await getPDFDocument(fileOrBuffer);
  let worker: any = null;

  try {
    const total = doc.numPages;

    if (onProgress) onProgress(5, 'Loading local OCR engine...');

    // Use strictly local bundled assets so no network requests leave origin
    worker = await createWorker(language, 1, {
      workerPath: '/tesseract/worker.min.js',
      corePath: '/tesseract/core',
      langPath: '/tesseract/lang',
      gzip: true,
      logger: (m) => {
        if (m.status === 'loading tesseract core') {
          if (onProgress) onProgress(10, 'Loading OCR neural core...');
        } else if (m.status === 'initializing tesseract') {
          if (onProgress) onProgress(20, 'Initializing OCR engine...');
        } else if (m.status === 'loading language traineddata') {
          if (onProgress) onProgress(30, 'Loading language model...');
        } else if (m.status === 'recognizing text') {
          const recProg = Math.round((m.progress || 0) * 100);
          if (onProgress) onProgress(35 + Math.round(recProg * 0.6), `Recognizing text (${recProg}%)...`);
        }
      },
    });

    const pageResults: { page: number; text: string }[] = [];
    let fullText = '';

    for (let i = 1; i <= total; i++) {
      if (onProgress) onProgress(35 + Math.round(((i - 1) / total) * 60), `Rendering page ${i} of ${total}...`);

      const page = await doc.getPage(i);
      const viewport = page.getViewport({ scale: 2.0 }); // High res for OCR accuracy

      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');

      if (!ctx) continue;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;

      if (onProgress) onProgress(40 + Math.round(((i - 0.5) / total) * 60), `Recognizing text on page ${i} of ${total}...`);

      const { data: { text } } = await worker.recognize(canvas);
      pageResults.push({ page: i, text: text.trim() });
      fullText += `--- Page ${i} ---\n${text.trim()}\n\n`;
    }

    if (onProgress) onProgress(100, 'Complete');

    return { fullText, pageResults };
  } finally {
    if (worker) {
      await worker.terminate();
    }
    doc.destroy();
  }
}
```

---

## 5. Test Helper Utilities (`tests/e2e/helpers.ts`)
```typescript
import fs from 'fs';
import { PDFDocument } from 'pdf-lib';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import JSZip from 'jszip';

export async function loadPdf(filePath: string): Promise<PDFDocument> {
  const bytes = fs.readFileSync(filePath);
  return await PDFDocument.load(bytes, { ignoreEncryption: true });
}

export async function getPdfTexts(filePath: string): Promise<string[]> {
  const bytes = new Uint8Array(fs.readFileSync(filePath));
  const doc = await pdfjs.getDocument({ data: bytes, disableFontFace: true }).promise;
  const pageTexts: string[] = [];
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const text = content.items.map((item: any) => ('str' in item ? item.str : '')).join(' ');
      pageTexts.push(text);
    }
  } finally {
    await doc.destroy();
  }
  return pageTexts;
}

export async function readZipFileNames(filePath: string): Promise<string[]> {
  const buffer = fs.readFileSync(filePath);
  const zip = await JSZip.loadAsync(buffer);
  return Object.keys(zip.files).filter(name => !zip.files[name].dir);
}

export async function isPasswordProtected(filePath: string): Promise<boolean> {
  const bytes = new Uint8Array(fs.readFileSync(filePath));
  try {
    const doc = await pdfjs.getDocument({ data: bytes }).promise;
    await doc.destroy();
    return false;
  } catch (err: any) {
    if (err.name === 'PasswordException' || err.message?.includes('Password') || err.message?.includes('password')) {
      return true;
    }
    throw err;
  }
}

export async function openWithPassword(filePath: string, password: string): Promise<number> {
  const bytes = new Uint8Array(fs.readFileSync(filePath));
  const doc = await pdfjs.getDocument({ data: bytes, password }).promise;
  const count = doc.numPages;
  await doc.destroy();
  return count;
}
```

---

## 6. Compression Engine Key Core (`src/services/pdf/compress.ts:344-438`)
*(File total: 593 lines. Lines 344-438 show text preservation logic and QPDF integration)*

```typescript
export async function compressPDF(
  fileOrBuffer: File | Blob | ArrayBuffer | Uint8Array,
  options: CompressOptions = {}
): Promise<CompressionResult> {
  const startTime = Date.now();
  const {
    mode = 'raster',
    preset = 'recommended',
    preserveColor = false,
    onProgress,
    signal,
  } = options;

  const originalBytes = await readFileBytes(fileOrBuffer);
  const originalSize = originalBytes.byteLength;

  if (signal?.aborted) {
    throw new Error('Operation cancelled by user.');
  }

  // --------------------------------------------------------------------------
  // MODE 1: "Keep text selectable" (No rasterizing; recompress images & streams)
  // --------------------------------------------------------------------------
  if (mode === 'keep_text') {
    if (onProgress) onProgress(1, 10, 2);

    const pdfDoc = await PDFDocument.load(originalBytes, { ignoreEncryption: true });
    let imagesRecompressed = 0;
    const totalObjects = pdfDoc.context.enumerateIndirectObjects().length;
    let processedObjects = 0;

    for (const [, obj] of pdfDoc.context.enumerateIndirectObjects()) {
      if (signal?.aborted) throw new Error('Operation cancelled by user.');

      processedObjects++;
      if (processedObjects % 20 === 0 && onProgress) {
        onProgress(Math.min(9, Math.round((processedObjects / totalObjects) * 8)), 10, 1);
      }

      if (obj instanceof PDFRawStream) {
        const subtype = obj.dict.get(PDFName.of('Subtype'));
        if (subtype === PDFName.of('Image')) {
          const recompressed = await recompressImageStream(obj.contents, 0.62);
          if (recompressed && recompressed.byteLength < obj.contents.byteLength) {
            (obj as any).contents = recompressed;
            obj.dict.set(PDFName.of('Filter'), PDFName.of('DCTDecode'));
            obj.dict.set(PDFName.of('Length'), PDFNumber.of(recompressed.byteLength));
            imagesRecompressed++;
          }
        }
      }
    }

    if (onProgress) onProgress(9, 10, 1);
    let generatedBytes = await pdfDoc.save({ useObjectStreams: true });

    // Optional qpdf lossless stream compression
    try {
      const { getPdfToolkit } = await import('./protect');
      const toolkit = await getPdfToolkit();
      const qpdfOptimized = await toolkit.compress(generatedBytes);
      if (qpdfOptimized.byteLength < generatedBytes.byteLength) {
        generatedBytes = qpdfOptimized;
      }
    } catch {
      // Use standard pdf-lib packed streams
    }

    if (onProgress) onProgress(10, 10, 0);

    const newSize = generatedBytes.byteLength;
    const isReduced = newSize < originalSize;
    const reductionRatio = isReduced ? ((originalSize - newSize) / originalSize) * 100 : 0;
    const durationMs = Date.now() - startTime;

    return {
      pdfBytes: isReduced ? generatedBytes : originalBytes,
      originalSize,
      newSize: isReduced ? newSize : originalSize,
      reductionRatio: Math.max(0, parseFloat(reductionRatio.toFixed(1))),
      isReduced,
      notes: isReduced
        ? `Preserved 100% of selectable text and fonts. Recompressed ${imagesRecompressed} embedded image(s) and optimized object streams. Saved ${parseFloat(reductionRatio.toFixed(1))}% of original size.`
        : 'This document contains mostly vector text or already-optimized data. Recompressing streams without converting text to images did not reduce file size. The original file has been preserved to avoid unnecessary bloat.',
      details: {
        durationMs,
        mode: 'keep_text',
        preset,
        pagesCount: pdfDoc.getPageCount(),
        isScan: false,
        colorPreserved: true,
        pagesConvertedToImages: false,
      },
    };
  }
  // ... Mode 2 raster loop follows
```

### Outline of Remainder of `compress.ts`
- `Lines 1-42`: Type declarations (`CompressionPreset`, `PresetConfig`) and preset definitions (`COMPRESSION_PRESETS`: Light 200 DPI, Recommended 150 DPI, Strong 110 DPI, Maximum 96 DPI).
- `Lines 43-78`: Result and Options interfaces (`CompressionResult`, `CompressOptions`).
- `Lines 79-125`: `recompressImageStream()` — decodes raw stream via `createImageBitmap` and re-encodes via JPEG `OffscreenCanvas`.
- `Lines 126-173`: `detectTextHeavy()` — extracts text from initial 5 pages to recommend mode.
- `Lines 174-267`: `processScanPagePixels()` — 256-bin luminance histogram, white/black clipping, grayscale conversion, and auto-levels curve.
- `Lines 268-340`: `findPresetForTargetSize()` — sample heuristic finding lowest DPI preset reaching target MB.
- `Lines 440-593`: Mode 2 (`raster`) loop over pages, OffscreenCanvas render, thumbnail creation (leaked), and final document serialization.

