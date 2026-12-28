import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// `--mode demo` makes a copy that runs without a server and keeps its data in the browser.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'demo' ? './' : '/',
  define: { __DEMO__: JSON.stringify(mode === 'demo') },
  build: { outDir: mode === 'demo' ? 'dist-demo' : 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
  server: { port: 5173, proxy: { '/v1': 'http://localhost:8080' } },
}));
