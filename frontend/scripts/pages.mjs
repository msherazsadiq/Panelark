// After the website is built: makes one file per page, so every address works on plain web hosting and search engines see its title.
// SITE_URL, for example https://panelark.com, adds a sitemap and pictures for shared links.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPONENTS } from '@panelark/format';

const here = (p) => fileURLToPath(new URL(p, import.meta.url)), out = here('../dist-site'), shell = readFileSync(join(out, 'index.html'), 'utf8'), site = (process.env.SITE_URL ?? '').replace(/\/+$/, '');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'), plain = (s) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '').trim();
const pages = [{ path: '/', title: 'Panelark: change your app without a new release', about: 'Free, open source server-driven UI for Android and iPhone. Design screens on a canvas, connect them with arrows and publish them to the app people already have.' }, { path: '/downloads', title: 'Downloads', about: 'Get Panelark, the demo app and the library for Compose.' }, { path: '/components', title: 'Components', about: 'Twenty native components and ready-made parts, live. Try them and copy them into the editor.' }];
for (const [dir, at] of [['docs', '/docs/'], ['company', '/']]) for (const f of readdirSync(here(`../src/${dir}`)).filter((f) => f.endsWith('.md'))) {
  const text = readFileSync(here(`../src/${dir}/${f}`), 'utf8'), title = /^# (.+)/.exec(text)[1], about = text.split('\n').slice(1).find((l) => l.trim() && !/^[|#:<`-]/.test(l)) ?? title;
  pages.push({ path: at + f.slice(0, -3), title, about: plain(about) });
}
for (const [t, c] of Object.entries(COMPONENTS)) pages.push({ path: `/components/${t.replace(/[A-Z]/g, (x) => '-' + x.toLowerCase())}`, title: c.label, about: c.help });
for (const m of readFileSync(here('../src/docs/examples.ts'), 'utf8').split('export const BLOCKS')[1].matchAll(/^ {2}'?([\w-]+)'?: \{ title: '([^']+)', about: '([^']+)'/gm)) pages.push({ path: `/components/${m[1]}`, title: m[2], about: m[3] });

for (const p of pages) {
  const title = p.path === '/' ? p.title : `${p.title} | Panelark`;
  let html = shell.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`).replace(/(<meta name="description" content=")[^"]*/, `$1${esc(p.about)}`);
  html = html.replace('</head>', `<meta property="og:title" content="${esc(title)}">\n<meta property="og:description" content="${esc(p.about)}">\n<meta property="og:type" content="website">\n<meta name="twitter:card" content="summary_large_image">\n${site ? `<link rel="canonical" href="${site}${p.path}">\n<meta property="og:url" content="${site}${p.path}">\n<meta property="og:image" content="${site}/social.png">\n` : ''}</head>`);
  // Hosting companies look for /docs/x in one of two places, so both are there.
  for (const file of p.path === '/' ? ['index.html'] : [`${p.path.slice(1)}.html`, `${p.path.slice(1)}/index.html`]) { mkdirSync(dirname(join(out, file)), { recursive: true }); writeFileSync(join(out, file), html); }
}
writeFileSync(join(out, '404.html'), shell);
const banner = here('../../docs/images/banner.png'); if (existsSync(banner)) cpSync(banner, join(out, 'social.png'));
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n${site ? `Sitemap: ${site}/sitemap.xml\n` : ''}`);
if (site) { writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${site}${p.path}</loc></url>`).join('\n')}\n</urlset>\n`) }
console.log(`Made ${pages.length} pages in frontend/dist-site${site ? ` for ${site}` : ''}.`);
