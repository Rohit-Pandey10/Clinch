# PaperForge Architecture & Context Map

## App Overview
PaperForge is an in-browser personal PDF workstation running 100% client-side with WebAssembly and Web Workers (pdf-lib, pdfjs-dist, qpdf WASM, tesseract.js, docx, exceljs).

## Architecture & File Locations
- **Core Entry**:
  - `src/main.tsx`: App bootstrap & error handling
  - `src/App.tsx`: App routing, context providers, layout shell
  - `src/index.css`: Design system tokens, glass effects, animations
- **Layout & Shell**:
  - `src/components/layout/AppWindowLayout.tsx`: Native macOS window wrapper, titlebar with traffic lights, sidebar toggle, responsive container
  - `src/components/layout/Header.tsx`: macOS global menubar, tools dropdown, quick actions
  - `src/components/layout/Dock.tsx`: Floating macOS dock with minimized states & quick app launch
  - `src/components/spotlight/`: macOS Tahoe-style Spotlight search capsule and modal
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
- **Data & Types**:
  - `src/data/tools.ts`: Tool registry (21 tools across 4 categories: organize, convert, edit, optimize-secure)
  - `src/types/index.ts`: Data models for `ToolDefinition`, `UploadedFile`, `PDFPageInfo`

## Key Data Models & State Stores
- `ToolDefinition`: Tool metadata, routes, categories, icons, and status
- `UploadedFile`: File object, blob URLs, page count, and ArrayBuffer caches
- `WindowContext`: `isSidebarOpen`, `isMaximized`, `isMinimized`, `customTitle`, `toolbarActions`
