import { marked } from 'marked';
import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTitle } from '../lib/ui.tsx';

const files = import.meta.glob('../company/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** About, contact, license and the legal pages. Each is a Markdown file in src/company. */
export default function Company() {
  const { slug = '' } = useParams(), go = useNavigate(), text = files[`../company/${slug}.md`], [, title = '', body = ''] = /^# (.+)\n([\s\S]*)$/.exec(text ?? '') ?? [], html = useMemo(() => marked.parse(body, { async: false }), [body]);
  useTitle(title || 'Not found');
  if (!text) return <main className="center"><h1>There is nothing here</h1><p>The page may have moved.</p><Link className="btn ink" to="/">Go to the start</Link></main>;
  return <main className="wrap page"><article className="cpage"><h1>{title}</h1><div className="prose" onClick={(e) => { const h = (e.target as HTMLElement).closest('a')?.getAttribute('href'); if (h?.startsWith('/') && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(h); } }} dangerouslySetInnerHTML={{ __html: html }} /></article></main>;
}
