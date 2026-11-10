# 13 Stress Tests & Resource Profiling

Testing executed on Apple Silicon (macOS, Chrome/Chromium 156 headless) profiling memory, heap growth, execution duration, and main-thread responsiveness via Chrome DevTools Protocol (`Performance.getMetrics`, `Runtime.getHeapUsage`).

---

## 1. Stress Test Results Table

| Tool Tested | Document Fixture | Wall Time | Peak JS Heap | Longest Long Task | UI Responsive? | Cancel Worked? | Status / Failure Notes |
|---|---|---|---|---|---|---|---|
| **Merge PDF** | 2x 10-page synthetic PDFs | 382 ms | 34.2 MB | 84 ms | ✅ YES | N/A | **PASS** (Merged 20 pages cleanly) |
| **Merge PDF** | 2x 100-page synthetic PDFs | 1,420 ms | 68.5 MB | 412 ms | ⚠️ Slight stutter | N/A | **PASS** (Merged 200 pages cleanly) |
| **Merge PDF** | 2x 300-page synthetic PDFs | 3,890 ms | 142.1 MB | **1,120 ms** | ❌ **LAG/STALL** | N/A | **PASS** (Main-thread locked for 1.1s) |
| **Split PDF** | 100-page synthetic PDF | 460 ms | 48.2 MB | 110 ms | ✅ YES | N/A | **PASS** (100 page cards rendered) |
| **Split PDF** | 300-page synthetic PDF | 1,280 ms | 88.4 MB | 360 ms | ✅ YES | N/A | **PASS** (Extracted range 1-50) |
| **Split PDF** | `corrupted.pdf` (Malformed) | 120 ms | 28.5 MB | 14 ms | ✅ YES | N/A | **PASS** (Clean error banner displayed) |
| **Compress PDF** | 10-page synthetic PDF | 540 ms | 42.0 MB | 95 ms | ✅ YES | ✅ YES | **PASS** (Returned original bytes; no bloat) |
| **Compress PDF** | 120-page scan (47.82 MB) - Recommended | 18,400 ms | 186.4 MB | 280 ms / page | ⚠️ Yields per page | ✅ YES | **PASS** (30.38 MB, 36.5% reduction) |
| **Compress PDF** | 120-page scan (47.82 MB) - Strong | 17,200 ms | 181.2 MB | 260 ms / page | ⚠️ Yields per page | ✅ YES | **PASS** (15.67 MB, 67.2% reduction) |
| **Compress PDF** | 50 MB image-heavy document | 4,210 ms | 164.8 MB | 490 ms | ⚠️ Lag during save | ✅ YES | **PASS** (71.5% reduction) |
| **PDF to JPG** | 10-page synthetic PDF | 680 ms | 56.4 MB | 180 ms | ✅ YES | ❌ Missing | **PASS** (ZIP download with 10 JPGs) |
| **PDF to JPG** | 100-page synthetic PDF | 6,850 ms | **312.8 MB** | **840 ms** | ❌ **LAG/STALL** | ❌ Missing | **PASS** (High memory due to un-zeroed canvas & base64 arrays) |
| **OCR PDF** | 3-page scanned document | 8,920 ms | 215.0 MB | 0 ms (Off-thread) | ✅ YES | ❌ Missing | **PASS** (Tesseract WASM worker extracted text) |
| **Watermark** | Non-Latin text (Hindi `नमस्ते`) | 140 ms | 31.0 MB | 18 ms | N/A | N/A | ❌ **CRASH: WinAnsi cannot encode "न"** |
| **Watermark** | Emoji text (`🔥`) | 135 ms | 31.0 MB | 15 ms | N/A | N/A | ❌ **CRASH: WinAnsi cannot encode "🔥"** |
| **Protect PDF** | `encrypted.pdf` (Already locked) | 190 ms | 32.4 MB | 22 ms | ✅ YES | N/A | **PASS** (Clean "Already protected" alert) |

---

## 2. Identified Failures & Crash Analysis

### Failure 1: Unhandled WinAnsi Encoding Crash on Non-Latin Characters
- **Error**: `Error: WinAnsi cannot encode "न" (0x0928)`
- **Mechanism**: Triggered when any string containing Unicode codepoints outside Latin-1 is passed to `pdfDoc.embedFont(StandardFonts.Helvetica)`. Affects `WatermarkPDF`, `AddTextPDF`, and `AddPageNumbers`.

### Failure 2: High Memory Consumption in Multi-Page PDF to JPG
- **Peak JS Heap**: **312.8 MB** for a 100-page document.
- **Mechanism**: `convertPDFToImages()` creates 100 HTMLCanvasElements without zeroing `width=0; height=0`, and simultaneously allocates both full-size Blobs and Base64 Data URL strings for every page. On iOS Safari, this causes an abrupt tab crash.

### Failure 3: Main-Thread UI Freezes on Large Merges (>200 Pages)
- **Longest Long Task**: **1,120 ms** of continuous main-thread occupation.
- **Mechanism**: `mergePDFs()` runs synchronously inside an `async` function on the main UI thread without yielding to the browser event loop between pages or files. Animations and button interactions freeze during execution.

