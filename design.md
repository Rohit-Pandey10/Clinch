# Design System: The Archival Document Forge

**PaperForge Visual Identity & Design System Specification**

---

## 1. Product Analysis & Creative Direction

### What PaperForge Is
PaperForge is a 100% client-side, origin-isolated personal PDF suite. It processes PDF manipulation, encryption, OCR, and document conversions directly in browser RAM via WebAssembly and Web Workers. Not a single byte ever touches a remote server.

### Concept: The Archival Document Forge
A studio-grade, tactile document workbench. Inspired by Swiss architectural drafting tables, archival print houses, and precision mechanical instruments:
- **Warm Archival Drafting Paper** in light mode (`#FAF9F5`), paired with rich printer ink (`#121316`) and terracotta forge stamp accents (`#E14924`).
- **Obsidian Architectural Slate** in dark mode (`#0C0E12`), paired with titanium white (`#F2F4F8`) and signal phosphor vermilion (`#FF5533`).
- **Signature Move**: The *Archival Precision Grid & Sheet Framing*. Rather than blurry glassmorphic gradient blobs and fake macOS desktop chrome with disabled traffic lights, every workspace canvas is structured with crisp 1px drafting lines, hairline micro-borders, subtle geometric corner registration marks (`+`), and monospaced engineering metadata (`100% RAM`, `ISO-32000`, `AES-256`).

### Three Personality Words
**Architectural · Tactile · Uncompromising**

### Anti-Goals (Deliberately Rejected)
1. **No Purple/Pink Gradient Blobs**: Rejected the generic AI landing-page radial gradient wallpaper.
2. **No Fake OS Window Simulator**: Eliminated faux macOS traffic light buttons with dead/disabled minimize/zoom dots. Replaced with purposeful drafting tool navigation.
3. **No Blurry Glassmorphism Overkill**: Replaced muddy 36px frosted blur with crisp, high-contrast tonal surfaces that guarantee readable typography and distinct spatial layering.
4. **No Generic Squircle App Clones**: Transformed the home tool launcher into a structured architectural instrument catalog with category stamps and technical indicators.

---

## 2. Color System & Design Tokens

### Light Mode (Warm Archival Paper & Printer's Ink)
| Token | Value | Role |
| :--- | :--- | :--- |
| `--page-bg` / `--bg` | `#FAF9F5` | Warm drafting paper canvas with 32px hairline grid |
| `--surface` | `#FFFFFF` | Crisp archival document sheet |
| `--surface-raised` | `#F3EFE6` | Elevated tool trays and cards |
| `--surface-muted` | `#EFECE4` | Subtle recessed wells and inputs |
| `--text` | `#121316` | Deep printer's ink black |
| `--text-muted` | `#5E6472` | Graphite drafting notes |
| `--text-subtle` | `#8B92A2` | Hairline drafting labels and timestamps |
| `--border` | `#E4DFD5` | Drafting ruler hairline border |
| `--border-strong` | `#CDC7BA` | Structural card edge |
| `--brand` / `--primary` | `#E14924` | Forge terracotta stamp |
| `--accent` | `#1D58D8` | Drafting blueprint blue |
| `--success` | `#15803D` | Verification emerald |
| `--warning` | `#B45309` | Caution amber |
| `--danger` | `#DC2626` | Destructive action red |

### Dark Mode (Obsidian Precision Slate & Phosphor Vermilion)
| Token | Value | Role |
| :--- | :--- | :--- |
| `--page-bg` / `--bg` | `#0C0E12` | Deep matte obsidian canvas with 32px drafting grid |
| `--surface` | `#141720` | Slate plate workspace |
| `--surface-raised` | `#1B212D` | Milled titanium tool panels |
| `--surface-muted` | `#1E2533` | Recessed input containers |
| `--text` | `#F2F4F8` | Titanium white headline text |
| `--text-muted` | `#939EB0` | Cool steel secondary text |
| `--text-subtle` | `#667285` | Deep graphite metadata |
| `--border` | `#232B3A` | Hairline precision guide |
| `--border-strong` | `#354156` | Active selection border |
| `--brand` / `--primary` | `#FF5533` | Signal phosphor vermilion |
| `--accent` | `#38BDF8` | Cyan blueprint indicator |
| `--success` | `#34D399` | Local-engine verified green |
| `--warning` | `#FBBF24` | Alert amber |
| `--danger` | `#F87171` | Warning red |

---

## 3. Typography Hierarchy

Fonts are 100% self-hosted and origin-isolated (`@fontsource/space-grotesk` and `@fontsource/jetbrains-mono`), ensuring zero runtime network requests for maximum security and privacy.

| Role | Font Family | Size / Leading | Weight | Letter-spacing | Use Case |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display** | `Space Grotesk` | `32px / 1.15` | `700` | `-0.025em` | Home studio header |
| **H1** | `Space Grotesk` | `24px / 1.2` | `600` | `-0.02em` | Tool primary titles |
| **H2 / H3** | `Space Grotesk` | `18px / 1.3` | `600` | `-0.015em` | Section headers |
| **Tool Names** | `Space Grotesk` | `13px / 1.25` | `600` | `-0.01em` | Tool catalog cards |
| **Body** | `sans-serif` | `14px / 1.5` | `400` | `0` | Descriptions and body text |
| **Caption** | `sans-serif` | `12px / 1.4` | `500` | `0.01em` | Subtitles, chips |
| **Technical Mono** | `JetBrains Mono` | `11px / 1.4` | `500` | `0.04em` | File size, page counts, `⌘K`, cipher tags |

---

## 4. Architectural Component Guidelines

### Studio Navigation Header
- Height: `h-11 sm:h-12`
- Architecture: Left brand mark with geometric PaperForge emblem, live status indicator (`● 100% On-Device · Zero Telemetry`), quick tool switcher dropdown, keyboard trigger badge (`⌘K`), and high-craft theme switch.
- Elevation: Clean hairline border bottom (`border-b border-border`) with subtle blur backdrop.

### Home Studio Grid
- **Hero Staging**: Concise, architectural header stating PaperForge's on-device studio capabilities.
- **Precision Search Capsule**: Retains all Spotlight interactive capabilities and ghost auto-completion, framed with crisp tactile borders and monospaced shortcuts.
- **Category Filter Tabs**: Crisp segmented bar with active tactile fill (`bg-white dark:bg-white/10 shadow-xs`).
- **Tool Cards**: Solid sheet cards with 1px border, category-coded color accent bar, clean SVG tool icon, bold Space Grotesk title, and responsive hover lift.

### Tool Canvas (`ToolLayout.tsx`)
- Eliminates fake macOS traffic lights.
- Features a real document workbench header: Back navigation button, breadcrumb to Tool Catalog, document status indicator, and security seal (`AES-256 / 100% Client-Side`).
- Content area framed like an architectural drawing pad with clean gutters and precise spacing.

---

## 5. Accessibility & Performance Verification
- All interactive elements maintain visible keyboard focus rings (`focus-visible:ring-2 focus-visible:ring-primary`).
- Contrast ratios verified: `> 7:1` for primary text, `> 4.5:1` for secondary text.
- Origin isolation: 0 external requests leave the origin during all operations.
- Zero CLS (< 0.02) across all dynamic routes and skeleton loaders.
