# Clinch — Private, Local-First PDF, Image, Video & Mac File Toolkit

<div align="center">

[![License: MIT](https://img.shields.io/badge/License-MIT-B8341A.svg)](LICENSE)
[![CI](https://github.com/Rohit-Pandey10/Clinch/actions/workflows/ci.yml/badge.svg)](.github/workflows/ci.yml)
[![WCAG AA](https://img.shields.io/badge/Accessibility-WCAG%202.1%20AA-176E40)](https://www.w3.org/WAI/WCAG21/quickref/)
[![Offline First](https://img.shields.io/badge/PWA-Offline%20First-176E40)](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)
[![Zero Uploads](https://img.shields.io/badge/Privacy-100%25%20On--Device-181715)](#zero-upload-privacy-architecture)

**28 fast, free document and media tools running directly in your browser.**

Zero cloud uploads · Zero accounts · Zero watermarks · Higher local-compute limits · Offline-ready PWA

[**Open Live App → clinch-file.vercel.app**](https://clinch-file.vercel.app)

</div>

---

## Why Clinch?

Most online converters upload your private PDFs, contracts, photos, and videos to a remote server, impose strict file caps, and gate batch exports behind subscriptions.

**Clinch runs entirely inside your browser's memory** using WebAssembly and Web Workers. Because computation happens on your own hardware:

- **100% Private:** Zero bytes of your files or passwords ever leave your device. Disconnect Wi-Fi and it still works.
- **Higher Local Limits:** Built for desktop RAM instead of server quotas (PDF up to 500 MB / 1 GB merge, Office up to 250–500 MB, Images up to 500 MB, Video clips up to 500 MB in 32-bit FFmpeg WASM).
- **Zero Friction:** No sign-ups, no queues, no daily caps, no watermarks.
- **Editorial, Calm UI:** Warm archival paper / dark carbon surfaces, consistent typography scale, dedicated top-level sections (`PDF | Images | Video | Mac | Compress`), and a fast `⌘K` Spotlight command palette with typo-tolerant search.

---

## Complete Tool Directory (28 Tools)

### PDF — Organize
| Tool | Route | Engine |
| :--- | :--- | :--- |
| **Merge PDF** | `/merge-pdf` | `pdf-lib` vector merging |
| **Split PDF** | `/split-pdf` | `pdf-lib` + `jszip` |
| **Rotate PDF** | `/rotate-pdf` | `pdf-lib` `/Rotate` matrix transform |
| **Organize PDF** | `/organize-pdf` | `pdf-lib` + `pdfjs-dist` drag-and-drop |
| **Delete Pages** | `/delete-pages` | `pdf-lib` selective exclusion |
| **Extract Pages** | `/extract-pages` | `pdf-lib` range extraction |
| **Add Page Numbers** | `/add-page-numbers` | `pdf-lib` CropBox/Rotate-aware stamping |

### PDF & Office — Convert
| Tool | Route | Engine |
| :--- | :--- | :--- |
| **PDF to Word** | `/pdf-to-word` | `pdfjs-dist` + `docx` (Web Worker) |
| **Word to PDF** | `/word-to-pdf` | `mammoth` + `pdf-lib` + embedded fonts |
| **PDF to JPG** | `/pdf-to-jpg` | `pdfjs-dist` canvas renderer + `jszip` |
| **JPG to PDF** | `/jpg-to-pdf` | `pdf-lib` image embedder |
| **Excel to PDF** | `/excel-to-pdf` | `exceljs` + `pdf-lib` + `@pdf-lib/fontkit` |
| **PowerPoint to PDF** | `/powerpoint-to-pdf` | `jszip` OpenXML + `pdf-lib` + fontkit |

### Video Converter
| Tool | Route | Engine |
| :--- | :--- | :--- |
| **Video Converter** | `/video-converter` | Self-hosted FFmpeg WASM (`@ffmpeg/core@0.12.6`, MIT) — MP4, MOV, WebM, MKV, AVI, M4V, WMV, FLV, animated GIF, MP3/M4A/WAV extraction, trim, mute, compress |

### Mac Files Converter
| Tool | Route | Engine |
| :--- | :--- | :--- |
| **Mac Files** | `/mac-files` | `heic2any` (HEIC/HEIF), `utif2` (multi-page TIFF), `jszip` + `pdf-lib` (Pages, Numbers, Keynote QuickLook previews), pure-JS `.icns` icon extractor |

### Image Studio (JPG, PNG, WebP, AVIF, BMP, ICO, SVG)
| Tool | Route | Engine |
| :--- | :--- | :--- |
| **Resize Image** | `/resize-image` | HTML Canvas + batch ZIP (exact px, %, social presets) |
| **Compress Image** | `/compress-image` | Adjustable quality + target-KB binary search + EXIF strip |
| **Convert Image** | `/convert-image` | Canvas + pure-JS 24-bit BMP & multi-size `.ico` encoders |
| **Edit & Crop Image** | `/edit-image` | Crop, rotate, flip, brightness/contrast, grayscale, watermark, auto-trim |

### PDF — Edit & Annotate
| Tool | Route | Engine |
| :--- | :--- | :--- |
| **PDF Editor** | `/edit-pdf` | Full workspace: overlay text on detected lines, highlight, draw, shapes, whiteout, sign, insert images, stamps, sticky notes, visual crop, reorder/rotate/duplicate/insert/delete pages, Undo/Redo (`pdf-lib` + `pdfjs-dist`) |
| **Add Watermark** | `/watermark` | `pdf-lib` + Noto Sans Unicode (Latin, Devanagari, Arabic, CJK) |
| **Add Text** | `/add-text` | `pdf-lib` + `@pdf-lib/fontkit` multilingual Unicode |
| **Crop PDF** | `/crop-pdf` | `pdf-lib` `/CropBox` boundary editing |
| **PDF Metadata** | `/metadata` | `pdf-lib` Info dictionary & metadata sanitizer |

### PDF — Optimize & Secure
| Tool | Route | Engine |
| :--- | :--- | :--- |
| **Compress PDF** | `/compress-pdf` | Dual-mode: `qpdf` WASM lossless + scan-aware raster downsampling |
| **OCR Scanned PDF** | `/ocr-pdf` | Bundled `tesseract.js` Web Worker neural OCR |
| **Protect PDF** | `/protect-pdf` | AES-128 / AES-256 encryption (`@pdfsmaller/pdf-encrypt`) |
| **Unlock PDF** | `/unlock-pdf` | `qpdf` WebAssembly decryption |

---

## Local-Compute Limits

Defined in one source of truth: [`src/config/limits.ts`](src/config/limits.ts). Hard caps exist only to prevent browser/WebAssembly out-of-memory crashes; warning thresholds inform without blocking.

| Workload | Soft Warning | Hard Cap / Practical Limit |
| :--- | :--- | :--- |
| **PDF (standard tools)** | 500 MB | Non-blocking (browser RAM) |
| **Merge PDF** | — | Up to 1 GB total |
| **Images** | — | Up to 500 MB (no hard block) |
| **Word (`.docx`)** | 100 MB | 250 MB |
| **Excel / CSV** | 75 MB | 250 MB |
| **PowerPoint (`.pptx`)** | 150 MB | 500 MB |
| **OCR PDF** | — | Up to 250 MB / 100 pages |
| **Video (FFmpeg WASM)** | — | Best under 500 MB (32-bit WASM linear memory) |
| **Raster Guardrail** | Auto-downshift | 1 GB desktop / 256 MB low-memory + Safari `4096 px` cap |

---

## Zero-Upload Privacy Architecture

1. **Client-Side Execution:** Every decoder, converter, compressor, OCR worker, and video transcoder runs strictly inside browser RAM and Web Workers.
2. **Strict CSP (`vercel.json`):** No external fonts, no CDN scripts, no analytics leaking document contents. All fonts, WASM binaries, and models are self-hosted.
3. **Automatic Cleanup:** `useObjectUrls` revokes Blob and Object URLs on completion or unmount to free memory immediately.
4. **Offline Proof:** Load Clinch once, enable Airplane Mode, and continue converting files with zero network connectivity.

### Self-Hosted Runtime Assets (`public/`)
- **`public/qpdf.wasm`** — QPDF WebAssembly build for lossless PDF compression and decryption.
- **`public/ffmpeg/ffmpeg-core.{js,wasm}`** — Single-threaded MIT-licensed FFmpeg WASM core (`@ffmpeg/core@0.12.6`, no `SharedArrayBuffer`/COEP required; copied automatically on `postinstall` and gitignored).
- **`public/tesseract/`** — Tesseract.js core, worker, and English OCR language model (`eng.traineddata`).
- **`public/pdf.worker-*.mjs`** — Versioned PDF.js worker copied at build time for reliable offline caching.

---

## Key Architecture Highlights

- **Single Tool Registry:** [`src/data/tools.ts`](src/data/tools.ts) drives navigation menus, sidebars, search ranking, route metadata, FAQs, HowTo schema, and static SEO prerendering.
- **Typo-Tolerant Search (`⌘K`):** [`src/services/search/ranking.ts`](src/services/search/ranking.ts) indexes tool names, subtitles, SEO keywords, file extensions, and task synonyms (e.g. `heic`, `mov to mp4`, `strip exif`, `favicon`, `pages to pdf`) with Damerau-Levenshtein typo tolerance. Both the centered navbar `⌘K` palette and the Home inline search share the same scoring engine.
- **WCAG 2.1 AA Design System:** Unified type scale in [`tailwind.config.js`](tailwind.config.js), verified contrast tokens in [`src/styles/tokens.test.ts`](src/styles/tokens.test.ts), full keyboard navigation, and accessible skip links.
- **Static SEO Prerendering:** Post-build script [`scripts/prerender-seo.mjs`](scripts/prerender-seo.mjs) generates dedicated HTML files, canonical URLs, Open Graph/Twitter cards, `WebApplication`/`BreadcrumbList`/`HowTo`/`FAQPage` JSON-LD, `sitemap.xml`, and service worker cache hashes for every route.

---

## Local Development

### Prerequisites
- Node.js `>= 22.6.0`
- `npm`

### Setup
```bash
git clone https://github.com/Rohit-Pandey10/Clinch.git
cd Clinch
npm install
npm run dev
```

### Verification Commands
```bash
# Tailwind utility guard + TypeScript + ESLint
npm run lint

# Vitest unit & integration suite (27 files, 196 tests)
npm test

# Production build + static SEO prerendering (34 routes)
npm run build

# Playwright end-to-end & Axe WCAG AA audit
npm run test:e2e
```

---

## Contributing & License

Contributions, bug reports, and pull requests are welcome at [github.com/Rohit-Pandey10/Clinch](https://github.com/Rohit-Pandey10/Clinch).

Licensed under the [MIT License](LICENSE).

PDF Editor whiteout and text overlays are visual only. Original PDF content remains in the file.
