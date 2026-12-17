// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://holo-card-vert.vercel.app',
  vite: {
    // three.js weighs about 700 kB minified. It ships in its own chunk, loaded on demand.
    build: { chunkSizeWarningLimit: 900 },
  },
});
