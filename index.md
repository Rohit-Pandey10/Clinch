# Clinch Architecture & Context Map

## App Overview
Clinch is an in-browser personal PDF workstation running 100% client-side with WebAssembly and Web Workers (pdf-lib, pdfjs-dist, qpdf WASM, tesseract.js, docx, exceljs).

## Architecture & File Locations
- **Core Entry**:
  - `src/main.tsx`: App bootstrap & error handling
  - `src/App.tsx`: App routing, context providers, responsive shell switching (`useIsMobile()`)
  - `src/index.css` & `src/styles/tokens.css`: Design system tokens, glass effects, category tiles
  - `src/config/brand.ts`: Single source of truth for brand constants (`name = "Clinch"`, `fullName = "Clinch Files"`)
- **Desktop Shell (>= 768px)**:
  - `src/components/layout/AppWindowLayout.tsx`: Window layout, sidebar, responsive container
  - `src/components/layout/Header.tsx`: Menubar, tools dropdown, quick actions
  - `src/components/layout/Dock.tsx`: Floating dock with minimized states & quick app launch
  - `src/components/spotlight/`: Spotlight search capsule and modal
- **Mobile Shell & Navigation (< 768px)**:
  - `src/components/mobile/MobileLayout.tsx`: Sticky blurred header, content area, floating bottom dock
  - `src/components/mobile/MobileHeader.tsx`: Contextual mobile header with back arrow & brand lockup
  - `src/components/mobile/MobileTabBar.tsx`: 4-tab liquid glass bottom navigation (Home, All Tools, Recent, Settings)
  - `src/components/mobile/MobileSearchModal.tsx`: Expanding capsule above keyboard with client-side registry query & mark highlights
  - `src/components/mobile/MobileBottomSheet.tsx`: Accessible liquid glass bottom sheet with backdrop blur
  - `src/components/mobile/ChooseFileBottomSheet.tsx`: Bottom sheet for Files, Google Drive, and Scan with camera
  - `src/components/mobile/MobileToolShell.tsx`: Unified state machine (`empty`, `selected`, `processing`, `success`, `error`)
- **Mobile Pages & Tool Workflows**:
  - `src/pages/mobile/MobileHome.tsx`: 2-column tool card grid, horizontal recent tool chips, privacy trust badge
  - `src/pages/mobile/MobileAllTools.tsx`: Category tabs (`Organize`, `Convert`, `Optimize`, `Security`) with single-column rows
  - `src/pages/mobile/MobileRecent.tsx`: Client-side recent operations history from localStorage
  - `src/pages/mobile/MobileSettings.tsx`: 3-way theme selector (`system`, `light`, `dark`), clear history, on-device guarantee
  - `src/pages/mobile/tools/MobileCompress.tsx`: Real output size calculation, progress ring, payoff metrics
  - `src/pages/mobile/tools/MobileMerge.tsx`: Touch drag-to-reorder, swipe-to-delete, sticky merge action
  - `src/pages/mobile/tools/MobileProtect.tsx`: AES-256 encryption, show/hide password toggles, inline validation
- **Registry & Utilities**:
  - `src/config/tools.ts`: Unified registry of all 21 tools with search keywords, categories, and icons
  - `src/utils/recentHistory.ts`: LocalStorage-backed operation history manager (stores metadata only, never file contents)
- **Context Stores**:
  - `src/context/WindowContext.tsx`: Window state (minimize, maximize, customTitle, sidebar)
  - `src/context/ThemeContext.tsx`: Dark/Light theme mode, text sizing
  - `src/context/DockContext.tsx`: Dock visibility and animation state
- **Pages**:
  - `src/pages/Home.tsx`: Dashboard with dropzone, category filters, tool cards grid, popular shortcuts
  - `src/pages/[Tool].tsx`: Individual PDF processing tools (Merge, Split, Compress, Convert, Protect, OCR, etc.)
- **Processing Services & Workers**:
  - `src/services/pdf/`: PDF manipulation operations via pdf-lib and pdfjs
  - `src/workers/`: Dedicated Web Workers for CPU-heavy tasks (Word, Excel, PowerPoint, Encryption)

## Key Data Models & State Stores
- `ToolDefinition`: Tool metadata, routes, categories, icons, and status
- `UploadedFile`: File object, blob URLs, page count, and ArrayBuffer caches
- `WindowContext`: `isSidebarOpen`, `isMaximized`, `isMinimized`, `customTitle`, `toolbarActions`

## Search indexing

- `src/data/seoData.ts` and `src/data/tools.ts` define route metadata and tool descriptions.
- `scripts/prerender-seo.mjs` generates readable route HTML and the production sitemap after the Vite build.
- `src/utils/seo.ts` updates metadata during navigation. Tool directory and related tool links use real URLs.
- `https://clinch-file.vercel.app` is the canonical production host. Monitor indexing and search queries in Google Search Console.

## PDF editor

- src/pages/PDFEditor.tsx owns the workspace and history.
- src/components/editor/ contains the toolbar, page rail, properties and signature dialog.
- src/services/pdf/editorEngine.ts exports edits locally with pdf-lib. Whiteout and text replacement are visual overlays.
