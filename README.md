# Clinch — 100% Client-Side PDF Workstation

<div align="center">

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![CI](https://github.com/Rohit-Pandey10/Clinch/actions/workflows/ci.yml/badge.svg)](.github/workflows/ci.yml)
[![WCAG AA](https://img.shields.io/badge/Accessibility-WCAG%202.1%20AA-success)](https://www.w3.org/WAI/WCAG21/quickref/)
[![Offline First](https://img.shields.io/badge/PWA-Offline%20First-green)](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)
[![Zero Cloud Uploads](https://img.shields.io/badge/Privacy-100%25%20On--Device-brightgreen)](#zero-upload-privacy-guarantee)

**A professional, authentic macOS Sequoia/Tahoe desktop PDF suite running entirely in browser RAM.**  
Zero cloud uploads · Zero document telemetry · Zero server costs · Instant execution.

[**Explore Live Production App**](https://clinch-file.vercel.app)

</div>

---

## Overview

**Clinch** is a production-grade personal document toolkit modeled after the macOS desktop paradigm. It provides 21 essential PDF manipulation tools directly in the browser using WebAssembly and Web Workers.

Your documents **never leave your device**. All decompression, rasterization, OCR neural network execution, AES-256 encryption, and format conversion happens in local browser memory.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                             macOS Menubar & Toolbar                         │
├──────────────────┬──────────────────────────────────────────────────────────┤
│                  │  Tahoe Liquid Glass Spotlight (⌘K)                       │
│  macOS           │  ┌─────────────────────────────────────────────────────┐ │
│  Source List     │  │ 🔍 Search tools, actions, file types...         ⌘K  │ │
│  Sidebar         │  └─────────────────────────────────────────────────────┘ │
│                  │                                                          │
│  • Organize (5)  │  Interactive Tool Canvas                                 │
│  • Convert (6)   │  ┌─────────────────────────────────────────────────────┐ │
│  • Edit (5)      │  │                                                     │ │
│  • Optimize (1)  │  │  Client-Side WebAssembly & Web Workers Engine       │ │
│  • Advanced (4)  │  │  (pdf-lib, PDF.js, QPDF WASM, Tesseract.js)          │ │
│                  │  │                                                     │ │
│                  │  └─────────────────────────────────────────────────────┘ │
├──────────────────┴──────────────────────────────────────────────────────────┤
│                           macOS Interactive Dock                            │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Complete Tool Matrix (21 Native Tools)

| Category | Tool | Route | Engine / Technology | Text Preserved? |
| :--- | :--- | :--- | :--- | :--- |
| **Organize** | **Merge PDF** | `/merge-pdf` | `pdf-lib` vector page merging | Yes |
| | **Split PDF** | `/split-pdf` | `pdf-lib` + `jszip` archive generation | Yes |
| | **Rotate PDF** | `/rotate-pdf` | `pdf-lib` `/Rotate` matrix transforms | Yes |
| | **Organize Pages** | `/organize-pdf` | `pdf-lib` + `pdfjs-dist` visual reordering | Yes |
| | **Delete Pages** | `/delete-pages` | `pdf-lib` selective page exclusion | Yes |
| | **Extract Pages** | `/extract-pages` | `pdf-lib` range extraction | Yes |
| **Convert** | **PDF to JPG/PNG** | `/pdf-to-jpg` | `pdfjs-dist` Canvas renderer + `jszip` | N/A (Image) |
| | **JPG to PDF** | `/jpg-to-pdf` | `pdf-lib` image embedder | Yes |
| | **PDF to Word** | `/pdf-to-word` | `pdfjs-dist` + `docx` in Web Worker | Yes (Editable docx) |
| | **Word to PDF** | `/word-to-pdf` | `mammoth` + `pdf-lib` | Yes |
| | **Excel to PDF** | `/excel-to-pdf` | `exceljs` + `pdf-lib` + `@pdf-lib/fontkit` | Yes |
| | **PowerPoint to PDF**| `/powerpoint-to-pdf`| `jszip` OpenXML + `pdf-lib` + fontkit | Yes |
| **Edit** | **Watermark** | `/watermark` | `pdf-lib` with rotated offset geometry & Noto Sans Unicode | Yes |
| | **Add Page Numbers**| `/add-page-numbers` | `pdf-lib` with CropBox/Rotate frame geometry | Yes |
| | **Add Text** | `/add-text` | `pdf-lib` + `@pdf-lib/fontkit` (Latin + Devanagari + CJK) | Yes |
| | **Crop PDF** | `/crop-pdf` | `pdf-lib` `/CropBox` geometry calculation | Yes |
| | **Edit Metadata** | `/metadata` | `pdf-lib` Info Dictionary & XMP metadata | Yes |
| **Optimize** | **Compress PDF** | `/compress-pdf` | Dual-mode: `qpdf` WASM + Canvas downsampler | Choice (Yes/No) |
| **Advanced** | **Protect PDF** | `/protect-pdf` | ISO 32000-1 AES-256 encryption (`@pdfsmaller/pdf-encrypt`) | Yes |
| | **Unlock PDF** | `/unlock-pdf` | `qpdf` WebAssembly decryption engine | Yes |
| | **OCR PDF** | `/ocr-pdf` | Bundled `tesseract.js` neural network WASM | Plain Text Output |

---

## Architecture & Design Highlights

### 1. Single Source of Truth
All menus, sidebars, dock launchers, spotlight results, footers, and routing derive from a unified tool registry in [`src/data/tools.ts`](src/data/tools.ts), ensuring zero duplication across components.

### 2. Decomposed Spotlight Search
Spotlight search is modularized into high-cohesion subcomponents:
- `SpotlightSearchInput`: Capsule input with inline ghost completion chip (2px visual gap).
- `SpotlightPanel`: Filter chips, dynamic format definitions (PDF, Word, Excel, PPTX), and result rows.
- `SpotlightRow`: Top-hit row, subsequent tool rows, and quick actions.
- `useSpotlightKeyboard`: Arrow navigation, glider animation mathematics, Tab completion, and Enter activation.
- `SpotlightIcons`: Handcrafted SVG Tahoe icons.

### 3. Route-Level Error Boundary
Every tool runs within an isolated error boundary. If a corrupted PDF throws an uncaught error in a worker, the outer macOS Menubar and bottom Dock remain fully responsive, allowing users to switch tools or return to Home effortlessly without a browser crash.

### 4. WCAG 2.1 AA Accessibility
- **Semantic Headings**: Authentic `<h1>` on Home and consistent hierarchy across all tool views.
- **Accessible Skip Link**: Allows keyboard navigation to jump directly to `#main-content`.
- **High-Contrast Design Tokens**: All badges, tertiary labels, and secondary texts pass WCAG AA (> 4.5:1 ratio).
- **Clean ARIA Attributes**: `aria-activedescendant` is populated strictly when the combobox listbox is visible.

---

## Zero-Upload Privacy Guarantee

1. **Origin-Isolated Processing**: Document streams and array buffers are decoded inside browser memory using WebAssembly (`qpdf.wasm`) and local Web Workers (`tesseract.js`, `pdfToWord.worker.ts`).
2. **Zero Cloud Uploads**: The application has zero backend API endpoints for document storage.
3. **No File Telemetry**: Network activity is restricted to static asset retrieval (JS chunks, WASM binaries, font subsets).
4. **Immediate Memory Cleanup**: Revocation hooks (`useObjectUrls`) automatically release browser object URLs and Blob references upon completion or unmount.

### Vendored Client-Side Assets (`public/`)
Because Clinch runs 100% client-side and supports offline PWA usage without external CDN dependencies, the following runtime binaries and models are vendored in `public/`:
- **`qpdf.wasm`**: WebAssembly build of QPDF for lossless PDF compression and password decryption.
- **`public/tesseract/`**: Tesseract.js WASM core, worker, and `eng.traineddata` model for on-device OCR.
- **`pdf.worker-4.10.38.mjs` / `pdf.worker.min.mjs`**: Versioned PDF.js worker loaded at runtime (`src/services/pdf/pdfjsConfig.ts`, `src/workers/pdfToWord.worker.ts`) and unversioned fallback precached by `public/sw.js`.

---

## Local Development & Testing

### Prerequisites
- Node.js 22.6 or higher
- npm or pnpm

### Setup
```bash
# Clone the repository
git clone https://github.com/Rohit-Pandey10/Clinch.git
cd Clinch

# Install dependencies
npm install

# Run development server
npm run dev
```

### Verification & Quality Commands

```bash
# 1. Type check & ESLint
npm run lint

# 2. Vitest Unit & Integration Suite (19 files, 84 tests)
npm test

# 3. Production Build & Static SEO Prerendering
npm run build

# 4. Playwright End-to-End Suite & Axe WCAG AA Audit
npx playwright test
```

---

## Continuous Integration (CI)

Every commit and pull request triggers a multi-stage GitHub Actions pipeline (`.github/workflows/ci.yml`):
1. **TypeScript Typecheck**: `tsc --noEmit`
2. **ESLint**: Flat config validation with 0 errors
3. **Vitest Unit Suite**: Full coverage across `services/*`, workers, and utilities
4. **Production Build**: Vite build + SEO prerendering + SW hash generation
5. **Playwright E2E & Axe**: End-to-end user workflows and automated WCAG AA accessibility audits against `vite preview`
6. **Artifact Upload**: Automated test report uploads on failure for fast diagnosis

---

## License

Clinch is open source software licensed under the [MIT License](LICENSE).
