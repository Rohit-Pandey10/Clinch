import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2022',
    modulePreload: {
      resolveDependencies(filename, deps) {
        return deps.filter(
          (dep) =>
            !dep.includes('vendor-pdflib') &&
            !dep.includes('vendor-pdfjs') &&
            !dep.includes('vendor-office') &&
            !dep.includes('vendor-tesseract') &&
            !dep.includes('fontManager')
        );
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('commonjsHelpers') || id.includes('tslib')) {
            return 'vendor-helpers';
          }
          if (id.includes('node_modules/pdfjs-dist')) {
            return 'vendor-pdfjs';
          }
          if (id.includes('node_modules/pdf-lib')) {
            return 'vendor-pdflib';
          }
          if (id.includes('node_modules/tesseract.js')) {
            return 'vendor-tesseract';
          }
          if (id.includes('node_modules/docx') || id.includes('node_modules/mammoth')) {
            return 'vendor-office';
          }
        },
      },
    },
  },
  optimizeDeps: {
    exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'],
    esbuildOptions: {
      target: 'es2022',
    },
  },
});
