import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;

          if (id.includes('react-dom') || id.includes('react-router') || id.includes('/react/')) {
            return 'vendor-react';
          }
          if (id.includes('lucide-react')) {
            return 'vendor-ui';
          }
          if (id.includes('pdfjs-dist')) {
            return 'vendor-pdfjs';
          }
          if (id.includes('pdf-lib')) {
            return 'vendor-pdf-lib';
          }
          if (id.includes('xlsx')) {
            return 'vendor-excel';
          }
          if (id.includes('jszip')) {
            return 'vendor-archive';
          }
          if (id.includes('@ffmpeg') || id.includes('browser-image-compression') || id.includes('gif.js')) {
            return 'vendor-media';
          }
          if (id.includes('onnxruntime') || id.includes('@huggingface') || id.includes('tesseract')) {
            return 'vendor-ai';
          }
          if (id.includes('qrcode') || id.includes('jsbarcode')) {
            return 'vendor-codes';
          }
          if (id.includes('bcryptjs') || id.includes('crypto-js') || id.includes('jose')) {
            return 'vendor-crypto';
          }
          if (
            id.includes('marked') ||
            id.includes('dompurify') ||
            id.includes('js-beautify') ||
            id.includes('js-yaml') ||
            id.includes('sql-formatter')
          ) {
            return 'vendor-text';
          }

          return 'vendor-core';
        },
      },
    },
  },
});