import { marked } from 'marked';
import type { Tokens } from 'marked';
import { ACTIONS, COMPONENTS, FILLS, ICONS, PROBLEMS, THEME_COLORS } from '@panelark/format';
import { paint } from '../site/highlight.ts';
import { diagrams } from './diagrams.ts';
import { NAV } from './nav.ts';

const files = import.meta.glob('./*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const headId = (t: string) => t.toLowerCase().replace(/<[^>]+>|&[a-z]+;|`/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export interface Page { slug: string; title: string; lead: string; group: string; section: string; html: string; heads: { id: string; text: string; level: number }[]; text: string }

const row = (c: string[]) => `<tr>${c.map((x) => `<td>${x}</td>`).join('')}</tr>`;
const table = (head: string[], rows: string[]) => `<div class="tw"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const code = (s: unknown) => `<code>${esc(s)}</code>`;

/** Reference pages are made from the same lists the editor and checker use, so they cannot go out of date. */
const generated: Record<string, () => string> = {
  components: () => (['Layout', 'Content', 'Input', 'App frame'] as const).map((g) => `## ${g}\n\n` + Object.entries(COMPONENTS).filter(([, c]) => c.group === g).map(([type, c]) => `### ${c.label}\n\n${c.help}\n\n${table(['In JSON', 'Holds others', 'Can be tapped', 'Width in a column'], [row([code(type), c.container ? 'Yes' : 'No', c.tappable ? 'Yes' : 'No', FILLS.includes(type) ? 'Fills it' : 'Fits its content'])])}\n\n${Object.keys(c.props).length ? table(['Setting', 'Accepts', 'If left out', 'What it does'], Object.entries(c.props).map(([k, p]) => row([code(k), p.choices ? p.choices.map(code).join(' ') : { text: 'Text', number: 'Number', bool: 'true or false', icon: '<a href="/docs/images-icons">Icon name</a>', image: 'Address or upload', options: 'List of text', tabs: 'List of tabs', choice: '' }[p.type], p.required ? 'Required' : p.default === '' || p.default === undefined ? 'Nothing' : code(Array.isArray(p.default) ? JSON.stringify(p.default) : p.default), esc(p.help)]))) : ''}`).join('\n\n')).join('\n\n'),
  actions: () => Object.entries(ACTIONS).map(([k, a]) => `### ${a.label}\n\n${a.help}\n\n${table(['In JSON', 'Field', 'Needed', 'What it is'], a.fields.length ? a.fields.map((f, i) => row([i ? '' : code(k), code(f.name), f.required ? 'Yes' : 'No', esc(f.help)])) : [row([code(k), 'None', '', ''])])}`).join('\n\n'),
  errors: () => (['error', 'warning'] as const).map((l) => `## ${l === 'error' ? 'Problems that stop publishing' : 'Warnings'}\n\n` + Object.entries(PROBLEMS).filter(([, p]) => p.level === l).map(([k, p]) => `### ${p.title}\n\n${code(k)}\n\n${p.why}\n\n**Fix:** ${p.fix}`).join('\n\n')).join('\n\n'),
  icons: () => `<div class="icongrid">${Object.entries(ICONS).map(([k, d]) => `<div><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg><code>${k}</code></div>`).join('')}</div>`,
  colors: () => table(['Name', 'Light', 'Dark', 'Used for'], Object.entries(THEME_COLORS).map(([k, c]) => row([code('$' + k), `<i class="chip" style="background:${c.light}"></i>${code(c.light)}`, `<i class="chip" style="background:${c.dark}"></i>${code(c.dark)}`, c.help]))),
};

let tabs = 0;
const block = (t: Tokens.Code) => { const [, lang = '', rest = ''] = /^(\S*)\s*(.*)$/.exec(t.lang ?? '') ?? [], title = /title="([^"]*)"/.exec(rest)?.[1] ?? '', tab = /tab="([^"]*)"/.exec(rest)?.[1]; return { tab, html: `<figure class="code"><figcaption><span>${esc(title)}</span><button type="button" class="copy" data-copy>Copy</button></figcaption><pre tabindex="0"><code>${paint(t.text, lang)}</code></pre></figure>` }; };

function render(md: string): Pick<Page, 'html' | 'heads' | 'text'> {
  const heads: Page['heads'] = [], used = new Set<string>();
  md = md.replace(/<!--gen:(\w+)-->/g, (_, k: string) => generated[k]()).replace(/<!--diagram:([\w-]+)-->/g, (_, k: string) => `<figure class="diagram">${diagrams[k]}</figure>`);
  md = md.replace(/^:::(note|tip|warning) ?(.*)\n([\s\S]*?)^:::$/gm, (_, kind: string, title: string, body: string) => `<aside class="call ${kind}"><b>${title || { note: 'Note', tip: 'Tip', warning: 'Careful' }[kind]}</b>${marked.parse(body, { async: false })}</aside>\n`);
  const r = new marked.Renderer();
  r.heading = function (t) { const inner = this.parser.parseInline(t.tokens); let id = headId(inner), n = 2; while (used.has(id)) id = `${headId(inner)}-${n++}`; used.add(id); heads.push({ id, text: inner.replace(/<[^>]+>/g, '').replace(/&#39;/g, '’').replace(/&amp;/g, '&').replace(/&quot;/g, '"'), level: t.depth }); return `<h${t.depth} id="${id}">${inner}<a class="anchor" href="#${id}" aria-label="Link to this part">#</a></h${t.depth}>`; };
  r.code = (t) => { const b = block(t); return b.tab ? `<!--tab:${esc(b.tab)}-->${b.html}<!--/tab-->` : b.html; };
  r.table = function (t) { return `<div class="tw">${marked.Renderer.prototype.table.call(this, t)}</div>`; };
  let html = marked.parse(md, { async: false, renderer: r });
  html = html.replace(/(?:<!--tab:[^>]*-->[\s\S]*?<!--\/tab-->\s*)+/g, (g) => { const id = `t${++tabs}`, parts = [...g.matchAll(/<!--tab:([^>]*?)-->([\s\S]*?)<!--\/tab-->/g)]; return `<div class="ctabs"><div role="tablist">${parts.map((p, i) => `<button type="button" role="tab" aria-selected="${!i}" data-tab="${id}-${i}">${p[1]}</button>`).join('')}</div>${parts.map((p, i) => `<div role="tabpanel" id="${id}-${i}"${i ? ' hidden' : ''}>${p[2]}</div>`).join('')}</div>`; });
  return { html, heads, text: html.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ') };
}

export const ORDER = NAV.flatMap((s) => s.groups.flatMap((g) => g.pages.map((slug) => ({ slug, group: g.title, section: s.title }))));
const head = (slug: string) => { const f = files[`./${slug}.md`] ?? '', m = /^# (.+)\n+([^\n]+)\n/.exec(f); return { title: m?.[1] ?? slug, lead: m?.[2] ?? '', body: f.slice(m?.[0].length ?? 0) }; };
export const titleOf = (slug: string) => head(slug).title;
const cache = new Map<string, Page>();
export function page(slug: string): Page | undefined {
  const at = ORDER.find((o) => o.slug === slug); if (!at || !files[`./${slug}.md`]) return;
  if (!cache.has(slug)) { const h = head(slug); cache.set(slug, { ...at, title: h.title, lead: h.lead, ...render(h.body) }); }
  return cache.get(slug);
}
export const searchIndex = () => ORDER.map((o) => page(o.slug)!).filter(Boolean);
export const inline = (s: string) => marked.parseInline(s, { async: false });
