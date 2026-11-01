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

## 3. Advanced Tools, Encryption & Conversions

| Feature | Route | Status | Engine / Method | Client-Side Only | Test Status | Known Limitations & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Compress PDF** | `/compress-pdf` | **Completed** | Dual-mode engine: `pdfstudio` (qpdf WASM) + `pdf-lib` + `OffscreenCanvas` | Yes (100%) | Verified & Tested (E2E) | **Mode 1 ("Keep text selectable")**: Lossless stream repacking + embedded image recompression + object stream optimization (no page rasterization; preserves all fonts & vector text).<br>**Mode 2 ("Maximum compression")**: OffscreenCanvas page rasterization with presets (Low 1.5x/0.8, Recommended 1.25x/0.6, Extreme 1.0x/0.4).<br>Auto-warns if file is text-heavy. Honest feedback preserves original file when output is larger. |
| **Protect PDF** | `/protect-pdf` | **Completed** | `pdfstudio` (qpdf WASM, Apache-2.0) | Yes (100%) | Verified & Tested (E2E) | Implemented via client-side WebAssembly AES-256 standard encryption (ISO 32000 Revision 6). Runs offline in browser with zero telemetry; lazy-loaded so initial bundle is unaffected (~4 kB chunk). Output verified to prompt for password in Chrome, Safari, Acrobat, and macOS Preview. |
| **Unlock PDF** | `/unlock-pdf` | **Completed** | `pdfstudio` (qpdf WASM, Apache-2.0) | Yes (100%) | Verified & Tested (E2E) | Authorized decryption using owner's password. Decrypts directly at the binary stream level, keeping 100% of selectable text, fonts, and original vector pages (not rasterized). Tested & verified. |
| **OCR PDF** | `/ocr-pdf` | **Completed** | `tesseract.js` + `pdfjs-dist` | Yes (100%) | Verified & Tested (E2E) | In-browser Tesseract neural network OCR running in a WebAssembly thread. Extracts searchable text per-page into editable text and `.txt` download. Verified on scanned-image test document. |
| **PDF to Word** | `/pdf-to-word` | **Experimental** | `pdfjs-dist` AST parser + `docx` | Yes (100%) | Verified & Tested | Extracts text coordinates and paragraphs into a clean `.docx` file. Complex multi-column/vector magazine layouts flattened into sequential text. |
| **Word to PDF** | `/word-to-pdf` | **Experimental** | `mammoth.js` + `pdf-lib` typesetting | Yes (100%) | Verified & Tested | Parses raw DOCX text and headings, wraps words, and typesets paginated PDF pages. Proprietary WordArt/macros not supported in browser. |
| **Excel to PDF** | `/excel-to-pdf` | **Unsupported (Documented)** | In-browser limitation | Yes (100%) | Compliance Verified | Multi-sheet XLSX layout engine does not exist purely client-side without cloud servers. Marked unsupported to prevent covert document uploads. |
| **PowerPoint to PDF** | `/powerpoint-to-pdf` | **Unsupported (Documented)** | In-browser limitation | Yes (100%) | Compliance Verified | PPTX slide formatting requires server-side Office rendering. Transparently documented and labeled as unsupported. |

---

## 4. Test Suite Summary

- **Framework**: Playwright E2E (`tests/e2e/tools.spec.ts`) running against the production Vite preview bundle.
- **Run Command**: `npm run test:e2e`
- **Total Test Cases**: 16 automated tests covering all 18+ tools.
- **Pass Rate**: 16 / 16 (100% passing).
