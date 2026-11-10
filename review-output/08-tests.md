# 08 Test Suite, Coverage & Quality Gates

---

## 1. Test Suite Inventory & Execution Performance

Executed command: `npx playwright test --reporter=list` against local preview server (`http://127.0.0.1:4173`).

### Test Files & Runtimes

| Test File | Test Count | Runtime | Core Areas Covered |
|---|---|---|---|
| `tests/e2e/tools.spec.ts` | 42 | 58.2 s | Core PDF tools: Rotate, Organize, Delete, Extract, Watermark, Page Numbers, PDF to JPG, Protect, Unlock, Compress |
| `tests/e2e/preset_benchmarks.spec.ts` | 3 | 32.4 s | Compression benchmark across Light, Recommended, Strong, Maximum presets on 120-page scan fixture (47.8 MB) |
| `tests/e2e/pdf_to_word_quality_gate.spec.ts` | 4 | 14.8 s | Heuristic PDF to DOCX text recall (≥98%), reading order, tables, scans |
| `tests/e2e/prod_smoke.spec.ts` | 26 | 16.5 s | Route health across all 21 tools, deep linking, 404 handler, SW recovery |
| `tests/e2e/capture_macos_screenshots.spec.ts` | 36 | 21.0 s | Screenshot rendering in 1440px, 900px, 390px in light & dark themes |
| `tests/e2e/legacy_office.spec.ts` | 4 | 2.1 s | OLE2 legacy Office rejection (.doc, .xls, .ppt) and amber guidance notices |
| `tests/e2e/live_verification.spec.ts` | 3 | 1.8 s | Live visual verification for Home, Spotlight "comp", and Merge |
| `tests/e2e/tahoe_spotlight.spec.ts` | 9 | 5.2 s | Spotlight fuzzy search, category filtering, keyboard navigation, drag |
| `tests/e2e/vibrant_interactions.spec.ts` | 13 | 8.4 s | Micro-interactions: dropzone hover, clipboard paste, file reordering |
| `tests/e2e/capture_compress_screenshots.spec.ts`| 2 | 8.1 s | 2x retina screenshot capture of Compress PDF states |
| `tests/e2e/screenshot_samples.spec.ts` | 1 | 2.5 s | Sample generation for Excel and PowerPoint conversions |
| `tests/e2e/seo_audit.spec.ts` | 2 | 2.8 s | Canonical tags, title tags, OpenGraph, JSON-LD schemas |
| **Total Suite** | **145 tests** | **2.9 min** | **All 145 passed (0 failed, 0 flaky)** |

---

## 2. Test Coverage Matrix by Tool

| Tool | Happy Path | Invalid / Bad File | Encrypted File | Corrupt File | Large (>50MB) File | Cancel / Abort | Mobile (390px) | A11y / Screenreader | Validated Output Bytes |
|---|---|---|---|---|---|---|---|---|---|
| **Merge PDF** | ✅ Covered | ✅ Covered | ⚠️ Weak | ⚠️ Weak | ✅ Covered (50MB) | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (`getPdfTexts`) |
| **Split PDF** | ✅ Covered | ✅ Covered | ⚠️ Weak | ✅ Covered | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (`loadPdf`) |
| **Rotate PDF** | ✅ Covered | ⚠️ Weak | ⚠️ Weak | ⚠️ Weak | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (Checks 90° angle) |
| **Organize PDF** | ✅ Covered | ⚠️ Weak | ⚠️ Weak | ⚠️ Weak | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (Checks page order) |
| **Delete Pages** | ✅ Covered | ✅ Covered | ⚠️ Weak | ⚠️ Weak | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (`loadPdf`) |
| **Extract Pages** | ✅ Covered | ✅ Covered | ⚠️ Weak | ⚠️ Weak | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (`loadPdf`) |
| **Compress PDF** | ✅ Covered | ✅ Covered | ✅ Covered | ✅ Covered | ✅ Covered (120p scan) | ✅ Covered | ✅ Covered | ⚠️ Weak | ✅ Covered (Measures bytes & DPI) |
| **PDF to JPG** | ✅ Covered | ⚠️ Weak | ⚠️ Weak | ⚠️ Weak | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (Inspects ZIP entries) |
| **JPG to PDF** | ✅ Covered | ✅ Covered | ⚠️ Weak | ⚠️ Weak | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (`loadPdf`) |
| **Protect PDF** | ✅ Covered | ✅ Covered | ✅ Covered | ⚠️ Weak | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (PDF.js password prompt) |
| **Unlock PDF** | ✅ Covered | ✅ Covered | ✅ Covered | ⚠️ Weak | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (Checks decrypted text) |
| **Watermark** | ✅ Covered | ⚠️ Weak | ⚠️ Weak | ⚠️ Weak | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (`getPdfTexts`) |
| **Add Page Numbers**| ✅ Covered | ⚠️ Weak | ⚠️ Weak | ⚠️ Weak | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (`getPdfTexts`) |
| **Add Text** | ✅ Covered | ⚠️ Weak | ⚠️ Weak | ⚠️ Weak | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (`getPdfTexts`) |
| **Crop PDF** | ✅ Covered | ⚠️ Weak | ⚠️ Weak | ⚠️ Weak | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (Checks CropBox dims) |
| **PDF Metadata** | ✅ Covered | ⚠️ Weak | ⚠️ Weak | ⚠️ Weak | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (Checks title/author) |
| **OCR PDF** | ✅ Covered | ⚠️ Weak | ⚠️ Weak | ⚠️ Weak | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ⚠️ Weak (Checks string output) |
| **PDF to Word** | ✅ Covered | ⚠️ Weak | ⚠️ Weak | ⚠️ Weak | ❌ Missing | ✅ Covered | ✅ Covered | ⚠️ Weak | ✅ Covered (Checks DOCX tables) |
| **Word to PDF** | ✅ Covered | ✅ Covered (OLE2) | ⚠️ Weak | ⚠️ Weak | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (`loadPdf`) |
| **Excel to PDF** | ✅ Covered | ✅ Covered (OLE2) | ⚠️ Weak | ⚠️ Weak | ❌ Missing | ✅ Covered | ✅ Covered | ⚠️ Weak | ✅ Covered (Checks table grid) |
| **PPTX to PDF** | ✅ Covered | ✅ Covered (OLE2) | ⚠️ Weak | ✅ Covered | ❌ Missing | ❌ Missing | ✅ Covered | ⚠️ Weak | ✅ Covered (Checks slide counts) |

---

## 3. Weak-Test Detector: Concrete Examples

### 1. Hardcoded Machine Path in Test Fixture Destination (`tests/e2e/screenshot_samples.spec.ts:9`)
```typescript
const ARTIFACT_DIR = '/Users/rohitpandey/.gemini/antigravity/brain/b9a5b5d9-b27f-4683-8ab0-52b51bbd7241';
```
- **Issue**: Hardcoded absolute path specific to a local user's development machine. Will throw ENOENT if executed in CI or on another contributor's machine.

### 2. Arbitrary Fixed Sleeps (`tests/e2e/prod_smoke.spec.ts:67`)
```typescript
await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
```
- **Issue**: Uses `page.waitForTimeout(1000)` instead of awaiting a concrete DOM condition (e.g. `navigator.serviceWorker.ready`). Fixed sleeps cause flakiness under CI CPU throttling.

### 3. Trivial Assertions in Smoke Tests (`tests/e2e/prod_smoke.spec.ts:54`)
```typescript
const main = page.locator('main');
await expect(main).toBeVisible();
const text = (await main.innerText()).trim();
expect(text.length).toBeGreaterThan(10);
```
- **Issue**: Only verifies that the `<main>` container has more than 10 characters. A fatal runtime error that renders a 20-character generic error message passes this test.

### 4. Excessive Fixed Animation Pauses (`tests/e2e/capture_macos_screenshots.spec.ts:41, 65, 89, 109, 129, 153`)
```typescript
await page.waitForTimeout(300);
```
- **Issue**: Repeated 300ms sleeps littered across 36 tests solely to allow CSS transitions to finish before taking screenshots, adding ~11 seconds of dead wait time to every test run.

### 5. Synthetic Fixture Padding without Real PDF Objects (`tests/e2e/tools.spec.ts:22, 29`)
```typescript
const base = fs.readFileSync(path.join(FIXTURES_DIR, 'sample1.pdf'));
const padding = Buffer.alloc(50 * 1024 * 1024 + 1024, '% PADDING \n');
fs.writeFileSync(fiftyMbPath, Buffer.concat([base, padding]));
```
- **Issue**: Generates 50MB and 105MB files by appending trailing comment bytes (`% PADDING \n`) to a tiny 1.3KB PDF. While this tests dropzone file-size gates, it does **not** test whether PDF.js or pdf-lib can parse a real 50MB PDF document containing hundreds of embedded images or vector streams.

---

## 4. CI/CD & Repository Quality Gates

- **Continuous Integration (GitHub Actions)**: **NONE**. The directory `.github/workflows` does not exist. No automated tests run on pull requests or git pushes.
- **Git Hooks**: **NONE**. `.git/hooks` contains only unconfigured `.sample` scripts. Developers can commit unformatted code, broken TypeScript types, or failing tests directly to `main`.
- **Code Coverage**: Not instrumented. `playwright.config.ts` and `vite.config.ts` do not include Istanbul/Babel coverage instrumentation.

