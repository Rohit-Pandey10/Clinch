/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Semantic Surfaces & Canvas (Stitch Design System)
        'bg-canvas': 'var(--bg-canvas)',
        'bg-window': 'var(--bg-window)',
        'bg-sidebar': 'var(--bg-sidebar)',
        'bg-card': 'var(--bg-card)',
        'bg-surface': 'var(--bg-surface)',
        'bg-surface-raised': 'var(--bg-surface-raised)',
        'bg-hover': 'var(--bg-hover)',
        'bg-inset': 'var(--bg-inset)',
        'bg-overlay': 'var(--bg-overlay)',

        // Text & Foreground
        'text-1': 'var(--text-1)',
        'text-2': 'var(--text-2)',
        'text-3': 'var(--text-3)',

        // Borders
        border: {
          DEFAULT: 'var(--border)',
          subtle: 'var(--border-subtle)',
          strong: 'var(--border-strong)',
        },

        // Primary Accent
        primary: {
          DEFAULT: 'var(--primary)',
          fg: 'var(--primary-fg)',
          hover: 'var(--primary-hover)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          fill: 'var(--accent-fill)',
          text: 'var(--accent-text)',
          tint: 'var(--accent-tint)',
        },

        // Category Tokens
        'cat-organize': 'var(--cat-organize)',
        'cat-organize-bg': 'var(--cat-organize-bg)',
        'cat-convert': 'var(--cat-convert)',
        'cat-convert-bg': 'var(--cat-convert-bg)',
        'cat-edit': 'var(--cat-edit)',
        'cat-edit-bg': 'var(--cat-edit-bg)',
        'cat-optimize': 'var(--cat-optimize)',
        'cat-optimize-bg': 'var(--cat-optimize-bg)',

        // Semantic Feedback Pairs
        success: {
          DEFAULT: 'var(--success)',
          fg: 'var(--success-fg)',
          bg: 'var(--success-bg)',
          tint: 'var(--success-tint)',
          text: 'var(--success-text)',
        },
        warning: {
          DEFAULT: 'var(--warning)',
          fg: 'var(--warning-fg)',
          bg: 'var(--warning-bg)',
          tint: 'var(--warning-tint)',
          text: 'var(--warning-text)',
        },
        danger: {
          DEFAULT: 'var(--danger)',
          fg: 'var(--danger-fg)',
          bg: 'var(--danger-bg)',
          tint: 'var(--danger-tint)',
          text: 'var(--danger-text)',
        },

        // Segmented Control
        seg: {
          bg: 'var(--seg-bg)',
          thumb: 'var(--seg-thumb)',
          border: 'var(--seg-border)',
          'label-selected': 'var(--seg-label-selected)',
          'label-unselected': 'var(--seg-label-unselected)',
        },

        // Mobile Stitch Category Tiles
        'tile-red': 'var(--tile-red)',
        'tile-red-fg': 'var(--tile-red-fg)',
        'tile-green': 'var(--tile-green)',
        'tile-green-fg': 'var(--tile-green-fg)',
        'tile-blue': 'var(--tile-blue)',
        'tile-blue-fg': 'var(--tile-blue-fg)',
        'tile-orange': 'var(--tile-orange)',
        'tile-orange-fg': 'var(--tile-orange-fg)',

        // Warm Archival Paper & Carbon Semantic Classes
        'light-background': '#F5F2EB',
        'light-on-background': '#181715',
        'light-surface': '#FCFAF6',
        'light-surface-raised': '#EDE9E0',
        'light-on-surface': '#181715',
        'light-sidebar': '#EFECE4',
        'light-on-sidebar': '#181715',
        'light-card': '#FFFFFF',
        'light-on-card': '#181715',
        'light-hover': '#E7E2D7',
        'light-on-hover': '#181715',
        'light-outline': '#E2DDD2',
        'light-outline-strong': '#857E72',
        'light-text-1': '#181715',
        'light-text-2': '#504C45',
        'light-text-3': '#686259',
        'light-on-surface-variant': '#504C45',
        'light-on-surface-subtle': '#686259',
        'light-primary': '#B8341A',
        'light-primary-hover': '#9E2B14',
        'light-primary-soft': '#F7E5E0',
        'light-on-primary': '#FFFFFF',
        'light-accent-text': '#A82E16',
        'light-success': '#176E40',
        'light-success-soft': '#DFF2E7',
        'light-on-success-soft': '#176E40',
        'light-on-success': '#FFFFFF',
        'light-warning': '#FDF1D3',
        'light-on-warning': '#7D4E00',
        'light-danger': '#A62117',
        'light-on-danger': '#FFFFFF',
        'dark-background': '#0D0C0B',
        'dark-on-background': '#F4F1EA',
        'dark-surface': '#141312',
        'dark-surface-raised': '#1E1D1A',
        'dark-on-surface': '#F4F1EA',
        'dark-sidebar': '#100F0E',
        'dark-on-sidebar': '#F4F1EA',
        'dark-card': '#1B1A18',
        'dark-on-card': '#F4F1EA',
        'dark-hover': '#24221F',
        'dark-on-hover': '#F4F1EA',
        'dark-outline': '#2A2824',
        'dark-outline-strong': '#6E6960',
        'dark-text-1': '#F4F1EA',
        'dark-text-2': '#ABA59B',
        'dark-text-3': '#918B81',
        'dark-on-surface-variant': '#ABA59B',
        'dark-on-surface-subtle': '#918B81',
        'dark-primary': '#E05334',
        'dark-primary-hover': '#EA6A4E',
        'dark-primary-soft': '#2F1A15',
        'dark-on-primary': '#141312',
        'dark-on-primary-soft': '#F27D63',
        'dark-accent-text': '#F27D63',
        'dark-success': '#42CF88',
        'dark-success-soft': '#12291E',
        'dark-on-success-soft': '#42CF88',
        'dark-on-success': '#0D0C0B',
        'dark-warning': '#2B2210',
        'dark-on-warning': '#F4BE58',
        'dark-danger': '#F87A72',
        'dark-on-danger': '#0D0C0B',

        // Category Variants
        'cat-organize-dark': '#7EA6FF',
        'cat-organize-dark-bg': '#1F2638',
        'cat-convert-dark': '#45D1BE',
        'cat-convert-dark-bg': '#182E2D',
        'cat-edit-dark': '#F0AE43',
        'cat-edit-dark-bg': '#322618',
        'cat-optimize-dark': '#B296FA',
        'cat-optimize-dark-bg': '#262036',
        'cat-organize-light': '#2452B8',
        'cat-organize-light-bg': '#E3EAF8',
        'cat-convert-light': '#0F6E61',
        'cat-convert-light-bg': '#DCEEEB',
        'cat-edit-light': '#9A5408',
        'cat-edit-light-bg': '#F5E8D6',
        'cat-optimize-light': '#5F3DC4',
        'cat-optimize-light-bg': '#EBE4F9',

        // Compatibility Aliases mapped directly to CSS variables
        mac: {
          accent: 'var(--accent)',
          'accent-text': 'var(--accent-text)',
          'accent-subtle': 'var(--accent-tint)',
          window: 'var(--bg-window)',
          sidebar: 'var(--bg-sidebar)',
          spotlight: 'var(--bg-card)',
          text: 'var(--text-1)',
          secondary: 'var(--text-2)',
          tertiary: 'var(--text-3)',
          separator: 'var(--border)',
          'separator-strong': 'var(--border-strong)',
          control: 'var(--bg-inset)',
          'control-hover': 'var(--bg-hover)',
          border: 'var(--border)',
        },
        surface: {
          DEFAULT: 'var(--bg-card)',
          hover: 'var(--bg-hover)',
          raised: 'var(--bg-surface-raised)',
          muted: 'var(--bg-inset)',
        },
        bg: {
          DEFAULT: 'var(--bg-window)',
          subtle: 'var(--bg-inset)',
          window: 'var(--bg-window)',
          sidebar: 'var(--bg-sidebar)',
          card: 'var(--bg-card)',
          inset: 'var(--bg-inset)',
        },
        text: {
          DEFAULT: 'var(--text-1)',
          main: 'var(--text-1)',
          1: 'var(--text-1)',
          2: 'var(--text-2)',
          3: 'var(--text-3)',
          muted: 'var(--text-2)',
          subtle: 'var(--text-3)',
        },
      },
      borderRadius: {
        control: '6px',
        card: '8px',
        window: '10px',
        chip: '999px',
        full: '9999px',
        btn: '6px',
        mac: '10px',
        spotlight: '12px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '12px',
        'gutter-lg': '16px',
        'gutter-xl': '24px',
        'section': '32px',
        'page-margin': '20px',
        'menubar-height': '48px',
        'sidebar-width': '240px',
        'content-max': '960px',
      },
      fontFamily: {
        sans: [
          '"Inter Variable"',
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'system-ui',
          'sans-serif'
        ],
        display: ['"Space Grotesk"', '"Inter Variable"', 'system-ui', 'sans-serif'],
        headline: ['"Space Grotesk"', '"Inter Variable"', 'system-ui', 'sans-serif'],
        body: ['"Inter Variable"', 'Inter', '-apple-system', 'system-ui', 'sans-serif'],
        caption: ['"Inter Variable"', 'Inter', '-apple-system', 'system-ui', 'sans-serif'],
        label: ['"Inter Variable"', 'Inter', '-apple-system', 'system-ui', 'sans-serif'],
        badge: ['"Red Hat Mono"', 'ui-monospace', 'monospace'],
        mono: ['"Red Hat Mono"', '"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      fontSize: {
        // Unified Editorial + Technical Toolcraft scale
        // Micro (12px): badges, keycaps, chips only
        'badge': ['0.75rem', { lineHeight: '1.3', letterSpacing: '0.02em', fontWeight: '500' }],
        'label-sm': ['0.75rem', { lineHeight: '1.3', letterSpacing: '0.01em', fontWeight: '500' }],
        'mono-sm': ['0.75rem', { lineHeight: '1.3', letterSpacing: '0.02em', fontWeight: '500' }],

        // Meta (13px): helper text, small labels, mono metadata
        xs: ['0.8125rem', { lineHeight: '1.4' }],

        // UI (14px): nav, sidebar, captions, tables, secondary controls
        sm: ['0.875rem', { lineHeight: '1.45' }],
        'caption': ['0.875rem', { lineHeight: '1.45', letterSpacing: '0px', fontWeight: '400' }],
        'label-md': ['0.875rem', { lineHeight: '1.35', letterSpacing: '0px', fontWeight: '500' }],
        'label-lg': ['0.875rem', { lineHeight: '1.35', letterSpacing: '-0.005em', fontWeight: '600' }],
        'body-sm': ['0.875rem', { lineHeight: '1.5', letterSpacing: '0px', fontWeight: '400' }],

        // Body (15px): primary body text, inputs, buttons
        base: ['0.9375rem', { lineHeight: '1.5' }],
        'body-md': ['0.9375rem', { lineHeight: '1.5', letterSpacing: '0px', fontWeight: '400' }],

        // Lead / Subhead (16px)
        md: ['1rem', { lineHeight: '1.5' }],
        'body-lg': ['1rem', { lineHeight: '1.55', letterSpacing: '0px', fontWeight: '400' }],
        'headline-sm': ['1rem', { lineHeight: '1.3', letterSpacing: '-0.015em', fontWeight: '600' }],

        // Section / Card / Page Headings
        lg: ['1.125rem', { lineHeight: '1.3' }],              // 18px
        xl: ['1.25rem', { lineHeight: '1.25' }],              // 20px
        'headline-md': ['1.25rem', { lineHeight: '1.25', letterSpacing: '-0.02em', fontWeight: '600' }],
        '2xl': ['1.5rem', { lineHeight: '1.2' }],             // 24px
        '3xl': ['1.75rem', { lineHeight: '1.15' }],           // 28px
        'headline-lg': ['1.75rem', { lineHeight: '1.12', letterSpacing: '-0.025em', fontWeight: '700' }],
        'display-lg': ['1.75rem', { lineHeight: '1.12', letterSpacing: '-0.025em', fontWeight: '700' }],
        '4xl': ['2rem', { lineHeight: '1.1' }],               // 32px
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(0, 0, 0, 0.04)',
        card: '0 2px 8px -2px rgba(0, 0, 0, 0.06), 0 1px 4px -1px rgba(0, 0, 0, 0.04)',
        elevated: '0 8px 24px -4px rgba(0, 0, 0, 0.12), 0 2px 6px -1px rgba(0, 0, 0, 0.05)',
      },
      transitionDuration: {
        'state-change': '100ms',
        'pill-glide': '180ms',
        'surface-enter': '240ms',
        'surface-exit': '150ms',
        'window-minimize': '320ms',
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'pill-glide': 'cubic-bezier(0.2, 0.8, 0.2, 1)',
        'surface-enter': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'surface-exit': 'cubic-bezier(0.4, 0, 1, 1)',
        'window-minimize': 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
}
