# Feature Status & Implementation Matrix

PaperForge is a 100% client-side, zero-backend, privacy-first PDF utility suite built with React 18+, TypeScript, Vite, Tailwind CSS, pdf-lib, PDF.js, qpdf WASM, and browser APIs. It is designed to deploy on Vercel's free Hobby plan with ₹0/month operating cost.

## 1. Core PDF Tools

| Feature | Route | Status | Engine / Method | Client-Side Only | Test Status | Known Limitations & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Merge PDF** | `/merge-pdf` | **Completed** | `pdf-lib` in-memory stream merge | Yes (100%) | Verified & Tested | Handles multi-file reordering, page copying, and unified document generation with no size upload barriers. |
| **Split PDF** | `/split-pdf` | **Completed** | `pdf-lib` + `jszip` | Yes (100%) | Verified & Tested | Three operational modes: single merged range, all pages to ZIP, or custom comma-separated range groupings. |
| **Rotate PDF** | `/rotate-pdf` | **Completed** | `pdf-lib` rotation angle matrices | Yes (100%) | Verified & Tested (E2E) | Bulk +90°, +180°, +270° actions and per-page visual thumbnail rotation. Page rotation values verified with pdf-lib. |
| **Organize PDF**| `/organize-pdf`| **Completed** | `pdf-lib` + `pdfjs-dist` | Yes (100%) | Verified & Tested (E2E) | Interactive page reordering, duplication, rotation, deletion with Undo/Redo history stack. Output page count and order verified by extracted text. |
| **Delete Pages** | `/delete-pages` | **Completed** | `pdf-lib` | Yes (100%) | Verified & Tested (E2E) | Multi-select page cards or range input to remove unwanted pages and produce a clean document. Preserves remaining pages intact. |
| **Extract Pages**| `/extract-pages`| **Completed** | `pdf-lib` + `jszip` | Yes (100%) | Verified & Tested (E2E) | Extract selected pages into a single consolidated PDF or separate individual files. Verifies extracted page content order. |
| **JPG to PDF** | `/jpg-to-pdf` | **Completed** | `pdf-lib` + Canvas normalizer | Yes (100%) | Verified & Tested (E2E) | Supports JPG, PNG, and WebP images. Configurable page dimensions (A4, Letter, Fit to image), margins, and orientation. Verified page count & aspect ratio. |
| **PDF to JPG** | `/pdf-to-jpg` | **Completed** | `pdfjs-dist` + Canvas + `jszip` | Yes (100%) | Verified & Tested (E2E) | Rasterizes pages at 1x, 1.5x (HD), or 2x (Ultra HD) resolution to JPG or PNG with batch ZIP download. Verified zip contents and image count. |

## 2. Editing & Annotation Tools

| Feature | Route | Status | Engine / Method | Client-Side Only | Test Status | Known Limitations & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Add Watermark** | `/watermark` | **Completed** | `pdf-lib` vector font embedding | Yes (100%) | Verified & Tested (E2E) | Text watermark with custom text, opacity (5% - 100%), rotation (-90° to 90°), color picker, and custom page ranges. Verifies text appears on intended pages only. |
| **Add Page Numbers** | `/add-page-numbers` | **Completed** | `pdf-lib` Helvetica glyphs | Yes (100%) | Verified & Tested (E2E) | Header/Footer positions, Left/Center/Right alignment, starting number, font size, and format choices (`Page 1 of n`, `Page 1`, `1`). Target pages verified by text. |
| **Add Text to PDF** | `/add-text` | **Completed** | `pdf-lib` | Yes (100%) | Verified & Tested (E2E) | Add text stamps with exact X/Y coordinate sliders, custom font sizes, colors, and page targets. Content existence verified on output reopen. |
| **Crop PDF** | `/crop-pdf` | **Completed** | `pdf-lib` `setCropBox` | Yes (100%) | Verified & Tested (E2E) | Trims outer page margins (top, bottom, left, right) in point measurements. CropBox bounds reduction verified via pdf-lib. |
| **PDF Metadata** | `/metadata` | **Completed** | `pdf-lib` Info dictionary | Yes (100%) | Verified & Tested (E2E) | Reads and modifies Title, Author, Subject, Keywords, Creator, and modification timestamps. Verified loaded values and saved values. |
| **Add Image to PDF** | `/add-image` | **Planned** | `pdf-lib` image embedder | Yes (100%) | Planned | Enables inserting PNG/JPG/WebP images onto PDF pages with custom position, size, opacity, and target pages. Kept off active menu until fully implemented. |

## 3. Advanced Tools, Encryption & Conversions

| Feature | Route | Status | Engine / Method | Client-Side Only | Test Status | Known Limitations & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Compress PDF** | `/compress-pdf` | **Completed** | Dual-mode engine: `pdfstudio` (qpdf WASM) + `pdf-lib` + `OffscreenCanvas` | Yes (100%) | Verified & Tested (E2E) | **Mode 1 ("Keep text selectable")**: Lossless stream repacking + embedded image recompression + object stream optimization (no page rasterization; preserves all fonts & vector text).<br>**Mode 2 ("Maximum compression")**: OffscreenCanvas page rasterization with presets (Low 1.5x/0.8, Recommended 1.25x/0.6, Extreme 1.0x/0.4).<br>Auto-warns if file is text-heavy or >100MB. Stress-tested up to 50MB. Honest feedback preserves original file when output is not reduced. |
| **Protect PDF** | `/protect-pdf` | **Completed** | `@pdfsmaller/pdf-encrypt` (v1.2.0, MIT, ~17 kB gzipped) + Web Worker | Yes (100%) | Verified & Tested (E2E) | Genuine ISO 32000 Revision 6 encryption verified via `/Encrypt` dictionary: `V=5`, `R=6`, `Length=256`, `/CFM /AESV3`. Verified to prompt for passwords in Chromium, PDF.js, and macOS Preview. Password state is cleared immediately from memory. Enforces document restrictions (print, copy, edit). |
| **Unlock PDF** | `/unlock-pdf` | **Completed** | `pdfstudio` (qpdf WASM, Apache-2.0) | Yes (100%) | Verified & Tested (E2E) | Authorized decryption using owner's password. Decrypts directly at the binary stream level, keeping 100% of selectable text, fonts, and original vector pages (not rasterized). Tested & verified. |
| **OCR PDF** | `/ocr-pdf` | **Completed** | `tesseract.js` + `pdfjs-dist` | Yes (100%) | Verified & Tested (E2E) | Bundled offline with local worker (`/tesseract/worker.min.js`), WebAssembly neural core, and local English traineddata. Zero requests to external CDNs verified via Playwright network monitoring. |
| **PDF to Word** | `/pdf-to-word` | **Completed** (Production-Ready) | `pdfjs-dist` + `pdf-lib` + `docx` in Web Worker | Yes (100%) | Verified & Tested (12-Fixture Quality Gate Passed) | 100% client-side structural reconstruction: relative font-scale headings (H1/H2/H3), multi-column reading order (no line interleaving), aligned table detection with headers & borders, bulleted/numbered lists, character formatting (bold, italic, mono), embedded images (PNG/JPEG), hyperlinks, and page breaks. Pure scanned PDFs trigger an inline OCR recommendation notice. Verified across 12 quality gate fixtures with $\ge 98\%$ text recall and clean Word opening without repair prompts. |
| **Word to PDF** | `/word-to-pdf` | **Experimental** | `mammoth.js` + `pdf-lib` typesetting | Yes (100%) | Verified & Tested | Parses raw DOCX text and headings, wraps words, and typesets paginated PDF pages. Proprietary WordArt/macros not supported in browser. |
| **Excel to PDF** | `/excel-to-pdf` | **Experimental** | SheetJS (`xlsx`) + `pdf-lib` + `@pdf-lib/fontkit` + Web Worker | Yes (100%) | Verified & Tested (E2E) | Client-side conversion of `.xlsx`, `.xls`, and `.csv` spreadsheets. Typesets cell data as paginated A4 tables with orientation selection (portrait/landscape/auto-fit), repeated headers on each page, thin gridlines, cell wrapping/truncation, and content-based column widths. Supports sheet selection, empty sheets, merged cells, and wide-table column scaling or horizontal splitting. Embeds TrueType fonts for Unicode coverage (Cyrillic, Greek, accents). Charts, embedded images, and conditional formatting styles are excluded (values only). Off-thread Web Worker execution with cancellation and high-row-count warning. |
| **PowerPoint to PDF** | `/powerpoint-to-pdf` | **Experimental** | JSZip + `@xmldom/xmldom` + `pdf-lib` + `@pdf-lib/fontkit` + Web Worker | Yes (100%) | Verified & Tested (E2E) | Client-side conversion of `.pptx` presentations into paginated PDF slide decks. Renders each slide at native aspect ratio (16:9 / 4:3). Parses text boxes (coordinates, font sizes, colors, alignments, bullet hierarchies), embedded pictures (`/ppt/media`), solid fill backgrounds, and vector shapes (rectangles, ellipses). Embeds TrueType fonts for Unicode coverage (Cyrillic, Greek, accents). Unsupported elements (SmartArt, charts, animations, videos, complex gradients) are skipped safely and tallied in a result summary. Rejects legacy `.ppt` files with clear guidance. Layout approximates PowerPoint. Off-thread Web Worker with per-slide progress and cancellation. |

---

## 4. Test Suite Summary

- **Framework**: Playwright E2E (`tests/e2e/tools.spec.ts`) running against the production Vite preview bundle.
- **Run Command**: `npm run test:e2e`
- **Total Test Cases**: 32 automated tests covering all 18+ tools, network audit, 404 page, route metadata, PWA offline capability, 50MB stress test, and >100MB warning.
- **Pass Rate**: 32 / 32 (100% passing).
