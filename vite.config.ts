import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const isSingleFile = process.env.SINGLEFILE === 'true';

export default defineConfig({
  plugins: [react(), tailwindcss(), ...(isSingleFile ? [viteSingleFile()] : [])],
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
