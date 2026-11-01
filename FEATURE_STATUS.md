# Feature Status & Implementation Matrix

PaperForge is a 100% client-side, zero-backend, privacy-first PDF utility suite built with React 18+, TypeScript, Vite, Tailwind CSS, pdf-lib, PDF.js, and browser APIs. It is designed to deploy on Vercel's free Hobby plan with ₹0/month operating cost.

## 1. Core PDF Tools (Phase 1 & Phase 2)

| Feature | Route | Status | Engine / Method | Client-Side Only | Test Status | Known Limitations & Fallbacks |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Merge PDF** | `/merge-pdf` | **Completed** | `pdf-lib` in-memory stream merge | Yes (100%) | Verified & Tested | Handles multi-file reordering, page copying, and unified document generation with no size upload barriers. |
| **Split PDF** | `/split-pdf` | **Completed** | `pdf-lib` + `jszip` | Yes (100%) | Verified & Tested | Three operational modes: single merged range, all pages to ZIP, or custom comma-separated range groupings. |
| **Rotate PDF** | `/rotate-pdf` | **Completed** | `pdf-lib` rotation angle matrices | Yes (100%) | Verified & Tested | Bulk +90°, +180°, +270° actions and per-page visual thumbnail rotation. |
| **Organize PDF**| `/organize-pdf`| **Completed** | `pdf-lib` + `pdfjs-dist` | Yes (100%) | Verified & Tested | Interactive page reordering, duplication, rotation, deletion with Undo/Redo history stack. |
| **Delete Pages** | `/delete-pages` | **Completed** | `pdf-lib` | Yes (100%) | Verified & Tested | Multi-select page cards or range input to remove unwanted pages and produce a clean document. |
| **Extract Pages**| `/extract-pages`| **Completed** | `pdf-lib` + `jszip` | Yes (100%) | Verified & Tested | Extract selected pages into a single consolidated PDF or separate individual files. |
| **JPG to PDF** | `/jpg-to-pdf` | **Completed** | `pdf-lib` + Canvas normalizer | Yes (100%) | Verified & Tested | Supports JPG, PNG, and WebP images. Configurable page dimensions (A4, Letter, Fit to image), margins, and orientation. |
| **PDF to JPG** | `/pdf-to-jpg` | **Completed** | `pdfjs-dist` + Canvas + `jszip` | Yes (100%) | Verified & Tested | Rasterizes pages at 1x, 1.5x (HD), or 2x (Ultra HD) resolution to JPG or PNG with batch ZIP download. |

## 2. Editing & Annotation Tools (Phase 3)

| Feature | Route | Status | Engine / Method | Client-Side Only | Test Status | Known Limitations & Fallbacks |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Add Watermark** | `/watermark` | **Completed** | `pdf-lib` vector font embedding | Yes (100%) | Verified & Tested | Text watermark with custom text, preset buttons, opacity (5% - 100%), rotation (-90° to 90°), color picker, and page ranges. |
| **Add Page Numbers** | `/add-page-numbers` | **Completed** | `pdf-lib` Helvetica glyphs | Yes (100%) | Verified & Tested | Header/Footer positions, Left/Center/Right alignment, starting number, font size, and format choices (`Page 1 of n`, `Page 1`, `1`). |
| **Add Text to PDF** | `/add-text` | **Completed** | `pdf-lib` | Yes (100%) | Verified & Tested | Add text stamps with exact X/Y coordinate sliders, custom font sizes, colors, and page targets. |
| **Crop PDF** | `/crop-pdf` | **Completed** | `pdf-lib` `setCropBox` | Yes (100%) | Verified & Tested | Trims outer page margins (top, bottom, left, right) in point measurements across page viewports. |
| **PDF Metadata** | `/metadata` | **Completed** | `pdf-lib` Info dictionary | Yes (100%) | Verified & Tested | Reads and modifies Title, Author, Subject, Keywords, Creator, and modification timestamps. |

## 3. Advanced Tools & Conversions (Phase 4)

| Feature | Route | Status | Engine / Method | Client-Side Only | Test Status | Known Limitations & Fallbacks |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Compress PDF** | `/compress-pdf` | **Completed** | `PDF.js` + `OffscreenCanvas` + `pdf-lib` | Yes (100%) | Verified & Tested | Presets: Low (1.5x, 0.8 JPEG), Recommended (1.25x, 0.6 JPEG), Extreme (1.0x, 0.4 JPEG). Rebuilds document at original page dimensions. Re-encoded pages become images (non-selectable text). Transparently detects and rejects non-reduced results, preserving the original file. Cancellation supported. |
| **PDF to Word** | `/pdf-to-word` | **Experimental** | `pdfjs-dist` AST parser + `docx` | Yes (100%) | Verified & Tested | Extracts text coordinates and paragraphs into a clean `.docx` file. Complex multi-column/vector magazine layouts flattened into sequential text. |
| **Word to PDF** | `/word-to-pdf` | **Experimental** | `mammoth.js` + `pdf-lib` typesetting | Yes (100%) | Verified & Tested | Parses raw DOCX text and headings, wraps words, and typesets paginated PDF pages. Proprietary WordArt/macros not supported in browser. |
| **OCR PDF** | `/ocr-pdf` | **Completed** | `tesseract.js` + `pdfjs-dist` | Yes (100%) | Verified & Tested | In-browser Tesseract neural network OCR running in a WebAssembly thread. Extracts searchable text per-page into editable text and `.txt` download. |
| **Unlock PDF** | `/unlock-pdf` | **Completed** | `pdfjs-dist` cipher handler + `pdf-lib` | Yes (100%) | Verified & Tested | Authorized decryption using the owner's known password. Reconstructs an unencrypted document without cloud involvement. Unknown passwords cannot be bypassed. |
| **Protect PDF** | `/protect-pdf` | **Unsupported (Documented)** | ISO 32000 Revision 6 disclosure | Yes (100%) | Compliance Verified | Pure client-side web engines do not support native binary Revision 6 AES security handlers. In strict compliance with Section 7.L, the tool is transparently marked as unsupported rather than secretly uploading files or faking metadata permissions. |
| **Excel to PDF** | `/excel-to-pdf` | **Unsupported (Documented)** | In-browser limitation | Yes (100%) | Compliance Verified | Complex multi-sheet XLSX layout engine does not exist purely client-side without cloud servers. Marked unsupported to prevent covert document uploads. |
| **PowerPoint to PDF** | `/powerpoint-to-pdf` | **Unsupported (Documented)** | In-browser limitation | Yes (100%) | Compliance Verified | PPTX slide formatting requires server-side Office rendering. Transparently documented and labeled as unsupported. |

---

## 4. Privacy & Deployment Verification

- **Vercel Hobby Plan Ready**: Production build verified with `vercel.json` SPA rewrite rules.
- **Worker Assets**: PDF.js worker statically located at `/pdf.worker.min.mjs` and copied during build.
- **Bundle Optimization**: Code-split into lazy route chunks using `manualChunks`, with initial core payload under 206 kB.
- **Privacy Standard**: 0 analytics scripts, 0 external APIs, 0 network uploads during processing.
