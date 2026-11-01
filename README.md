# PaperForge — Personal PDF Toolkit

> A complete, production-grade, 100% client-side PDF utility suite inspired by iLovePDF. Zero server dependencies, zero paid APIs, zero tracking, and ₹0/month deployment on Vercel.

---

## Highlights

- **100% Client-Side Processing**: Documents never leave your computer. All rendering, stream parsing, compression, and conversion happens directly in your browser's RAM via WebAssembly and Canvas.
- **Zero Paid APIs or Backend**: Built without Node.js servers, Python backends, Firebase, or document-upload SaaS dependencies.
- **Privacy-First**: No analytics, no tracking pixels, no telemetry, and immediate object URL memory cleanup.
- **₹0/Month Hosting**: Deploy directly to Vercel's free Hobby plan.
- **18+ Functional Tools**: Comprehensive toolset with honest implementation status.

---

## Tools Included

### Core Organization & Manipulation
- **Merge PDF** (`/merge-pdf`): Combine multiple PDF documents in any custom order.
- **Split PDF** (`/split-pdf`): Extract single pages, custom ranges (`1-3, 5, 8`), or split every page into a ZIP archive.
- **Organize PDF** (`/organize-pdf`): Visual drag-and-drop page reordering, duplication, rotation, and deletion with Undo/Redo.
- **Rotate PDF** (`/rotate-pdf`): Rotate individual pages or apply bulk +90°, +180°, +270° orientation changes.
- **Delete Pages** (`/delete-pages`): Select unwanted pages visually or by range to generate trimmed documents.
- **Extract Pages** (`/extract-pages`): Extract specific pages into single or multiple PDF documents.

### Conversion & Imaging
- **PDF to JPG** (`/pdf-to-jpg`): High-DPI canvas rasterization (1x, 1.5x HD, 2x Ultra HD) to JPG or PNG with ZIP download.
- **JPG to PDF** (`/jpg-to-pdf`): Assemble JPG, PNG, and WebP images into PDFs with custom page sizes (A4, Letter, Fit to image), margins, and orientation.
- **PDF to Word** (`/pdf-to-word`): Extract structured paragraphs and text into an editable Microsoft Word (`.docx`) file.
- **Word to PDF** (`/word-to-pdf`): Client-side DOCX parsing and typesetting into paginated PDFs.

### Editing & Utilities
- **Compress PDF** (`/compress-pdf`): 3 compression profiles (Lossless stream packing, Recommended balanced image re-encoding, and Strong compression) with accurate byte savings analytics.
- **Add Watermark** (`/watermark`): Vector text watermarks with opacity (5%–100%), rotation (-90° to 90°), font size, and color picker.
- **Add Page Numbers** (`/add-page-numbers`): Header/Footer page numbers with alignment, custom starting numbers, and format presets.
- **Add Text to PDF** (`/add-text`): Stamp text annotations at precise coordinate percentages across documents.
- **Crop PDF** (`/crop-pdf`): Adjust boundary viewports and crop margins.
- **PDF Metadata** (`/metadata`): View and modify Title, Author, Subject, Keywords, Creator, and modification timestamps.
- **OCR Scanned PDF** (`/ocr-pdf`): In-browser Neural Net Optical Character Recognition powered by Tesseract.js in a WebAssembly thread.
- **Unlock PDF** (`/unlock-pdf`): Authorized client-side decryption of password-protected documents.
- **Protect PDF Notice** (`/protect-pdf`): Transparent architectural notice explaining client-side ISO 32000 Revision 6 limitations.
- **Privacy Architecture** (`/privacy`): In-depth documentation of client-side execution and security guarantees.

---

## Tech Stack

- **Framework**: React 18+ with TypeScript
- **Bundler**: Vite 6 (with route-based lazy loading and chunk optimization)
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **PDF Engines**:
  - `pdf-lib` (Document manipulation, merging, vector stamping, metadata)
  - `pdfjs-dist` (High-fidelity canvas rendering, page thumbnails, text AST extraction, decryption)
  - `docx` (Client-side OpenXML DOCX generation)
  - `mammoth.js` (Client-side DOCX text parsing)
  - `jszip` (Multi-file archive generation)
  - `tesseract.js` (Client-side Optical Character Recognition)

---

## Getting Started

### Prerequisites

- Node.js 18+ (tested on Node v20/v24)
- npm or pnpm

### Installation

```bash
git clone https://github.com/Rohit-Pandey10/file-toolkit.git
cd file-toolkit
npm install
```

### Development Server

```bash
npm run dev
```

### Production Build

```bash
npm run build
npm run preview
```

---

## Deployment to Vercel

PaperForge is preconfigured for zero-config deployment on Vercel:

1. Import the repository in [Vercel](https://vercel.com).
2. Framework Preset: **Vite**.
3. Build Command: `npm run build` (or `tsc -b && vite build`).
4. Output Directory: `dist`.
5. Deploy! Deep links (e.g. `/merge-pdf`, `/compress-pdf`) work out of the box via `vercel.json` rewrite rules.

---

## License

MIT License. Free and open source for personal and commercial use.

