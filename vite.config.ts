import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The cloud preview reaches the dev server through a proxied hostname that
// changes per session. Allow those hosts explicitly (never a wildcard) plus
// localhost for local probes: PREVIEW_HOST can hold a comma-separated list.
const previewHosts = (process.env.PREVIEW_HOST || 'localhost')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean);
const allowedHosts = Array.from(new Set([...previewHosts, 'localhost', '127.0.0.1']));

// The card API and the Open Graph-friendly /c/<id> pages run in a local Worker
// (`npm run dev:api`). In production Freebuff Sites serves both from one origin.
const apiTarget = process.env.MM_API || 'http://127.0.0.1:8787';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts,
    proxy: {
      '/api': { target: apiTarget, changeOrigin: false },
      '/c': { target: apiTarget, changeOrigin: false },
      // The Worker's server-rendered /c/<id> HTML references the production
      // hashed bundle; serve it from the Worker during local checks too.
      '/assets': { target: apiTarget, changeOrigin: false },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts,
  },
});
