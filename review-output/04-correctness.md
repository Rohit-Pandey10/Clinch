# 04 Correctness & Tool-by-Tool Audit

---

## 1. Cross-Cutting Correctness Findings

### Finding F-01 [P0] Non-Latin Text Crashes Watermark, Add Text, and Add Page Numbers
- **Area**: correctness
- **Where**: `src/services/pdf/watermark.ts:27`, `src/services/pdf/text.ts:27`, `src/services/pdf/pageNumbers.ts:20`
- **Evidence**:
  ```typescript
  // src/services/pdf/watermark.ts:27
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // src/services/pdf/text.ts:27
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // src/services/pdf/pageNumbers.ts:20
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  ```
  Verified execution output using node and `pdf-lib`:
  ```text
  Hindi   : CRASHED with error: WinAnsi cannot encode "न" (0x0928)
  Arabic  : CRASHED with error: WinAnsi cannot encode "م" (0x0645)
  CJK     : CRASHED with error: WinAnsi cannot encode "你" (0x4f60)
  Emoji   : CRASHED with error: WinAnsi cannot encode "🔥" (0x1f525)
  ```
- **Impact**: Any user in India, China, Japan, Korea, the Middle East, or anyone using emoji in a watermark, header, or custom text crashes the application with an unhandled WinAnsi encoding exception.
- **Confidence**: verified
- **Suggested fix**: Embed a true Unicode font (such as the already bundled `LiberationSans-Regular.ttf` via `@pdf-lib/fontkit`, as done in `word.ts`), or sanitize input with a user-facing validation warning before passing to `drawText()`.

---

### Finding F-02 [P1] Memory Accumulation & Un-zeroed Canvases in High-Volume Operations
- **Area**: perf / correctness
- **Where**: `src/services/pdf/images.ts:146-170`, `src/services/pdf/ocr.ts:51-68`
- **Evidence**:
  In `convertPDFToImages()` (`images.ts`):
  ```typescript
  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  // ... page.render ...
  const dataUrl = canvas.toDataURL(format, quality);
  // canvas.width = 0; canvas.height = 0 is NEVER called
  results.push({ pageNumber: i, blob, dataUrl });
  ```
- **Impact**: On multi-page documents (50-100 pages), each page allocates a full-size HTMLCanvasElement, a base64 Data URL, and a Blob. On mobile devices (specifically Safari iOS with 256MB-384MB canvas memory ceilings), this triggers an out-of-memory browser tab crash.
- **Confidence**: verified
- **Suggested fix**: Call `canvas.width = 0; canvas.height = 0` immediately after extracting the blob, and avoid holding redundant Base64 Data URLs in the return array when Blobs are already created.

---

### Finding F-03 [P1] Leaked Object URLs in Compression Comparison
- **Area**: privacy / perf
- **Where**: `src/services/pdf/compress.ts:502, 521`, `src/components/processing/CompressResult.tsx:33-295`
- **Evidence**:
  ```typescript
  // src/services/pdf/compress.ts:502
  firstPageOrigThumb = URL.createObjectURL(thumbBlob);
  // src/services/pdf/compress.ts:521
  firstPageCompThumb = URL.createObjectURL(blob);
  ```
  `grep -rn "revokeObjectURL" src/` reveals zero calls in `CompressResult.tsx` or `CompressPDF.tsx`.
- **Impact**: Uncompressed visual bitmaps of user documents persist in browser memory indefinitely across tool runs until full tab refresh, directly contradicting privacy page claims.
- **Confidence**: verified
- **Suggested fix**: Add a `useEffect` cleanup hook in `CompressResult.tsx` that invokes `URL.revokeObjectURL()` for both thumbnail URLs upon component unmount.

---

## 2. Tool-by-Tool Detailed Verification

| Tool | Buffer Isolation | Input Sniffing | Output Integrity | Memory / Resource Cleanup | Error Handling & Recovery |
|---|---|---|---|---|---|
| **Merge PDF** | Safe (fresh clone via `readFileBytes`) | Validates `%PDF-` magic bytes & size | Preserves vector data & streams; links/forms may lose widget hierarchy | Cleans targetDoc on reset | Displays clear alert on <2 files |
| **Split PDF** | Safe (`readFileBytes`) | Validates `%PDF-` & bounds check on ranges | MediaBox/CropBox preserved; bookmarks outside range are stripped | Clean | Range parsing throws descriptive bounds error |
| **Rotate PDF** | Safe (`readFileBytes`) | Validates `%PDF-` | Degrees normalized modulo 360 `(angle + extra + 360) % 360` | Clean | Clean error fallback |
| **Organize PDF** | Safe (`readFileBytes`) | Validates `%PDF-` | Page reorder, duplication, and deletion verified | Clean | Catches corrupt files cleanly |
| **Delete Pages** | Safe (`readFileBytes`) | Validates `%PDF-` | Generates trimmed PDF without selected indices | Clean | Prevents deleting 100% of pages |
| **Extract Pages** | Safe (`readFileBytes`) | Validates `%PDF-` | Exports selected indices into new PDF | Clean | Validates page bounds |
| **Add Page Numbers** | Safe (`readFileBytes`) | Validates `%PDF-` | WinAnsi standard font only; **CRASHES on non-Latin** | Clean | Catches font exceptions as generic error |
| **Watermark** | Safe (`readFileBytes`) | Validates `%PDF-` | Standard HelveticaBold only; **CRASHES on non-Latin / emoji** | Clean | Generic error message |
| **Add Text** | Safe (`readFileBytes`) | Validates `%PDF-` | Standard Helvetica only; **CRASHES on non-Latin** | Clean | Generic error message |
| **Crop PDF** | Safe (`readFileBytes`) | Validates `%PDF-` | Sets `setCropBox(x, y, w, h)`; clamps to min 20pt | Clean | Validates positive margin dimensions |
| **PDF Metadata** | Safe (`readFileBytes`) | Validates `%PDF-` | Updates Title, Author, Subject, Keywords; keeps dates | Clean | Safe read/write |
| **Compress PDF** | Safe (`readFileBytes` & `getIsolatedPdfBytes`) | Validates `%PDF-` & text heuristics | In raster mode: converts vector to raster JPEG; **destroys selectable text**. In keep_text mode: preserves text. Preserves original bytes if no reduction. | **Leaks 2 Blob URLs**; properly zeroes canvas dimensions | Has full `AbortController` cancellation |
| **PDF to JPG** | Safe (`getIsolatedPdfBytes`) | Validates `%PDF-` | Generates 150 DPI JPEG/PNG; packages into ZIP | **Canvas not zeroed**; redundant Base64 arrays | Clean error message |
| **JPG to PDF** | Safe (`readFileBytes`) | Validates image extensions & mime | Centers images on A4/Letter/Fit pages | Revokes object URLs cleanly | Throws on corrupt image |
| **Word to PDF** | Safe (`readFileBytes`) | Validates DOCX ZIP structure & OLE2 | Renders via hidden DOM (`docx-preview`), embeds Liberation TTF fonts via fontkit | Removes hidden DOM container in `finally` | Catches OLE2 legacy `.doc` and shows conversion guide |
| **Excel to PDF** | Safe (Web Worker transferable) | Validates XLSX ZIP structure & OLE2 | SheetJS parses sheets, computes column widths, wraps table in PDF-lib | Worker terminated on complete | Catches legacy `.xls` and shows guidance |
| **PPTX to PDF** | Safe (Web Worker transferable) | Validates PPTX ZIP structure & OLE2 | XML parser extracts slide text shapes and draws to PDF | Worker terminated on complete | Rejects legacy `.ppt` with amber notice |
| **PDF to Word** | Safe (Web Worker transferable) | Validates `%PDF-` | Extracts text items & bounding boxes; builds DOCX XML tables/paragraphs | Worker terminated on complete | Notice for scans without text |
| **OCR PDF** | Safe (`getPDFDocument`) | Validates `%PDF-` | Tesseract.js WASM engine extracts text | **Canvas not zeroed**; worker terminated in `finally` | Hardcoded English only (`eng`) |
| **Protect PDF** | Safe (Worker transferable) | Validates `%PDF-` & probes for existing password | **Real AESV3 (V=5, R=6, 256-bit)** verified; PDF.js triggers `PasswordException` | Worker terminated on message | Detects already-encrypted files |
| **Unlock PDF** | Safe (`readFileBytes`) | Validates `%PDF-` | Uses QPDF WASM `pdf.unlock()`; preserves 100% vector text | Frees QPDF memory | Clear incorrect password warning |

---

## 3. Deep-Dive Findings on Critical Engines

### Compression Engine Real Behavior vs. Claims
1. **Default Mode Is Rasterization**: `src/services/pdf/compress.ts:350` defaults to `mode = 'raster'`. This mode renders each page onto an HTML canvas and re-embeds it as a JPEG. **All selectable text, hyperlinks, vector artwork, annotations, and form fields are permanently destroyed.**
2. **Text-Preserving Mode (`keep_text`)**: Does exist (`compress.ts:367-438`). It recompresses JPEG streams and runs QPDF stream linearization. If the result is not smaller than the original, it gracefully preserves the original file.
3. **Scan Auto-Levels**: Real implementation in `processScanPagePixels()` (`compress.ts:178-267`). Analyzes 25,000 sampled pixels across a 256-bin histogram, computes 96th percentile white point and 2nd percentile black point, and flattens paper gray noise to `#FFFFFF`.

### Protect Engine Algorithm Inspection
Inspecting the output `/Encrypt` dictionary generated by `src/services/pdf/protect.ts` and `@pdfsmaller/pdf-encrypt`:
```text
11 0 obj
<<
  /Filter /Standard
  /V 5
  /R 6
  /Length 256
  /P -4
  /O <427b06f932a184726842852971f71049dc904591fe1397464c89304652735e57...>
  /U <2c10cca7b847a9cb9bf92198d2a872b7e094e2f6a05103e4f790e0bd5780cf66...>
  /CF <<
    /StdCF <<
      /Type /CryptFilter
      /CFM /AESV3
      /Length 32
      /AuthEvent /DocOpen
    >>
  >>
  /EncryptMetadata true
>>
```
- **Real Algorithm**: Standard PDF 2.0 / Adobe Acrobat X **AESV3 (V=5, R=6, 256-bit key)** with SASLprep password normalization and SHA-256 key derivation.
- **Verification in PDF.js**: Opened without password throws `PasswordException (code: 1)`. Opened with password loads successfully.
- **Claim Status**: **VERIFIED TRUE**.

### OCR Offline & CDN Behavior
- **Asset Origin**: All Tesseract assets (`worker.min.js`, `/tesseract/core/tesseract-core-simd-lstm.wasm.js`, `/tesseract/lang/eng.traineddata.gz`) load strictly from local origin `/public/tesseract/`.
- **Offline Capability**: **VERIFIED** for English.
- **Limitation**: Only English (`eng.traineddata.gz`) is installed. Non-English OCR is not available.

---

## 4. Error Handling, Suspense & Boundaries

### Single App-Level Error Boundary (`src/App.tsx:101`)
```tsx
<ErrorBoundary>
  <div className="flex flex-col min-h-screen bg-transparent text-mac-text">
    <Header />
    <main className="flex-grow pb-16 sm:pb-20">
      <Suspense fallback={<PageLoader />}>
        <Routes> ... </Routes>
```
- There are **no route-level or component-level Error Boundaries**.
- If any tool throws an uncaught error during render, the entire application viewport is replaced by the global crash screen.
- A test route `/_test-crash` is exposed in the production routing table (`App.tsx:107`) to verify this boundary.

