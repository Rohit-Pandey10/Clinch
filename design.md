# PaperForge Design System: macOS Sequoia & Tahoe Architecture

**PaperForge Visual Identity & Design System Specification**

---

## 1. Product Concept & Visual Identity

### What PaperForge Is
PaperForge is an authentic macOS-grade personal PDF workstation running 100% inside the browser. It executes client-side PDF manipulation, AES-256 encryption/decryption, OCR neural net extraction, and Office format conversions in browser WebAssembly and Web Workers with zero cloud uploads.

### Concept: macOS Sequoia / Tahoe Desktop Architecture
PaperForge translates the ergonomics, tactility, and visual language of macOS Sequoia and the emerging Tahoe design paradigm into a high-performance web experience:
- **Translucent Glass Materials**: Dual-mode liquid glass window frames (`mac-glass-window`), frosted source list sidebars (`mac-glass-sidebar`), floating search capsules (`liquid-glass-capsule`), and dynamic results panels (`liquid-glass-panel`).
- **Functional Window Management**: Real, interactive traffic lights (Red resets filters/state, Yellow minimizes window to the Dock with smooth scaling, Green toggles full-screen / maximized workspace). Window container scales proportionally at `calc(100dvh - 68px)` with zero body overflow on desktop.
- **macOS Global Menubar**: Authentic Sequoia/Tahoe menubar elevated to 44px height with Apple HIG ergonomic touch targets, application menu, File, Edit, Tools (grouped by category), Window, and Help menus, theme toggle, and live trust status.
- **Floating Inset Scrollbars**: Custom 9px scrollbars with 2px transparent inset padding (`background-clip: padding-box`) for an authentic macOS floating capsule thumb with zero track collisions.
- **Refined Hairline Border System**: Calibrated subtle translucent boundaries (`rgba(0,0,0,0.08)` light / `rgba(255,255,255,0.08)` dark) with inner specular highlights.
- **macOS Source List Sidebar**: Collapsible two-level category navigation displaying all 21 PDF tools with status indicators.
- **Liquid Glass Spotlight**: Floating 700px search capsule with inline ghost completion (2px kerning gap), fluid gliding selection pill, format cards, and quick actions (Finder, Web, Siri).
- **Interactive macOS Dock**: Glass floating dock with 3D squircle icons, tooltip labels, active indicator pips, and minimize/restore spring animations.

### Core Principles
**Authentic · Fluid · Origin-Isolated · Accessible**

---

## 2. Color System & Accessibility (WCAG AA Compliance)

All color tokens are calibrated to satisfy WCAG 2.1 Level AA contrast requirements (minimum 4.5:1 for standard text, 3:1 for large text/graphical elements).

### Light Mode (macOS Sequoia Light Glass)
| Token | Value | Role | WCAG Contrast on White |
| :--- | :--- | :--- | :--- |
| `--page-bg` | `#E8ECF2` | Dynamic desktop wallpaper background | N/A |
| `--surface` / `--mac-window-bg` | `#FFFFFF` | Window plate surface | N/A |
| `--surface-raised` | `#F4F1EA` | Elevated tool trays and cards | N/A |
| `--mac-sidebar-bg` | `rgba(246, 246, 249, 0.6)` | Translucent Source List sidebar | N/A |
| `--mac-text-primary` / `--text` | `#121316` | Primary window text & headings | 16.5:1 |
| `--mac-text-secondary` / `--text-muted`| `#5A606E` | Secondary body text & descriptions | 6.5:1 |
| `--mac-text-tertiary` / `--text-subtle` | `#59606D` | Badges, labels, and metadata | 6.4:1 |
| `--mac-accent` / `--primary` | `#0058C6` | macOS System Accent Blue | 6.35:1 |
| `--mac-accent-hover` | `#004FB8` | Accent hover state | 7.5:1 |
| `--success` | `#15803D` | Device-isolated verification | 5.2:1 |
| `--warning` | `#B45309` | Caution / password notices | 5.1:1 |
| `--danger` | `#DC2626` | Destructive action red | 4.8:1 |

### Dark Mode (macOS Sequoia Dark Obsidian)
| Token | Value | Role | WCAG Contrast on Dark Surface |
| :--- | :--- | :--- | :--- |
| `--page-bg` | `#12131A` | Deep night sky desktop background | N/A |
| `--surface` / `--mac-window-bg` | `#1E1E1E` | Window plate surface | N/A |
| `--surface-raised` | `#1C212D` | Elevated tool panels | N/A |
| `--mac-sidebar-bg` | `rgba(30, 30, 32, 0.6)` | Translucent Source List sidebar | N/A |
| `--mac-text-primary` / `--text` | `#F2F4F8` | Primary window text & headings | 15.8:1 |
| `--mac-text-secondary` / `--text-muted`| `#939EB0` | Secondary body text & descriptions | 7.2:1 |
| `--mac-text-tertiary` / `--text-subtle` | `#9BA6B8` | Badges, labels, and metadata | 7.6:1 |
| `--mac-accent` / `--primary` | `#0A84FF` | macOS System Accent Blue (Dark) | 5.8:1 |
| `--mac-accent-hover` | `#3395FF` | Accent hover state | 7.1:1 |
| `--success` | `#34D399` | Device-isolated verification | 8.2:1 |
| `--warning` | `#FBBF24` | Caution / password notices | 7.9:1 |
| `--danger` | `#F87171` | Warning red | 6.4:1 |

---

## 3. Typography Hierarchy

Self-hosted variable fonts guarantee zero network requests during typography rendering:
- **Display & Window Headings**: `-apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif`
- **Body & Controls**: `-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif`
- **Code, Metrics & Keycaps**: `ui-monospace, "SF Mono", Menlo, Consolas, monospace`

| Hierarchy | Font | Size / Leading | Weight | Tracking | Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **H1** | SF Pro Display | `22px / 28px` | `600` | `-0.015em` | Window Title & Main Page Header |
| **H2** | SF Pro Display | `18px / 24px` | `600` | `-0.01em` | Tool Workspace Headers |
| **H3** | SF Pro Text | `15px / 20px` | `600` | `0` | Section & Card Headers |
| **Spotlight Input** | SF Pro Display | `21px / 21px` | `400` | `-0.015em` | Search Input & Ghost Chip |
| **Body** | SF Pro Text | `13px / 18px` | `400` | `0` | General UI descriptions |
| **Captions & Labels** | SF Pro Text | `11px / 14px` | `500` | `+0.01em` | Category badges & subheadings |
| **Keycaps / Monospace** | SF Mono | `11px / 14px` | `500` | `+0.04em` | `⌘K`, `↵`, file sizes, byte counters |

---

## 4. Component Architecture

### 1. Functional Window Titlebar & Toolbar
- **Traffic Light Controls**:
  - `Red (#FF5F56)`: Resets search query and category filters to default state.
  - `Yellow (#FFBD2E)`: Minimizes the active window down to the macOS Dock.
  - `Green (#27C93F)`: Toggles maximized / fullscreen viewport mode.
- **Navigation Chevrons**: Native history Back/Forward triggers.
- **Window Title**: Semantic `<h1>` identifying "PaperForge Studio".
- **Security Seal**: Status pill with ShieldCheck indicating origin-isolated local execution.

### 2. macOS Source List Sidebar
- Groups all 21 PDF tools into 5 canonical categories: *Organize, Convert, Edit, Optimize, Advanced*.
- Live selection state with rounded control pill highlight.
- Responsive slide-over drawer on mobile devices (`< 768px`).

### 3. Tahoe Liquid Glass Spotlight
- **Search Capsule**: Floating capsule with 9999px border-radius, background blur filter, search icon, clear button, and keycap shortcut indicator.
- **Inline Ghost Completion**: Accurately measures the typed character width with hidden span and positions the completion pill with an exact 2px visual gap.
- **Selection Glider**: Fluid translation glider pill tracking arrow key navigation (`translateY`).
- **Accessibility & ARIA**:
  - Combobox with `role="combobox"`, `aria-autocomplete="list"`, `aria-controls="liquid-spotlight-results"`.
  - `aria-activedescendant` is populated **only while the panel is open**, preventing orphaned descendant warnings.

### 4. Interactive macOS Dock
- Fixed bottom center with rounded glass container (`backdrop-blur-md`).
- Quick-launch squircle icons for popular tools: *Compress, Merge, Split, Convert, Protect*.
- Dot pips indicating open tools; clicking restored minimized window.

### 5. Route-Level Error Boundary
- Sandboxed error boundary wrapping each route workspace.
- In the event of an unrecoverable worker or file decode error, the top Menubar and bottom Dock remain fully responsive and functional, allowing seamless switching to other tools without a browser refresh.
