/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: '#FAFAF8',
          subtle: '#F4F4F0',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          hover: '#FDFCFA',
          muted: '#F7F7F5',
        },
        primary: {
          DEFAULT: '#202124',
          muted: '#3C4043',
        },
        secondary: {
          DEFAULT: '#575B60',
          light: '#70757A',
        },
        accent: {
          DEFAULT: '#E84B3C',
          hover: '#D33A2B',
          subtle: '#FFF0ED',
          border: '#FCDAD6',
        },
        border: {
          DEFAULT: '#EAE9E6',
          strong: '#D8D6D1',
        },
        success: {
          DEFAULT: '#27845B',
          subtle: '#E8F5EE',
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      borderRadius: {
        card: '12px',
        btn: '8px',
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(0, 0, 0, 0.03)',
        card: '0 2px 8px -2px rgba(0, 0, 0, 0.05), 0 1px 4px -1px rgba(0, 0, 0, 0.03)',
        elevated: '0 8px 24px -4px rgba(0, 0, 0, 0.08), 0 2px 6px -1px rgba(0, 0, 0, 0.03)',
      }
    },
  },
  plugins: [],
}

