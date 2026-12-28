import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Two builds from the same source:
//   vite build               the app people run themselves: the website, with projects and the editor
//   vite build --mode site   the public website: home, documentation, components, legal pages
// `--mode embed` is the website for use inside another page.
export default defineConfig(({ mode }) => {
  const embed = mode === 'embed', site = embed || mode === 'site';
  return {
    plugins: [react()],
    base: embed ? './' : '/',
    define: { __SITE__: JSON.stringify(site), __EMBED__: JSON.stringify(embed) },
    build: { outDir: embed ? 'dist-embed' : site ? 'dist-site' : 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
    server: site ? { port: 5174 } : { port: 5173, proxy: { '/v1': 'http://localhost:8080' } },
  };
});
