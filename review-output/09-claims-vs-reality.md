# 09 Claims vs. Reality

---

## 1. Executive Claims Matrix

Every marketing and architectural claim from `README.md`, `FEATURE_STATUS.md`, `src/pages/Privacy.tsx`, and tool landing pages was verified with concrete technical evidence.

| Claim | Where Made | Reality / Verification Status | Real Evidence & Findings |
|---|---|---|---|
| **"100% Client-Side / Zero Uploads"** | README, Privacy, Home, Headers | **TRUE (Verified)** | Playwright intercepted 258 HTTP requests across all tools. **Zero external requests**; **zero POST/upload payloads**. All processing executes in browser memory. |
| **"Genuine AES-256 Encryption"** | README, Protect page | **TRUE (Verified)** | Inspecting output `/Encrypt` dictionary confirms `/CFM /AESV3`, `/Length 32` (256-bit), `/V 5`, `/R 6`. PDF.js throws `PasswordException` without password and succeeds with password. |
| **"Allocated blob URLs are explicitly revoked via URL.revokeObjectURL()"** | `src/pages/Privacy.tsx:73` | **FALSE (Partly Broken)** | `src/services/pdf/compress.ts:502, 521` allocates `firstPageOrigThumb` and `firstPageCompThumb` Blob URLs that are **never revoked**, leaving rendered document images in memory indefinitely. |
| **"Selectable Text Preservation in Compression"** | README, Compress page | **PARTLY TRUE (Misleading Default)** | The default compression mode is `raster` (`compress.ts:350`), which renders pages to JPEG and **destroys 100% of selectable text**. Text preservation only occurs if the user manually toggles to `keep_text` mode. |
| **"Honest Metrics: preserves original file if no reduction"** | README, Compress page | **TRUE (Verified)** | `src/services/pdf/compress.ts:420` checks `isReduced`. If new size >= original size, it returns original file bytes untouched and displays an informative notification. |
| **"100% Origin-Isolated OCR"** | README, OCR page | **TRUE (Verified)** | Tesseract worker, WASM core, and English traineddata models are loaded strictly from `/public/tesseract/`. Verified zero outbound CDN requests. |
| **"Universal OCR Support"** | Tool Description ("Extract text from scanned PDFs") | **PARTLY TRUE (English Only)** | Only `eng.traineddata.gz` is bundled. The UI dropdown in `OCRPDF.tsx:121` has only one hardcoded option: "English (bundled offline)". Other languages are not supported. |
| **"Unicode Support (Hindi, Arabic, CJK, Emoji)"** | General UI expectations | **FALSE (Crashes)** | Watermark, Add Text, and Add Page Numbers use `StandardFonts.Helvetica` (WinAnsi). Non-Latin characters trigger unhandled `WinAnsi cannot encode` crashes. |
| **"Production-Ready PDF to Word"** | `FEATURE_STATUS.md` | **TRUE (Verified within limits)** | Passes 12-fixture quality gate with $\ge 98\%$ text recall, multi-column bounding box sort, and aligned table reconstruction. Pure scans trigger an OCR guidance banner. |
| **"Word to PDF uses Mammoth.js"** | `FEATURE_STATUS.md` | **STALE / INACCURATE** | Codebase was upgraded to `docx-preview` DOM-based pagination and `fontkit` TrueType typesetting (`src/services/pdf/word.ts:169`). Mammoth is only used in legacy fallback. |
| **"Total Test Cases: 32 automated tests"** | `FEATURE_STATUS.md:4` | **STALE** | Reality: Suite now contains **145 tests** across 12 test files (`tests/e2e/tools.spec.ts`, `preset_benchmarks.spec.ts`, etc.). |
| **"Accessible according to WCAG 2 AA"** | Design Specs | **FALSE (Fails Axe Audit)** | Violates WCAG AA: missing `<h1>` on home, invalid ARIA on combobox, missing skip link, and extensive color contrast failures (3.15:1 vs 4.5:1). |
| **"Cancelling an operation aborts immediately"** | Compress & Tool pages | **PARTLY TRUE (Compress Only)** | Only `CompressPDF.tsx` uses an `AbortController`. The remaining 20 tools have no abort mechanism; background promises continue executing on the thread or worker. |
| **"Supports documents up to 100MB"** | Dropzone notices | **PARTLY TRUE (Main-Thread Freezes)** | Dropzone permits files up to 100MB with a warning, but processing a real 50MB-100MB document on main-thread tools causes multi-second browser freezes. |

