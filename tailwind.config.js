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
        // Stitch Obsidian & Paper Tokens
        'bg-canvas': 'var(--bg-canvas)',
        'bg-sidebar': 'var(--bg-sidebar)',
        'bg-surface': 'var(--bg-surface)',
        'bg-inset': 'var(--bg-inset)',
        'bg-raised': 'var(--bg-raised)',
        'border-subtle': 'var(--border-subtle)',
        'border-strong': 'var(--border-strong)',
        'btn-primary-bg': 'var(--btn-primary-bg)',
        'btn-primary-fg': 'var(--btn-primary-fg)',
        'success-fg': 'var(--success-fg)',
        'success-bg': 'var(--success-bg)',
        'warning-fg': 'var(--warning-fg)',
        'warning-bg': 'var(--warning-bg)',
        'danger-fg': 'var(--danger-fg)',
        'danger-bg': 'var(--danger-bg)',

        // Precise Color Tokens (Section 3)
        'bg-window': 'var(--bg-window)',
        'bg-sidebar': 'var(--bg-sidebar)',
        'bg-card': 'var(--bg-card)',
        'bg-inset': 'var(--bg-inset)',
        'text-1': 'var(--text-1)',
        'text-2': 'var(--text-2)',
        'text-3': 'var(--text-3)',
        'border-default': 'var(--border)',
        'border-strong': 'var(--border-strong)',
        'accent-fill': 'var(--accent)',
        'accent-text': 'var(--accent-text)',
        'success-text': 'var(--success-text)',
        'warning-text': 'var(--warning-text)',
        'warning-bg': 'var(--warning-bg)',
        'danger-text': 'var(--danger-text)',
        'danger-bg': 'var(--danger-bg)',

        // Standard Tailwind aliases mapped to exact semantic tokens
        mac: {
          accent: 'var(--accent)',
          'accent-hover': '#0066D6',
          'accent-subtle': 'rgba(0, 113, 227, 0.12)',
          'accent-text': 'var(--accent-text)',
          window: 'var(--bg-window)',
          sidebar: 'var(--bg-sidebar)',
          spotlight: 'var(--bg-card)',
          text: 'var(--text-1)',
          secondary: 'var(--text-2)',
          tertiary: 'var(--text-3)',
          separator: 'var(--border)',
          'separator-strong': 'var(--border-strong)',
          control: 'var(--bg-inset)',
          'control-hover': 'rgba(0, 0, 0, 0.08)',
          border: 'var(--border)',
        },
        seg: {
          bg: 'var(--seg-bg)',
          thumb: 'var(--seg-thumb)',
          'label-selected': 'var(--text-1)',
          'label-unselected': 'var(--text-2)',
          border: 'var(--seg-border)',
        },
        bg: {
          DEFAULT: 'var(--bg-window)',
          subtle: 'var(--bg-inset)',
          window: 'var(--bg-window)',
          sidebar: 'var(--bg-sidebar)',
          card: 'var(--bg-card)',
          inset: 'var(--bg-inset)',
        },
        surface: {
          DEFAULT: 'var(--bg-card)',
          hover: 'var(--bg-inset)',
          raised: 'var(--bg-card)',
          muted: 'var(--bg-inset)',
        },
        primary: {
          DEFAULT: 'var(--accent)',
          hover: '#0066D6',
          soft: 'rgba(0, 113, 227, 0.12)',
          muted: 'var(--text-2)',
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
        secondary: {
          DEFAULT: 'var(--text-2)',
          light: 'var(--text-3)',
        },
        border: {
          DEFAULT: 'var(--border)',
          strong: 'var(--border-strong)',
        },
        success: {
          DEFAULT: 'var(--success-text)',
          text: 'var(--success-text)',
          subtle: 'rgba(29, 127, 62, 0.12)',
        },
        warning: {
          DEFAULT: 'var(--warning-text)',
          text: 'var(--warning-text)',
          bg: 'var(--warning-bg)',
        },
        danger: {
          DEFAULT: 'var(--danger-text)',
          text: 'var(--danger-text)',
          bg: 'var(--danger-bg)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          hover: '#0066D6',
          subtle: 'rgba(0, 113, 227, 0.12)',
          border: 'var(--border-strong)',
          text: 'var(--accent-text)',
        },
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
        display: ['"Space Grotesk"', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      fontSize: {
        xs: ['0.75rem', { lineHeight: '1' }],            // 12px: badges / chips ONLY
        caption: ['0.8125rem', { lineHeight: '1.4' }],   // 13px: meta, captions, menubar
        sm: ['0.875rem', { lineHeight: '1.3' }],         // 14px: labels, sidebar items
        base: ['0.9375rem', { lineHeight: '1.55' }],     // 15px: body/helper desktop, UI control
        md: ['1rem', { lineHeight: '1.5' }],             // 16px: body/helper mobile, lead
        lg: ['1.125rem', { lineHeight: '1.3' }],         // 18px: section heading h2
        xl: ['1.25rem', { lineHeight: '1.3' }],          // 20px: dropzone title, search desktop, processing title
        'result-title': ['1.375rem', { lineHeight: '1.2' }], // 22px: result title
        '2xl': ['1.5rem', { lineHeight: '1.15' }],       // 24px: mobile page title h1
        '3xl': ['1.75rem', { lineHeight: '1.15' }],       // 28px: desktop page title h1
        '4xl': ['2rem', { lineHeight: '1.2' }],          // 32px: reading page title h1
      },
      borderRadius: {
        mac: '12px',
        spotlight: '18px',
        control: '7px',
        card: '14px',
        btn: '8px',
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
