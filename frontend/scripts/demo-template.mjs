// Packs the demo app into one file, so the live demo can make a zip without a server.
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = (p) => fileURLToPath(new URL(p, import.meta.url)), root = here('../../backend/templates/demo'), out = {};
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else out[relative(root, p).replaceAll('\\', '/')] = readFileSync(p).toString('base64'); } };
walk(root);
mkdirSync(here('../public'), { recursive: true });
writeFileSync(here('../public/demo-template.json'), JSON.stringify(out));
console.log(`Packed ${Object.keys(out).length} files.`);
