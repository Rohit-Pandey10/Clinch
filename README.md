# PaperForge — 100% Client-Side Personal PDF Suite

> A complete, private, production-grade PDF utility suite inspired by iLovePDF. Zero server dependencies, zero document uploads, zero tracking, and ₹0/month deployment on Vercel.
>
> **Live Production**: Deployed on [Vercel](https://vercel.com) (configured via `vercel.json`)

---

## Key Highlights

- **Modern Desktop Utility UI/UX**: Designed for professional desktop workflows with tailored Light and Dark themes, semantic CSS color tokens, 4px spacing grid, fast tool search, category filters, and zero authentication clutter.
- **Your Files Are Never Uploaded**: Processing happens entirely on your device. All stream decoding, rasterization, OCR, decryption, and encryption executes inside browser RAM via audited libraries (`pdf-lib`, `PDF.js`, `SheetJS`), Web Workers, and WebAssembly (`qpdf`, local Tesseract neural net).
- **Offline Capable & Installable (PWA)**: Includes a Web App Manifest and Service Worker that precaches static application shell assets. The service worker is strictly configured to never intercept or cache user file bytes or blob URLs.
- **Genuine AES-256 Encryption & Decryption**: Password protect and unlock documents with standard ISO 32000 Revision 6 ciphers (V=5, R=6, 256-bit AES) compatible with Adobe Acrobat, Chrome, and Apple Preview. Passwords are wiped from memory immediately after encryption.
- **100% Origin-Isolated OCR**: Tesseract worker, WASM neural core, and English traineddata models are bundled locally as static assets. Zero network requests leave your origin during OCR.
- **Selectable Text Preservation**: Unlocking and text-safe compression modes preserve 100% of original vector typography, font metrics, and searchable text without rasterization.
- **Honest Metrics**: When compressing, PaperForge calculates exact before/after byte savings. If a document is already optimized, it honestly reports this and preserves the original file rather than delivering bloated output.
- **Zero Document Telemetry**: Verified with automated Playwright network interception tests that assert 0 outbound requests and 0 payload bytes transmitted.

---

## Tool Capabilities & Status

| Tool                  | Route                | Status           | Technology                             | Text Selectable?           |
| :-------------------- | :------------------- | :--------------- | :------------------------------------- | :------------------------- |
| **Merge PDF**         | `/merge-pdf`         | **Ready**        | `pdf-lib`                              | Yes                        |
| **Split PDF**         | `/split-pdf`         | **Ready**        | `pdf-lib` + `jszip`                    | Yes                        |
| **Organize PDF**      | `/organize-pdf`      | **Ready**        | `pdf-lib` + `pdfjs-dist`               | Yes                        |
| **Rotate PDF**        | `/rotate-pdf`        | **Ready**        | `pdf-lib`                              | Yes                        |
| **Delete Pages**      | `/delete-pages`      | **Ready**        | `pdf-lib`                              | Yes                        |
| **Extract Pages**     | `/extract-pages`     | **Ready**        | `pdf-lib` + `jszip`                    | Yes                        |
| **Compress PDF**      | `/compress-pdf`      | **Ready**        | Dual-mode: `qpdf` WASM + Canvas        | Mode choice (Yes / No)     |
| **Protect PDF**       | `/protect-pdf`       | **Ready**        | `@pdfsmaller/pdf-encrypt` (AES-256)    | Yes                        |
| **Unlock PDF**        | `/unlock-pdf`        | **Ready**        | `qpdf` WASM                            | Yes                        |
| **PDF to JPG/PNG**    | `/pdf-to-jpg`        | **Ready**        | `pdfjs-dist` + Canvas + `jszip`        | N/A (Image output)         |
| **JPG to PDF**        | `/jpg-to-pdf`        | **Ready**        | `pdf-lib`                              | Yes                        |
| **Watermark**         | `/watermark`         | **Ready**        | `pdf-lib`                              | Yes                        |
| **Page Numbers**      | `/add-page-numbers`  | **Ready**        | `pdf-lib`                              | Yes                        |
| **Add Text**          | `/add-text`          | **Ready**        | `pdf-lib`                              | Yes                        |
| **Crop PDF**          | `/crop-pdf`          | **Ready**        | `pdf-lib` `setCropBox`                 | Yes                        |
| **PDF Metadata**      | `/metadata`          | **Ready**        | `pdf-lib` Info dictionary              | Yes                        |
| **OCR PDF**           | `/ocr-pdf`           | **Ready**        | `tesseract.js` (bundled local WASM)    | Output is plain text       |
| **PDF to Word**       | `/pdf-to-word`       | **Ready**        | `pdfjs-dist` + `docx` in Web Worker    | Generates editable `.docx` |
| **Word to PDF**       | `/word-to-pdf`       | **Experimental** | `mammoth.js` + `pdf-lib`               | Yes                        |
| **Excel to PDF**      | `/excel-to-pdf`      | **Experimental** | SheetJS (`xlsx`) + `pdf-lib` + fontkit | Yes                        |
| **PowerPoint to PDF** | `/powerpoint-to-pdf` | **Experimental** | JSZip + `pdf-lib` + fontkit            | Yes                        |
| **Add Image to PDF**  | `/add-image`         | **Planned**      | `pdf-lib` image embedder               | Planned                    |

---

## Known Limitations

- **Experimental Office Converters**: Word (`.docx`), PowerPoint (`.pptx`), and Excel (`.xlsx`/`.xls`) converters operate entirely in browser JavaScript. Proprietary features (SmartArt, dynamic chart rendering, complex macros, and custom Office gradients) are skipped or approximated as values and tables.
- **Large Files**: In-memory browser limits apply. PaperForge warns on files exceeding ~100 MB. Stress-tested up to 50 MB PDFs for UI responsiveness.
- **Local Security Boundaries**: The static site code is hosted on Vercel Edge. While no document bytes leave your device, third-party browser extensions or packet sniffers on your own local device/network can monitor page DOM interactions.

---

## Local Setup & Development

### Prerequisites

- Node.js 18+ (tested on Node 20 and 24)
- npm or pnpm

### Quickstart

```bash
# 1. Clone repository
git clone https://github.com/Rohit-Pandey10/file-toolkit.git
cd file-toolkit

# 2. Install dependencies
npm install

# 3. Start development server
npm run dev
```

Visit `http://localhost:5173` in your browser.

### Type Check & Production Build

```bash
# Type check and lint
npm run lint

# Production build
npm run build

# Preview production build locally
npm run preview
```

### Automated End-to-End Tests

PaperForge includes a 32-test Playwright suite testing all tools with real files, checking downloads with `pdf-lib` and `PDF.js`, auditing network requests, and verifying offline manifests:

```bash
npm run test:e2e
```

---

## Deployment Guide: Vercel (Zero Cost)

PaperForge is preconfigured with `vercel.json`, ensuring all SPA deep links (such as `/merge-pdf`, `/excel-to-pdf`, `/powerpoint-to-pdf`) survive page refreshes without 404 errors and with hardened security headers.

### Deploying to Vercel

1. **Push your repository**: Ensure the latest changes are committed and pushed to GitHub:
   ```bash
   git push origin main
   ```
2. **Log in to Vercel**: Go to [vercel.com](https://vercel.com/) and sign in with your GitHub account.
3. **Import Project**:
   - Click **Add New...** → **Project**.
   - Choose **GitHub** and import your `file-toolkit` repository.
4. **Build settings**:
   - **Framework Preset**: Vite (detected automatically).
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Environment variables**: None required.
5. **Deploy**:
   - Click **Deploy**. Vercel will install dependencies (running the `postinstall` script to set up WASM, fonts, and workers), build the Vite application bundle, and serve it via Vercel Edge.
   - All SPA deep links and rewrites are managed automatically through `vercel.json`.

---

## Verification on the Live Production URL

Once your live URL is generated, verify the following:

1. **Deep Links & Refresh**:
   - Open a direct deep link: `/merge-pdf`, `/excel-to-pdf`, or `/powerpoint-to-pdf`.
   - Refresh the page (F5 / Cmd+R). The page should re-render cleanly without a 404 error (handled by `_redirects` on Netlify and `vercel.json` on Vercel).
2. **Web Worker & WASM Asset Loading**:
   - Navigate to `/ocr-pdf`, open your browser's Developer Tools Network tab, and run OCR on a document. Verify `tesseract.js` worker assets initialize without CORS issues.
   - Navigate to `/protect-pdf` or `/unlock-pdf`. Verify `qpdf.wasm` loads locally from `/qpdf.wasm` or chunk assets with status `200 OK`.
3. **Large File Stress Test (50 MB+ PDF)**:
   - Upload a large PDF (50 MB–100 MB).
   - Test `/merge-pdf` or `/rotate-pdf`.
   - Verify there are no "Detached ArrayBuffer" exceptions, thumbnails render smoothly in chunks, and memory is freed immediately upon file change or reset.
4. **Network Privacy Verification**:
   - Open the Network tab and filter for `Fetch/XHR`.
   - Perform any operation (Rotate, Compress, Protect, Unlock).
   - Verify that **zero** requests contain document payload data (all processing happens strictly in the client runtime).

---

## License

MIT License. Free and open source for personal and commercial use.
