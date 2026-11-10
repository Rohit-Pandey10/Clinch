# 11 Repository Hygiene, Naming & Git Health

---

## 1. Bloated Tracked Files & Missing .gitignore Rules

Git history contains large binary blobs and build/analysis artifacts that bloat repository clones.

### Bloat Artifacts Currently Tracked in Git

| Category | Tracked Paths | Volume in Repo | Recommended Action |
|---|---|---|---|
| **Graph Analysis Dumps** | `graphify-out/` (23 files: `graph.json`, `graph.html`, AST caches) | **~12.2 MB** | Remove from git tracking and add `graphify-out/` to `.gitignore`. |
| **High-Res PNG Screenshots** | `docs/screenshots/*.png` (18 raw 2x retina images) | **~26.5 MB** | Store in Git LFS or external documentation CDN. |
| **WASM Core Binaries** | `public/tesseract/core/*` (simd, lstm, wasm.js wrappers) | **~31.0 MB** | Move to build-time postinstall download or dynamic lazy CDN. |
| **Test Fixture Padding** | `tests/fixtures/fifty_mb.pdf`, `noisy_scan_120p.pdf` | **~98.0 MB** (local uncommitted fixtures) | `.gitignore` already covers these 2 files, but synthetic generation should be standard. |

### Current `.gitignore` Gaps
The existing `.gitignore` covers `node_modules`, `dist`, `test-results/`, and `*.tsbuildinfo`, but **fails to ignore**:
1. `graphify-out/` (Presently tracked!)
2. `review-output/` (Audit output folder)
3. `.playwright-mcp/` (Locally present untracked directory)
4. Local scratch / test run artifacts

---

## 2. Brand Identity & Project Naming Inconsistencies

The project currently goes by **six conflicting names** across configuration, code, and deployments:

| Location | Name Used | Context |
|---|---|---|
| Local Directory | `pdf-toolkit` | File system path (`/Users/rohitpandey/Code/pdf-toolkit`) |
| `package.json` | `"paperforge-pdf"` | npm package manifest identifier |
| Live Vercel Domain | `paper-toolkit.vercel.app` | Production deployment URL |
| Product Branding | **PaperForge** | Title tags, landing page, app icon |
| Service Worker Cache | `paperforge-app-v4` | Browser CacheStorage key |
| Internal Code References | `PDFCraft`, `dpdf` | Residual mock format tokens in `Spotlight.tsx:280, 353` |

### Recommendation
Standardize universally on **PaperForge**:
- Rename GitHub repository to `paperforge` (or `paperforge-pdf`)
- Alias or migrate Vercel production domain to `paperforge.vercel.app` (or custom domain `paperforge.app`)
- Purge residual internal names (`PDFCraft`, `dpdf`) from Spotlight mock arrays.

---

## 3. Project Documentation & Governance Quality

1. **README.md**:
   - **Quality**: **High**. Contains clear quickstart steps, technology breakdowns, architectural principles, zero-upload privacy claims, and deployment instructions.
   - **Flaw**: Lists outdated tool counts and references manual test checklists that have since been superseded by the 145-test automated Playwright suite.
2. **LICENSE**:
   - `LICENSE` file is **completely absent from the repo root**. `package.json` specifies `"private": true`, leaving external recruiters and open-source contributors unclear on distribution rights.
3. **CONTRIBUTING & Issue Templates**:
   - `CONTRIBUTING.md` is **missing**.
   - `.github/ISSUE_TEMPLATE/` is **missing**.
   - `.github/pull_request_template.md` is **missing**.
4. **Node Version Manager (`.nvmrc` / `.node-version`)**:
   - **Missing**. The repository does not specify an `.nvmrc` file or `"engines"` in `package.json`, risking subtle differences across developer machines running Node 18, 20, or 24.
5. **Git Commit History (Last 40 Commits)**:
   - **Quality**: **Excellent**. Every commit strictly follows the Conventional Commits specification (`feat(seo): ...`, `fix(spotlight): ...`, `docs: ...`, `test: ...`).
   - History demonstrates clear, iterative progression from proof-of-concept to production hardening.

