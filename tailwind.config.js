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
        mac: {
          accent: 'var(--mac-accent)',
          'accent-hover': 'var(--mac-accent-hover)',
          'accent-subtle': 'var(--mac-accent-subtle)',
          window: 'var(--mac-window-bg)',
          sidebar: 'var(--mac-sidebar-bg)',
          spotlight: 'var(--mac-spotlight-bg)',
          text: 'var(--mac-text-primary)',
          secondary: 'var(--mac-text-secondary)',
          tertiary: 'var(--mac-text-tertiary)',
          separator: 'var(--mac-separator)',
          'separator-strong': 'var(--mac-separator-strong)',
          control: 'var(--mac-control-bg)',
          'control-hover': 'var(--mac-control-bg-hover)',
          border: 'var(--mac-control-border)',
        },
        seg: {
          bg: 'var(--seg-bg)',
          thumb: 'var(--seg-thumb)',
          'label-selected': 'var(--seg-label-selected)',
          'label-unselected': 'var(--seg-label-unselected)',
          border: 'var(--seg-border)',
        },
        bg: {
          DEFAULT: 'var(--bg)',
          subtle: 'var(--surface-muted)',
        },
        surface: {
          DEFAULT: 'var(--surface)',
          hover: 'var(--surface-muted)',
          raised: 'var(--surface-raised)',
          muted: 'var(--surface-muted)',
        },
        primary: {
          DEFAULT: 'var(--primary)',
          hover: 'var(--primary-hover)',
          soft: 'var(--primary-soft)',
          muted: 'var(--text-muted)',
        },
        text: {
          DEFAULT: 'var(--text)',
          main: 'var(--text)',
          muted: 'var(--text-muted)',
          subtle: 'var(--text-subtle)',
        },
        secondary: {
          DEFAULT: 'var(--text-muted)',
          light: 'var(--text-subtle)',
        },
        border: {
          DEFAULT: 'var(--border)',
          strong: 'var(--border-strong)',
        },
        success: {
          DEFAULT: 'var(--success)',
          subtle: 'var(--primary-soft)',
        },
        warning: {
          DEFAULT: 'var(--warning)',
        },
        danger: {
          DEFAULT: 'var(--danger)',
        },
        accent: {
          DEFAULT: 'var(--mac-accent)',
          hover: 'var(--mac-accent-hover)',
          subtle: 'var(--mac-accent-subtle)',
          border: 'var(--mac-control-border)',
        },
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'system-ui',
          'sans-serif'
        ],
        display: ['"Space Grotesk"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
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
