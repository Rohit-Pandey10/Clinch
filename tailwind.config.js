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
        control: '8px',
        card: '10px',
        window: '12px',
        chip: '999px',
        full: '9999px',
        btn: '8px',
        mac: '12px',
        spotlight: '18px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '12px',
        'gutter-lg': '16px',
        'gutter-xl': '24px',
        'section': '32px',
        'page-margin': '20px',
        'menubar-height': '44px',
        'sidebar-width': '240px',
        'content-max': '760px',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Text"',
          '"Inter Variable"',
          'Inter',
          '"Segoe UI"',
          'Roboto',
          'system-ui',
          'sans-serif'
        ],
        headline: ['"Inter"', '-apple-system', 'sans-serif'],
        body: ['"Inter"', '-apple-system', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', '"Red Hat Mono"', 'monospace'],
      },
      fontSize: {
        // Stitch scale
        'headline-lg': ['28px', { lineHeight: '34px', letterSpacing: '-0.56px', fontWeight: '700' }],
        'headline-md': ['20px', { lineHeight: '26px', letterSpacing: '-0.2px', fontWeight: '600' }],
        'headline-sm': ['16px', { lineHeight: '22px', letterSpacing: '-0.1px', fontWeight: '600' }],
        'body-lg': ['16px', { lineHeight: '24px', letterSpacing: '0px', fontWeight: '400' }],
        'body-md': ['15px', { lineHeight: '22px', letterSpacing: '0px', fontWeight: '400' }],
        'caption': ['13px', { lineHeight: '18px', letterSpacing: '0px', fontWeight: '400' }],
        'label-lg': ['15px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '600' }],
        'label-md': ['13px', { lineHeight: '18px', letterSpacing: '0px', fontWeight: '500' }],
        'badge': ['12px', { lineHeight: '16px', letterSpacing: '0.12px', fontWeight: '600' }],
        'mono-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.24px', fontWeight: '500' }],

        // Rem-based scale
        xs: ['0.75rem', { lineHeight: '1' }],            // 12px: badges / chips
        sm: ['0.875rem', { lineHeight: '1.3' }],         // 14px: labels, sidebar items
        base: ['0.9375rem', { lineHeight: '1.55' }],     // 15px: body/helper desktop, UI control
        md: ['1rem', { lineHeight: '1.5' }],             // 16px: body/helper mobile
        lg: ['1.125rem', { lineHeight: '1.3' }],         // 18px: section heading h2
        xl: ['1.25rem', { lineHeight: '1.3' }],          // 20px: title
        '2xl': ['1.5rem', { lineHeight: '1.15' }],       // 24px
        '3xl': ['1.75rem', { lineHeight: '1.15' }],      // 28px
        '4xl': ['2rem', { lineHeight: '1.2' }],          // 32px
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(0, 0, 0, 0.04)',
        card: '0 2px 8px -2px rgba(0, 0, 0, 0.06), 0 1px 4px -1px rgba(0, 0, 0, 0.04)',
        elevated: '0 8px 24px -4px rgba(0, 0, 0, 0.12), 0 2px 6px -1px rgba(0, 0, 0, 0.05)',
      }
    },
  },
  plugins: [],
}
