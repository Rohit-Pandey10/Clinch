# 02 Codebase Metrics & Static Analysis

All data in this section represents real commands executed against the codebase on 2026-11-09.

---

## 1. Automated Tool Outputs

### TypeScript Compilation (`npx tsc --noEmit`)
```text
$ npx tsc --noEmit
(Clean exit: 0 errors)
```
- Status: **PASSED** (0 errors).

### Linter (ESLint)
- Status: **NONE CONFIGURED**. `package.json` maps `"lint": "tsc --noEmit"`. There is no `.eslintrc*` or `eslint.config.*` file in the repository.

### Vulnerability Audit (`npm audit --omit=dev`)
```text
# npm audit report

react-router  6.0.0 - 7.17.0
Severity: moderate
React Router: Open redirect via backslash in <Link> and useNavigate (CVE-2025-68470 bypass)
React Router: Arbitrary Constructor Injection via deserializeErrors() in React Router SSR Hydration
node_modules/react-router
  react-router-dom  6.0.0-alpha.0 - 7.17.0

uuid  <11.1.1
Severity: moderate
uuid: Missing buffer bounds check in v3/v5/v6 when buf is provided
node_modules/uuid
  exceljs  >=3.5.0

xlsx  *
Severity: high
Prototype Pollution in sheetJS - https://github.com/advisories/GHSA-4r6h-8v6p-xvw6
SheetJS Regular Expression Denial of Service (ReDoS) - https://github.com/advisories/GHSA-5pgg-2g8v-p4x9
No fix available
node_modules/xlsx

5 vulnerabilities (4 moderate, 1 high)
```

### Dependency Usage (`npx depcheck`)
```text
Unused dependencies:
* browser-image-compression
Unused devDependencies:
* @fontsource/caladea
* @fontsource/carlito
* @fontsource/noto-sans
* @stll/folio-fonts
```
- Finding: `browser-image-compression` is a dead production dependency (28.7 KB) never imported in `src/`.

### Circular Dependencies (`npx madge --circular src/`)
```text
Processed 93 files (681ms)
✔ No circular dependency found!
```
- Status: **CLEAN** (0 circular dependencies).

### Code Duplication (`npx jscpd src/ --threshold 5`)
```text
┌────────────┬────────────────┬─────────────┬──────────────┬──────────────┬──────────────────┬───────────────────┐
│ Format     │ Files analyzed │ Total lines │ Total tokens │ Clones found │ Duplicated lines │ Duplicated tokens │
├────────────┼────────────────┼─────────────┼──────────────┼──────────────┼──────────────────┼───────────────────┤
│ css        │ 1              │ 609         │ 6192         │ 1            │ 10 (1.64%)       │ 96 (1.55%)        │
├────────────┼────────────────┼─────────────┼──────────────┼──────────────┼──────────────────┼───────────────────┤
│ tsx        │ 53             │ 11911       │ 64732        │ 66           │ 780 (6.55%)      │ 4465 (6.90%)      │
├────────────┼────────────────┼─────────────┼──────────────┼──────────────┼──────────────────┼───────────────────┤
│ typescript │ 37             │ 6890        │ 39664        │ 23           │ 326 (4.73%)      │ 1815 (4.58%)      │
├────────────┼────────────────┼─────────────┼──────────────┼──────────────┼──────────────────┼───────────────────┤
│ Total:     │ 91             │ 19410       │ 110588       │ 90           │ 1116 (5.75%)     │ 6376 (5.77%)      │
└────────────┴────────────────┴─────────────┴──────────────┴──────────────┴──────────────────┴───────────────────┘
Found 90 clones.
ERROR: jscpd found too many duplicates (5.75%) over threshold (5.0%)
```
- Finding: **5.75% code duplication (1,116 lines)** across 90 clones, failing the standard 5.0% threshold.
- Major clones:
  - Page selection grids duplicated between `DeletePages.tsx`, `ExtractPages.tsx`, `OrganizePDF.tsx`, and `RotatePDF.tsx`.
  - Margin, position, and font configuration UI duplicated between `AddPageNumbers.tsx`, `AddTextPDF.tsx`, and `WatermarkPDF.tsx`.
  - Magic byte and ZIP directory validation blocks duplicated inside `utils/fileValidation.ts`.

---

## 2. Codebase Pattern Counts

| Pattern | Count | Locations / Notes |
|---|---|---|
| Explicit `any` (`:\s*any\b`, `as any`) | **106** | Predominantly in PDF.js untyped worker objects, SheetJS cell objects, and event handlers |
| `as unknown as` | **0** | None found |
| `@ts-ignore` / `@ts-expect-error` | **0** | Clean zero across entire `src/` |
| `console.*` | **18** | Debug/warning logs in `compress.ts`, `word.ts`, `pptx.worker.ts`, `excel.worker.ts` |
| `TODO` / `FIXME` / `HACK` | **0** | None present in `src/` |
| Empty `catch {}` | **2** | `src/main.tsx:20` and `src/context/ThemeContext.tsx:57` (both wrapping `localStorage` access) |
| `waitForTimeout()` in tests | **19** | Fixed sleeps in `prod_smoke.spec.ts`, `capture_macos_screenshots.spec.ts`, and `vibrant_interactions.spec.ts` |

---

## 3. Compiler Configuration Strictness (`tsconfig.json`)

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "strict": true,
    "noUnusedLocals": false,
    "noUnusedParameters": false,
    "noFallthroughCasesInSwitch": true,
    "skipLibCheck": true,
    "moduleResolution": "bundler"
  }
}
```
### Strictness Gaps
1. `"noUnusedLocals": false`: Allows unused variable declarations to accumulate without compiler warning.
2. `"noUnusedParameters": false`: Functions can declare parameters that are never referenced.
3. `"noImplicitReturns"` and `"noImplicitOverride"`: Not enabled.

---

## 4. Large Files & Functions

### Files Over 400 Lines (15 files)

| Lines | File Path | One-Line Architectural Reason |
|---|---|---|
| 1,152 | `src/components/spotlight/Spotlight.tsx` | Monolithic Tahoe Spotlight modal mixing search logic, keyboard listeners, SVG icon assets, and rendering |
| 739 | `src/workers/pdfToWord.worker.ts` | Complex client-side heuristic layout engine translating PDF bounding boxes into DOCX XML tables/paragraphs |
| 698 | `src/data/seoData.ts` | Massive static dictionary containing per-route titles, descriptions, OpenGraph tags, and JSON-LD structured schemas |
| 645 | `src/workers/excel.worker.ts` | SheetJS workbook extraction, column width calculations, multi-page layout engine, and PDF-lib rendering |
| 609 | `src/index.css` | Comprehensive CSS design tokens, dark/light theme definitions, animations, and custom scrollbar styles |
| 596 | `src/pages/Home.tsx` | Full landing page view combining hero, category pills, spotlight trigger, tool card grid, and feature lists |
| 593 | `src/services/pdf/compress.ts` | Multi-mode compression engine combining QPDF WASM, OffscreenCanvas downsampling, and pixel auto-levels |
| 573 | `src/pages/CompressPDF.tsx` | Compress tool interface handling preset selection, side-by-side thumbnail slider, and progress states |
| 518 | `src/services/pdf/word.ts` | Mammoth text extraction, custom fontkit embedding, line wrapping, and PDF-lib rendering |
| 507 | `src/components/tools/ToolLayout.tsx` | Universal application scaffold containing navigation header, collapsible tool drawer, action bar, and footer |
| 497 | `src/workers/pptx.worker.ts` | Presentation parser reading raw PPTX XML slide nodes, extracting text boxes, and drawing onto PDF-lib pages |
| 496 | `src/utils/fileValidation.ts` | Comprehensive binary validation checking magic bytes, OLE2 compound files, and ZIP structures |
| 438 | `src/pages/ExcelToPDF.tsx` | Spreadsheet conversion interface with sheet preview table, layout controls, and worker event listeners |
| 432 | `src/pages/ProtectPDF.tsx` | Encryption interface featuring password confirmation, strength evaluation, and permission bitmasks |
| 428 | `src/pages/PDFToWord.tsx` | PDF-to-Word conversion interface displaying document metrics, reflowable layout toggle, and download handling |

### Key Functions Over 80 Lines

- `src/services/pdf/word.ts:104` — `convertWordToPDF()` (414 lines): Entire DOCX parsing and PDF text layout handled in a single synchronous function.
- `src/components/layout/Header.tsx:20` — `Header()` (349 lines): Menu bar rendering, dropdown navigation, keyboard traps, and clock updater.
- `src/components/processing/CompressResult.tsx:33` — `CompressResult()` (263 lines): Interactive comparison slider with drag coordinates and metrics calculations.
- `src/workers/excel.worker.ts:270` — `renderWorkbookToPDF()` (352 lines): Iterates sheets, calculates auto-fitting column widths, and draws cell grids.
- `src/workers/pdfToWord.worker.ts:46` — `buildDocxFromPdfData()` (693 lines): Monolithic heuristic converter handling scan detection, line aggregation, table synthesis, and DOCX assembly.
- `src/components/spotlight/Spotlight.tsx:303` — `Spotlight()` (850 lines): Handles search ranking, category tabs, filter pills, keyboard navigation, and result rendering.
- `src/utils/fileValidation.ts:110` — `validateDocxFile()` (128 lines): ZIP structure parsing and OLE2 detection.
- `src/utils/fileValidation.ts:239` — `validateSpreadsheetFile()` (119 lines): Spreadsheet MIME and binary sniffing.
- `src/utils/fileValidation.ts:359` — `validatePptxFile()` (138 lines): PPTX presentation archive verification.
- `src/utils/seo.ts:7` — `updateRouteSEO()` (147 lines): DOM manipulation injecting canonical tags, titles, and schema.org scripts.

---

## 5. Dependency & Asset Licenses

### License Summary (`npx license-checker --summary`)
```text
├─ MIT: 300
├─ Apache-2.0: 24
├─ ISC: 23
├─ OFL-1.1: 6
├─ BSD-2-Clause: 5
├─ BSD-3-Clause: 4
├─ MPL-2.0: 2
├─ OFL-1.1 AND Apache-2.0: 1
├─ Unlicense: 1
├─ CC-BY-4.0: 1
├─ (MIT OR GPL-3.0-or-later): 1 (jszip@3.10.2)
├─ UNLICENSED: 1 (paperforge-pdf / root project)
└─ 0BSD: 1
```

### Analysis of Flagged Licenses
1. **`jszip@3.10.2` — `(MIT OR GPL-3.0-or-later)`**: Dual-licensed. Safe under the MIT license choice for commercial and open-source distribution.
2. **`@axe-core/playwright@4.14.0` — `MPL-2.0`**: Dev dependency only. Does not ship in production build.
3. **`pdfstudio` (QPDF WASM)**: Bundled under **Apache-2.0**.
4. **Bundled Fonts**:
   - `Space Grotesk` (`@fontsource/space-grotesk`): SIL Open Font License 1.1 (**OFL-1.1**).
   - `JetBrains Mono` (`@fontsource/jetbrains-mono`): SIL Open Font License 1.1 (**OFL-1.1**).
   - `Liberation Sans` (`public/fonts/LiberationSans-*.ttf`): SIL Open Font License 1.1 (**OFL-1.1**).
5. **Lucide Icons (`lucide-react`)**: ISC License.

