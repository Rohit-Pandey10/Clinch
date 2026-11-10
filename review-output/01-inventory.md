# 01 Inventory & Codebase Structure

## 1. Tracked Files & Volume Summary

Total tracked files: **384** (including test fixtures, graphify outputs, and screenshots).
Total source lines in `src/`: **19,454 lines** across 53 `.tsx` files, 37 `.ts` files, and 1 `.css` file.

### Breakdown by Directory
- `src/`: 91 files, 19,454 lines of code
- `tests/`: 15 test files and 44 binary fixtures (`.pdf`, `.docx`, `.xlsx`, `.pptx`, `.ole2`)
- `scripts/`: 8 helper scripts for fixture generation and asset syncing
- `public/`: 16 assets (PWA icons, fonts, wasm binaries, Tesseract core/weights, service worker)
- `graphify-out/`: 23 tracked artifacts (graph database dumps and reports)

### Top 20 Largest Source Files (by line count)

| Line Count | File Path | Primary Responsibility |
|---|---|---|
| 1,152 | `src/components/spotlight/Spotlight.tsx` | Monolithic Tahoe Spotlight modal: fuzzy search, keyboard nav, format chips, recent tools, drag & render |
| 739 | `src/workers/pdfToWord.worker.ts` | PDF-to-Word DOCX generation worker: text layout, bounding box analysis, font metrics, table heuristics |
| 698 | `src/data/seoData.ts` | Static dictionary of route metadata, OG headers, meta tags, and schema.org JSON-LD definitions |
| 645 | `src/workers/excel.worker.ts` | Excel-to-PDF worker: SheetJS workbook parsing, cell layout calculation, pagination, PDF-lib table drawing |
| 609 | `src/index.css` | Global styling tokens, dark/light theme variables, custom Tahoe glassmorphism, keyframes |
| 596 | `src/pages/Home.tsx` | Main landing page: hero, search trigger, category chips, tool card grid, feature section |
| 593 | `src/services/pdf/compress.ts` | Compression engine: DPI downsampling, auto-levels paper white flattening, scan detection, qpdf WASM streams |
| 573 | `src/pages/CompressPDF.tsx` | Compression workflow UI: preset selector, side-by-side preview slider, progress estimation, cancellation |
| 518 | `src/services/pdf/word.ts` | Word-to-PDF engine: Mammoth/DOM parser, fontkit font embedding, custom paragraph line wrapper |
| 507 | `src/components/tools/ToolLayout.tsx` | Universal tool shell: macOS header, collapsible tool drawer, dropzone stage, action buttons, dock wrapper |
| 497 | `src/workers/pptx.worker.ts` | PPTX-to-PDF worker: XML slide parser, text extraction, shape coordinate mapping, PDF-lib drawing |
| 496 | `src/utils/fileValidation.ts` | Magic byte sniffer: validates PDF headers, ZIP PK headers, detects OLE2 legacy Office formats |
| 438 | `src/pages/ExcelToPDF.tsx` | Excel conversion UI: sheet selector, orientation toggle, gridlines toggle, worker dispatcher |
| 432 | `src/pages/ProtectPDF.tsx` | PDF encryption UI: password strength meter, permissions flags (print/copy/modify), AES mode toggle |
| 428 | `src/pages/PDFToWord.tsx` | PDF-to-Word UI: reflowable vs layout mode, extraction metrics display, worker orchestration |
| 368 | `src/components/layout/Header.tsx` | macOS Tahoe menu bar: Apple menu, dynamic dropdown menus for 5 tool categories, theme toggle, time |
| 351 | `src/pages/SplitPDF.tsx` | Split PDF UI: page grid selector, custom range parser, individual page extraction |
| 345 | `src/components/upload/FileDropzone.tsx` | File upload target: drag & drop micro-interactions, paste (Cmd+V) listener, file input trigger |
| 332 | `src/pages/JPGToPDF.tsx` | Image-to-PDF UI: multi-image reordering, orientation, margins, canvas-based image packaging |
| 326 | `src/components/upload/FileList.tsx` | Uploaded items list: thumbnail previews, reorder up/down buttons, remove button, sort by name |

---

## 2. Entry Points & Routing Table

### Entry Points
- `index.html`: Base HTML template, PWA meta tags, JSON-LD structured data, fonts, entry script `<script type="module" src="/src/main.tsx">`.
- `src/main.tsx`: React DOM root mounting, early theme preference initialization from `localStorage`, and early import of `./services/pdf/pdfjsConfig`.
- `public/sw.js`: Service worker implementing Network-First for HTML navigation and Cache-First for static/hashed assets.

### Routing Table (`src/App.tsx`)
All tool routes are wrapped in `React.lazy()` via `lazyWithRetry()` with fallback `<PageLoader />`.

| Path | Component | Lazy Chunk Name | Category |
|---|---|---|---|
| `/_test-crash` | `TestCrash` | Inline in `App.tsx` | Debug / Test Harness (**Shipped to Prod**) |
| `/` | `Home` | `Home-*.js` | Landing |
| `/merge-pdf` | `MergePDF` | `MergePDF-*.js` | Organize |
| `/split-pdf` | `SplitPDF` | `SplitPDF-*.js` | Organize |
| `/compress-pdf` | `CompressPDF` | `CompressPDF-*.js` | Optimize |
| `/pdf-to-jpg` | `PDFToJPG` | `PDFToJPG-*.js` | Convert |
| `/jpg-to-pdf` | `JPGToPDF` | `JPGToPDF-*.js` | Convert |
| `/rotate-pdf` | `RotatePDF` | `RotatePDF-*.js` | Organize |
| `/organize-pdf` | `OrganizePDF` | `OrganizePDF-*.js` | Organize |
| `/delete-pages` | `DeletePages` | `DeletePages-*.js` | Organize |
| `/extract-pages` | `ExtractPages` | `ExtractPages-*.js` | Organize |
| `/add-page-numbers` | `AddPageNumbers` | `AddPageNumbers-*.js` | Edit |
| `/watermark` | `WatermarkPDF` | `WatermarkPDF-*.js` | Edit |
| `/pdf-to-word` | `PDFToWord` | `PDFToWord-*.js` | Convert |
| `/word-to-pdf` | `WordToPDF` | `WordToPDF-*.js` | Convert |
| `/add-text` | `AddTextPDF` | `AddTextPDF-*.js` | Edit |
| `/crop-pdf` | `CropPDF` | `CropPDF-*.js` | Edit |
| `/metadata` | `PDFMetadata` | `PDFMetadata-*.js` | Advanced |
| `/ocr-pdf` | `OCRPDF` | `OCRPDF-*.js` | Advanced |
| `/unlock-pdf` | `UnlockPDF` | `UnlockPDF-*.js` | Advanced |
| `/protect-pdf` | `ProtectPDF` | `ProtectPDF-*.js` | Advanced |
| `/excel-to-pdf` | `ExcelToPDF` | `ExcelToPDF-*.js` | Convert |
| `/powerpoint-to-pdf` | `PowerPointToPDF` | `PowerPointToPDF-*.js` | Convert |
| `/privacy` | `Privacy` | `Privacy-*.js` | Legal / Trust |
| `*` | `NotFound` | `NotFound-*.js` | Fallback (404) |

---

## 3. Tool Registry & Duplication Audit

### Canonical Definition: `src/data/tools.ts`
The registry defines 21 active tools using the `ToolDefinition` interface:
```typescript
export interface ToolDefinition {
  id: string;              // Unique slug, e.g. 'merge-pdf'
  name: string;            // Display title, e.g. 'Merge PDF'
  description: string;     // Full description
  shortSubtitle?: string;  // Compact subtitle for Spotlight cards
  path: string;            // Route pathname, e.g. '/merge-pdf'
  category: ToolCategory;  // 'organize' | 'convert' | 'edit' | 'optimize' | 'advanced'
  iconName: string;        // Lucide icon identifier
  isPopular?: boolean;     // Flag for home & spotlight top suggestions
  status: 'ready' | 'beta' | 'coming-soon';
  acceptedFormats?: string[];
  keywords?: string[];
}
```

### Is There ONE Source of Truth?
**NO.** While `src/data/tools.ts` is imported by most modules, tool metadata and category structures are duplicated and hardcoded in multiple places:

1. **Category Array Duplication**: The 5 categories and their mapping to `TOOLS.filter(t => t.category === ...)` is copy-pasted verbatim across three major components:
   - `src/components/layout/Header.tsx:55-61`
   - `src/components/tools/ToolLayout.tsx:82-88`
   - `src/pages/Home.tsx:68-74`
2. **Dock Items Re-Declaration (`src/components/layout/Dock.tsx:27-77`)**:
   `Dock.tsx` maintains its own independent `DOCK_ITEMS` constant. It hardcodes names, icons (`Files`, `Layers`, `Scissors`, `Minimize2`, `Grid`), paths, and custom category gradients instead of deriving them from `TOOLS`.
3. **Spotlight Hardcoded Cards (`src/components/spotlight/Spotlight.tsx:47-73, 270-300`)**:
   `Spotlight.tsx` re-defines `FORMAT_CARDS` (PDF to Word, JPG to PDF, Compress, Excel to PDF) with inline SVG icons and hardcoded badge strings, bypassing `TOOLS`. It also re-declares `PDF_FILTER_PILLS` and `PDFCRAFT_FILES`.
4. **App Routing Table (`src/App.tsx:108-130`)**:
   `App.tsx` manually lists every route element instead of mapping over `TOOLS`.

---

## 4. Package.json & Dependencies Audit

### Scripts
```json
{
  "dev": "vite",
  "build": "tsc -b && vite build",
  "preview": "vite preview",
  "lint": "tsc --noEmit",
  "test:e2e": "playwright test",
  "postinstall": "mkdir -p public/fonts && cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs public/pdf.worker.min.mjs && cp node_modules/pdfstudio/dist/wasm/qpdf.wasm public/qpdf.wasm && node scripts/copy-fonts.mjs"
}
```
- **Engines**: `engines` field is **missing** in `package.json`. No Node.js or npm version is pinned.
- **Linting**: `"lint": "tsc --noEmit"`. There is **no ESLint, Prettier, or linter** installed or configured.
- **Lockfile**: `package-lock.json` is tracked (version 3, 6,147 lines).

### Production Dependencies (`dependencies`)

| Package | Version | Purpose in Codebase | Notes / Hygiene |
|---|---|---|---|
| `@pdf-lib/fontkit` | `^1.1.1` | Custom TTF/OTF font embedding for pdf-lib | Used in `word.ts` |
| `@pdfsmaller/pdf-encrypt` | `^1.2.0` | AES-256 PDF encryption | Used in `protect.ts` and `protect.worker.ts` |
| `@xmldom/xmldom` | `^0.9.12` | XML DOM parsing for PPTX slides | Used in `pptx.worker.ts` |
| `browser-image-compression` | `^2.0.2` | Image compression | **UNUSED**. Not imported anywhere in `src/` |
| `docx` | `^9.1.1` | DOCX file generation from PDF text layout | Used in `pdfToWord.worker.ts` |
| `docx-preview` | `^0.4.1` | DOCX rendering preview | Used in `WordToPDF.tsx` preview |
| `exceljs` | `^4.4.0` | Excel file manipulation | Transitive dep introduces vulnerable `uuid` |
| `jszip` | `^3.10.1` | ZIP compression for multi-image downloads | Used in `images.ts`, `PDFToJPG.tsx` |
| `lucide-react` | `^1.16.0` | UI icon set | Used throughout UI |
| `mammoth` | `^1.9.1` | Word (.docx) HTML/text extraction | Used in `conversion.ts` and `word.ts` |
| `pdf-lib` | `^1.17.1` | PDF manipulation (merge, split, watermark, page boxes) | Core engine |
| `pdfjs-dist` | `^4.10.38` | PDF page rendering and text layer extraction | Core engine |
| `pdfstudio` | `^0.4.0` | WebAssembly QPDF wrapper for PDF linearization & decrypt | Used in `compress.ts` and `protect.ts` |
| `react` | `^18.3.1` | Frontend framework | Core |
| `react-dom` | `^18.3.1` | React DOM renderer | Core |
| `react-router-dom` | `^6.28.1` | Client-side routing | Has Moderate CVE-2025-68470 advisories |
| `tesseract.js` | `^5.1.1` | Client-side WASM OCR engine | Used in `ocr.ts` |
| `xlsx` | `^0.18.5` | Spreadsheet parsing (SheetJS) | **High Severity Prototype Pollution CVE** |

### Dev Dependencies
Includes Playwright (`^1.64.1`), Axe-core Playwright (`^4.14.0`), Vite (`^6.0.7`), TypeScript (`^5.7.2`), Tailwind CSS (`^3.4.17`), PostCSS, Autoprefixer, and font packages (`@fontsource/*`). Note that `@stll/folio-fonts`, `@fontsource/carlito`, and `@fontsource/caladea` were flagged by depcheck as unused.

