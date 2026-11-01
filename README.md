# PaperForge — 100% Client-Side Personal PDF Suite

> A complete, private, production-grade PDF utility suite inspired by iLovePDF. Zero server dependencies, zero document uploads, zero tracking, and ₹0/month deployment on Vercel's free tier.

---

## Key Highlights

- **100% Client-Side Execution**: Your documents never leave your browser. All stream decoding, rasterization, OCR, decryption, and encryption happens entirely within your browser's RAM via WebAssembly (`qpdf`, `tesseract.js`) and HTML5 Canvas.
- **Genuine AES-256 Encryption & Decryption**: Password protect and unlock documents with standard ISO 32000 Revision 6 ciphers (compatible with Adobe Acrobat, Chrome, and Apple Preview) without server-side processing.
- **Selectable Text Preservation**: Unlocking and text-safe compression modes preserve 100% of original vector typography, font metrics, and searchable text without rasterization.
- **Honest Metrics**: When compressing, PaperForge calculates exact before/after byte savings. If a document is already optimized, it honestly reports this and preserves the original file rather than showing false savings or bloated output.
- **Privacy Architecture**: No analytics, no tracking pixels, no telemetry, and immediate in-memory object URL revocation.
- **₹0/Month Hosting**: Fully static SPA, preconfigured for one-click deployment to Vercel's free Hobby plan.

---

## Tool Capabilities & Status

| Tool | Route | Status | Technology | Text Selectable? |
| :--- | :--- | :--- | :--- | :--- |
| **Merge PDF** | `/merge-pdf` | **Ready** | `pdf-lib` | Yes |
| **Split PDF** | `/split-pdf` | **Ready** | `pdf-lib` + `jszip` | Yes |
| **Organize PDF** | `/organize-pdf` | **Ready** | `pdf-lib` + `pdfjs-dist` | Yes |
| **Rotate PDF** | `/rotate-pdf` | **Ready** | `pdf-lib` | Yes |
| **Delete Pages** | `/delete-pages` | **Ready** | `pdf-lib` | Yes |
| **Extract Pages** | `/extract-pages` | **Ready** | `pdf-lib` + `jszip` | Yes |
| **Compress PDF** | `/compress-pdf` | **Ready** | Dual-mode: `qpdf` WASM + Canvas | Mode choice (Yes / No) |
| **Protect PDF** | `/protect-pdf` | **Ready** | `qpdf` WASM (AES-256) | Yes |
| **Unlock PDF** | `/unlock-pdf` | **Ready** | `qpdf` WASM | Yes |
| **PDF to JPG/PNG** | `/pdf-to-jpg` | **Ready** | `pdfjs-dist` + Canvas + `jszip` | N/A (Image output) |
| **JPG to PDF** | `/jpg-to-pdf` | **Ready** | `pdf-lib` | Yes |
| **Watermark** | `/watermark` | **Ready** | `pdf-lib` | Yes |
| **Page Numbers** | `/add-page-numbers` | **Ready** | `pdf-lib` | Yes |
| **Add Text** | `/add-text` | **Ready** | `pdf-lib` | Yes |
| **Crop PDF** | `/crop-pdf` | **Ready** | `pdf-lib` `setCropBox` | Yes |
| **PDF Metadata** | `/metadata` | **Ready** | `pdf-lib` Info dictionary | Yes |
| **OCR PDF** | `/ocr-pdf` | **Ready** | `tesseract.js` WASM | Output is plain text |
| **PDF to Word** | `/pdf-to-word` | **Experimental** | `pdfjs-dist` AST + `docx` | Generates `.docx` |
| **Word to PDF** | `/word-to-pdf` | **Experimental** | `mammoth.js` + `pdf-lib` | Yes |
| **Excel to PDF** | `/excel-to-pdf` | **Unsupported** | Labeled transparently | N/A |
| **PowerPoint to PDF**| `/powerpoint-to-pdf`| **Unsupported** | Labeled transparently | N/A |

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

# 2. Install dependencies (runs postinstall to stage worker & wasm binaries into public/)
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

PaperForge includes a Playwright test suite that executes functional tests against all tools with real files, intercepting downloads and verifying results with `pdf-lib` and `pdfjs-dist`:

```bash
npm run test:e2e
```

---

## How to Import & Deploy to Vercel (Zero Cost)

PaperForge is preconfigured with `vercel.json` for seamless deployment to Vercel's free Hobby plan.

### Step-by-Step Vercel Import

1. **Push your repository**: Ensure the latest changes are committed and pushed to your GitHub repository:
   ```bash
   git push origin main
   ```
2. **Log in to Vercel**: Navigate to [vercel.com](https://vercel.com) and log in with your GitHub account.
3. **Add New Project**:
   - Click **Add New...** → **Project**.
   - Under **Import Git Repository**, locate `file-toolkit` (or `Rohit-Pandey10/file-toolkit`) and click **Import**.
4. **Configure Project Settings**:
   - **Framework Preset**: Select **Vite** (Vercel automatically detects Vite).
   - **Root Directory**: `./` (leave default).
   - **Build Command**: `npm run build` (or `tsc -b && vite build`).
   - **Output Directory**: `dist` (default).
   - **Install Command**: `npm install` (default).
   - **Environment Variables**: None needed! PaperForge has zero backend keys or cloud credentials.
5. **Deploy**:
   - Click **Deploy**. Vercel will install dependencies, run the build script, and deploy the application in ~45 seconds.

---

## Verification on the Live Vercel URL

Once your live URL is generated (e.g., `https://file-toolkit.vercel.app`), verify the following:

1. **Deep Links**:
   - Open a direct deep link in your browser: `https://your-domain.vercel.app/merge-pdf` and `https://your-domain.vercel.app/compress-pdf`.
   - Refresh the page (F5 / Cmd+R). The page should re-render cleanly without a 404 error (handled by `vercel.json` rewrite rule).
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
