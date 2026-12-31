import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const isSingleFile = process.env.SINGLEFILE === 'true';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), ...(isSingleFile ? [viteSingleFile()] : [])],
  server: {
    host: '127.0.0.1',
    port: 3000,
    strictPort: false,
    open: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    open: true,
  },
  build: isSingleFile
    ? {
        assetsInlineLimit: 100_000_000,
        cssCodeSplit: false,
      }
    : {
        sourcemap: false,
        chunkSizeWarningLimit: 700,
      },
});
