# 06 Performance, Bundle Size & Runtime Behavior

---

## 1. Production Build Chunk Analysis

Production build was compiled via `npm run build` (`vite build`).

### Top 25 Production Chunks by Size

| Chunk File | Raw Size | Gzip Size | Chunk Type | Load Trigger |
|---|---|---|---|---|
| `excel.worker-2zxgAuTq.js` | **2,378.5 KB** | 876.8 KB | Web Worker | On-demand (Excel to PDF) |
| `qpdf-DPxze0U1.wasm` | **2,192.1 KB** | 677.7 KB | WebAssembly | On-demand (Compress / Unlock) |
| `pptx.worker-Dmun8P3W.js` | **1,309.8 KB** | 558.7 KB | Web Worker | On-demand (PowerPoint to PDF) |
| `pdfToWord.worker-L3BVIZ4p.js` | **950.3 KB** | 329.0 KB | Web Worker | On-demand (PDF to Word) |
| `protect.worker-B5J2UlTi.js` | **440.3 KB** | 182.5 KB | Web Worker | On-demand (Protect PDF) |
| `vendor-pdflib-UIDlF9p7.js` | **420.1 KB** | 174.1 KB | Vendor Chunk | **Preloaded on Home (`<link rel="modulepreload">`)** |
| `ExcelToPDF-CwC7dR4R.js` | **337.7 KB** | 115.6 KB | Lazy Route | On route `/excel-to-pdf` |
| `vendor-pdfjs-C7Q6KRDh.js` | **325.2 KB** | 95.8 KB | Vendor Chunk | **Preloaded on Home (`<link rel="modulepreload">`)** |
| `vendor-office-_MExx4JQ.js` | **303.4 KB** | 97.3 KB | Vendor Chunk | On Word/Office routes |
| `index-DbikK39j.js` | **281.9 KB** | 84.0 KB | App Root JS | Initial Page Load |
| `index-CKicl8vG.css` | **91.0 KB** | 26.5 KB | App CSS | Initial Page Load |
| `qpdf-BB20d5BF.js` | **39.7 KB** | 14.2 KB | Helper JS | On-demand |
| `CompressPDF-BBnGsHDh.js` | **29.0 KB** | 8.7 KB | Lazy Route | On route `/compress-pdf` |
| `index-7PqID0vt.js` | **20.5 KB** | 8.5 KB | Helper JS | Initial Page Load |
| `Home-D-5jbUJQ.js` | **16.6 KB** | 4.3 KB | Lazy Route | On route `/` |
| `vendor-tesseract-D4dlqTVA.js` | **16.4 KB** | 7.0 KB | Vendor Chunk | On route `/ocr-pdf` |
| `ToolLayout-3buDovgR.js` | **14.1 KB** | 4.0 KB | Shared UI | On any tool route |
| `MergePDF-DyfdVKki.js` | **13.7 KB** | 4.7 KB | Lazy Route | On route `/merge-pdf` |
| `PDFToWord-bOZWAFzd.js` | **13.1 KB** | 4.3 KB | Lazy Route | On route `/pdf-to-word` |
| `ProtectPDF-CJqMqFD_.js` | **11.7 KB** | 3.9 KB | Lazy Route | On route `/protect-pdf` |
| `PowerPointToPDF-CpNcvu3y.js`| **8.7 KB** | 3.3 KB | Lazy Route | On route `/powerpoint-to-pdf` |
| `fileValidation-DqIsBmYG.js` | **8.5 KB** | 1.9 KB | Utility | On-demand |
| `WatermarkPDF-3Q59vZdJ.js` | **8.0 KB** | 2.7 KB | Lazy Route | On route `/watermark` |
| `JPGToPDF-CQ54hem2.js` | **7.4 KB** | 2.7 KB | Lazy Route | On route `/jpg-to-pdf` |
| `SplitPDF-Diqxk1tS.js` | **7.2 KB** | 2.8 KB | Lazy Route | On route `/split-pdf` |

---

## 2. Initial Page Payload & Preload Leak

### Initial Download on Homepage (`/`)
When a user loads the root URL `/`, `index.html` requests:
1. `index-DbikK39j.js`: 281.9 KB (84 KB gzip)
2. `index-CKicl8vG.css`: 91.0 KB (26.5 KB gzip)
3. `vendor-pdflib-UIDlF9p7.js`: 420.1 KB (174.1 KB gzip) — **Preloaded**
4. `vendor-pdfjs-C7Q6KRDh.js`: 325.2 KB (95.8 KB gzip) — **Preloaded**

**Total Initial JavaScript Transfer**: **~362 KB gzipped (1.05 MB uncompressed)**.

### Root Cause of Preload Leak
`src/main.tsx:23` executes:
```typescript
import './services/pdf/pdfjsConfig';
```
Because `pdfjsConfig` statically references `pdfjs-dist`, and `pdf-lib` is pulled into the entry dependency graph, Vite automatically injects `<link rel="modulepreload">` for both heavy vendor chunks into `dist/index.html`. Users who only visit the home page to read about tools or browse features still download the entire PDF parsing and generation engines immediately.

---

## 3. Lighthouse Mobile Audit Results

Audited using `lighthouse` against the local production preview server (`http://127.0.0.1:4173`) using simulated mobile throttling (Moto G4).

### Scorecard Comparison

| Metric | Homepage (`/`) | Compress PDF (`/compress-pdf`) | Target Threshold |
|---|---|---|---|
| **Performance Score** | **89** / 100 | **89** / 100 | ≥ 90 |
| **Accessibility Score** | **86** / 100 | **91** / 100 | ≥ 95 |
| **Best Practices Score** | **100** / 100 | **100** / 100 | 100 |
| **SEO Score** | **100** / 100 | **100** / 100 | 100 |
| **First Contentful Paint (FCP)**| 0.9 s | 0.9 s | < 1.8 s |
| **Largest Contentful Paint (LCP)**| **3.8 s** | **3.8 s** | < 2.5 s |
| **Total Blocking Time (TBT)** | 0 ms | 0 ms | < 200 ms |
| **Cumulative Layout Shift (CLS)**| 0.002 | 0.009 | < 0.10 |
| **Speed Index** | 2.8 s | 1.0 s | < 3.4 s |

### Top Optimization Opportunities Identified by Lighthouse
1. **Reduce unused JavaScript**: Estimated savings of **208 KiB (1,260 ms)** on Home due to preloaded `vendor-pdflib` and `vendor-pdfjs` chunks.
2. **Reduce unused CSS**: Estimated savings of **21 KiB (150 ms)** in global Tailwind utility stylesheets.
3. **LCP Optimization (3.8s)**: Largest text paint element on mobile is delayed while preloaded JS modules evaluate.

---

## 4. Heavy CSS & Compositing Layers

### `backdrop-filter` Layer Assessment
The application uses macOS Tahoe-style frosted glass (`backdrop-blur-md`, `backdrop-blur-2xl`).
- **Home View**: 5 distinct elements with active backdrop filters visible concurrently:
  - Header navigation bar (`Header.tsx:308`)
  - Dock container (`Dock.tsx:111`, `backdrop-blur-2xl`)
  - Spotlight search capsule (`Spotlight.tsx:1140`)
  - Category filter pills (`Home.tsx:362`)
- **Impact on Low-End Mobile**: Multiple simultaneous stacking contexts with `backdrop-filter` force continuous GPU offscreen re-renders during scrolling, causing frame drops on mid-range mobile devices.
- **Fallbacks**: Standard `-webkit-backdrop-filter` is applied via Tailwind's PostCSS preset.

