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
    open: false,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    open: false,
  },
  build: isSingleFile
    ? {
        assetsInlineLimit: 100_000_000,
        cssCodeSplit: false,
      }
    : {
        sourcemap: false,
        chunkSizeWarningLimit: 700,
        rollupOptions: {
          output: {
            manualChunks(id) {
              if (id.includes('src/data/srd52/generated/spells.json')) return 'srd52-spells';
              if (id.includes('src/data/srd52/generated/monsters.json')) return 'srd52-monsters';
              if (id.includes('src/data/srd52/generated/magicItems.json')) return 'srd52-magic-items';
              return undefined;
            },
          },
        },
      },
});
