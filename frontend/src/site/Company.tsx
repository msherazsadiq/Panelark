import { marked } from 'marked';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { SITE } from '../lib/api.ts';
import { I, useTitle } from '../lib/ui.tsx';

const files = import.meta.glob('../company/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

// Terms, privacy and the rest are about the public website, so the app people run themselves leaves them out.
const GROUPS = [{ name: 'Project', pages: ['about', 'contact', 'license', 'trademarks', 'security'] }, ...(SITE ? [{ name: 'Legal', pages: ['terms', 'privacy', 'cookies', 'acceptable-use', 'accessibility'] }] : [])];
const name = (p: string) => /^# (.+)/.exec(files[`../company/${p}.md`] ?? '')?.[1] ?? p;

/** About, contact, license and the legal pages. Each is a Markdown file in src/company. */
export default function Company() {
  const { slug = '' } = useParams(), go = useNavigate(), [menu, setMenu] = useState(false), text = files[`../company/${slug}.md`], [, title = '', body = ''] = /^# (.+)\n([\s\S]*)$/.exec(text ?? '') ?? [], html = useMemo(() => marked.parse(body, { async: false }).replace(/<table>[\s\S]*?<\/table>/g, '<div class="tw">$&</div>'), [body]);
  useTitle(title || 'Not found');
  const g = GROUPS.find((x) => x.pages.includes(slug));
  if (!text || !g) return <main className="center"><h1>There is nothing here</h1><p>The page may have moved.</p><Link className="btn ink" to="/">Go to the start</Link></main>;
  return <div className="docs comps"><div className="dgrid two"><button type="button" className="dmenu" aria-expanded={menu} onClick={() => setMenu(!menu)}><I n={menu ? 'close' : 'menu'} />{menu ? 'Close' : 'More pages'}</button>
    <aside className={`dside cside${menu ? ' open' : ''}`}><nav aria-label="About Panelark">{GROUPS.map((x) => <section key={x.name}><b>{x.name}</b><ul>{x.pages.map((p) => <li key={p}><Link to={`/${p}`} aria-current={p === slug ? 'page' : undefined} onClick={() => setMenu(false)}>{name(p)}</Link></li>)}</ul></section>)}</nav></aside>
    <main className="dmain"><article><p className="crumb"><Link to="/">Start</Link><I n="right" s={12} />{g.name}</p><h1>{title}</h1><div className="prose" onClick={(e) => { const h = (e.target as HTMLElement).closest('a')?.getAttribute('href'); if (h?.startsWith('/') && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(h); } }} dangerouslySetInnerHTML={{ __html: html }} /></article></main></div></div>;
}
