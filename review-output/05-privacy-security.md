# 05 Privacy, Security & Data Sovereignty

---

## 1. Network Request Interception & Leak Analysis

During the end-to-end security audit, Playwright intercepted **258 network requests** across 12 distinct tools processing live PDF, Word, Excel, PowerPoint, image, and encrypted fixtures.

### Live Traffic Interception Summary

| Audit Dimension | Result | Status |
|---|---|---|
| **Total HTTP Requests Logged** | 258 | Expected |
| **External / Third-Party Requests** | **0** | **VERIFIED CLEAN** |
| **Non-Same-Origin Domains** | **0** | **VERIFIED CLEAN** |
| **HTTP POST / PUT / PATCH Requests** | **0** | **VERIFIED CLEAN** |
| **Requests with Request Body (Payload > 0 bytes)** | **0** | **VERIFIED CLEAN** |
| **Analytics / Telemetry pings (Google, PostHog, Mixpanel)** | **0** | **VERIFIED CLEAN** |
| **Third-Party CDN Fonts / Scripts** | **0** | **VERIFIED CLEAN** |

### Network Request Sample Table

| Tool Exercised | Request URL | Origin | Method | Request Body Size | Data Leak Risk |
|---|---|---|---|---|---|
| **Home (`/`)** | `http://127.0.0.1:4173/` | Same-origin | `GET` | 0 bytes | None (Static HTML) |
| **Home (`/`)** | `http://127.0.0.1:4173/assets/index-DbikK39j.js` | Same-origin | `GET` | 0 bytes | None (Bundle JS) |
| **Home (`/`)** | `http://127.0.0.1:4173/assets/vendor-pdflib-UIDlF9p7.js` | Same-origin | `GET` | 0 bytes | None (Vendor Chunk) |
| **Home (`/`)** | `http://127.0.0.1:4173/assets/vendor-pdfjs-C7Q6KRDh.js` | Same-origin | `GET` | 0 bytes | None (Vendor Chunk) |
| **Merge PDF** | `http://127.0.0.1:4173/assets/MergePDF-DyfdVKki.js` | Same-origin | `GET` | 0 bytes | None (Lazy Chunk) |
| **Compress PDF** | `http://127.0.0.1:4173/assets/CompressPDF-BBnGsHDh.js` | Same-origin | `GET` | 0 bytes | None (Lazy Chunk) |
| **Word to PDF** | `http://127.0.0.1:4173/assets/WordToPDF-Pg6TuraT.js` | Same-origin | `GET` | 0 bytes | None (Lazy Chunk) |
| **Word to PDF** | `http://127.0.0.1:4173/fonts/LiberationSans-Regular.ttf` | Same-origin | `GET` | 0 bytes | None (Local Font) |
| **Excel to PDF** | `http://127.0.0.1:4173/assets/ExcelToPDF-CwC7dR4R.js` | Same-origin | `GET` | 0 bytes | None (Lazy Chunk) |
| **Protect PDF** | `http://127.0.0.1:4173/assets/ProtectPDF-CJqMqFD_.js` | Same-origin | `GET` | 0 bytes | None (Lazy Chunk) |
| **OCR PDF** | `http://127.0.0.1:4173/assets/vendor-tesseract-D4dlqTVA.js`| Same-origin | `GET` | 0 bytes | None (Lazy Chunk) |
| **OCR PDF** | `http://127.0.0.1:4173/tesseract/worker.min.js` | Same-origin | `GET` | 0 bytes | None (Local WASM Worker) |
| **OCR PDF** | `http://127.0.0.1:4173/tesseract/lang/eng.traineddata.gz` | Same-origin | `GET` | 0 bytes | None (Local Language Model) |

**Conclusion on Privacy Claim**: The core claim that *"Your files never leave your device"* is **100% VERIFIED**. Zero network payloads carry document contents, filenames, or user metadata.

---

## 2. Client Storage & Privacy Audit

### LocalStorage Audit (`grep -rn "localStorage" src/`)
Three items are read or written to `localStorage`:
1. `paperforge-theme`: Stores active color theme (`'light'` or `'dark'`).
2. `paperforge-theme-mode`: Stores theme preference mode (`'light'`, `'dark'`, or `'auto'`).
3. `paperforge_recent_tools`: Stores an array of up to 4 string IDs representing recently used tools (e.g. `["merge-pdf", "compress-pdf"]`).

- **User File Metadata**: **NONE**. No document titles, file sizes, or user contents are stored in `localStorage`.
- **IndexedDB**: **UNUSED**. The application does not instantiate or interact with IndexedDB.
- **SessionStorage**: **UNUSED**.
- **Cookies**: **NONE**. Zero cookies set by the application.

---

## 3. Production Security Headers & CSP (`vercel.json`)

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'self'; worker-src 'self' blob:; img-src 'self' data: blob:; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self' blob: data:;"
        },
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "Referrer-Policy",
          "value": "no-referrer"
        }
      ]
    }
  ]
}
```

### Security Headers Assessment

| Header | Configured Value | Status / Risk |
|---|---|---|
| `Content-Security-Policy` | `default-src 'self' ... script-src 'self' 'wasm-unsafe-eval' ...` | **Present**. Restricts network origins to `'self'`. Includes `'unsafe-inline'` in `style-src` (required for Tailwind runtime styles). |
| `X-Content-Type-Options` | `nosniff` | **Present**. Protects against MIME-sniffing. |
| `X-Frame-Options` | `DENY` | **Present**. Protects against clickjacking. |
| `Referrer-Policy` | `no-referrer` | **Present**. Prevents leaking path/parameters to external links. |
| `Permissions-Policy` | *Not configured* | **MISSING**. Should declare `camera=(), microphone=(), geolocation=()` to disable unnecessary browser hardware APIs. |
| `Cross-Origin-Opener-Policy` (COOP) | *Not configured* | **MISSING**. Not currently needed since single-threaded WASM is used, but required if WebAssembly multithreading (`SharedArrayBuffer`) is adopted. |
| `Cross-Origin-Embedder-Policy` (COEP) | *Not configured* | **MISSING**. Required if SharedArrayBuffer is adopted. |

---

## 4. Service Worker Architecture & Caching Strategy (`public/sw.js`)

1. **Cache Versioning**: Hardcoded as `paperforge-app-v4`. On activation, old cache buckets not matching this key are deleted via `caches.delete()`.
2. **Navigation Strategy (`Network-First`)**:
   Navigation requests for `/` or `/index.html` attempt network fetch first and update cache. If offline, falls back to cached `/index.html`.
   - **Stale HTML Risk**: Low. Network-First ensures users receive new deployments immediately when online.
3. **Static & Hashed Assets Strategy (`Cache-First`)**:
   Requests to `/assets/`, `/fonts/`, `/tesseract/`, and `.wasm` serve from cache first.
4. **Safety Guard (`MIME check`)**:
   `sw.js:95`: If a requested `.js` file returns a response without `javascript` in `Content-Type` (e.g. SPA fallback returning HTML 200), the service worker **refuses to cache it**, preventing corrupted JS chunk states.
5. **Precached Volume**:
   Precached files at install: `/index.html`, `/favicon.svg`, `/manifest.webmanifest`, `/pdf.worker.min.mjs` (1.3 MB), `LiberationSans-Regular.ttf` (700 KB), and `LiberationSans-Bold.ttf` (700 KB). Total install payload: **~2.8 MB**.
6. **User Document Isolation**:
   `sw.js:34-35`: Explicitly skips non-GET requests and requests starting with `blob:` or `data:`. User file buffers are never intercepted or cached by the Service Worker.

---

## 5. Vulnerability & Injection Analysis

### Dependency Vulnerabilities
- **`xlsx@0.18.5` (High Severity - GHSA-4r6h-8v6p-xvw6)**:
  Known Prototype Pollution and ReDoS vulnerability. SheetJS is executed in a dedicated Web Worker (`excel.worker.ts`). While the Web Worker sandbox limits access to `window` or DOM APIs, a crafted malicious `.xlsx` file could cause denial of service or corrupt in-memory workbook parsing.
- **`react-router-dom@6.28.1` (Moderate - GHSA-wrjc-x8rr-h8h6)**:
  Bypass involving backslashes in `useNavigate` leading to open redirect. In this application, navigation paths are hardcoded from `TOOLS` and not derived from arbitrary URL query parameters.

### Code Injection Audit
- `dangerouslySetInnerHTML`: **0 occurrences**.
- `eval()`: **0 occurrences**.
- `new Function()`: **0 occurrences**.
- `innerHTML`: **1 occurrence** in `src/services/pdf/word.ts:234` (`container.innerHTML = ''`), safely used only to empty an internally created detached container.
- Secret Tokens / API Keys: **0 occurrences** (clean scan across git history and active files).

