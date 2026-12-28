import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, I } from '../lib/ui.tsx';

type Entry = { slug: string; title: string; group: string; text: string; heads: { id: string; text: string }[] };
export function Search() {
  const [open, setOpen] = useState(false), [q, setQ] = useState(''), [index, setIndex] = useState<Entry[]>([]), [at, setAt] = useState(0), go = useNavigate(), input = useRef<HTMLInputElement>(null);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.key === '/' && !(e.target as HTMLElement).closest('input,textarea,select')) || ((e.metaKey || e.ctrlKey) && e.key === 'k')) { e.preventDefault(); setOpen(true); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  useEffect(() => { if (!open) return; setQ(''); setAt(0); input.current?.focus(); import('../docs/pages.ts').then((m) => setIndex(m.searchIndex())); }, [open]);
  const hits = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean); if (!w.length) return index.slice(0, 6).map((p) => ({ p, id: '', sub: p.group }));
    return index.map((p) => { const t = `${p.title} ${p.slug.replace(/-/g, ' ')}`.toLowerCase(), head = p.heads.find((h) => w.every((x) => h.text.toLowerCase().includes(x))), body = p.text.toLowerCase(); if (!w.every((x) => t.includes(x) || body.includes(x))) return null; const i = body.indexOf(w[0]); return { p, id: head?.id ?? '', sub: head?.text ?? (i >= 0 ? '…' + p.text.slice(Math.max(0, i - 30), i + 70).trim() + '…' : p.group), n: w.reduce((s, x) => s + (t.includes(x) ? 12 : 0) + (head ? 5 : 0) + Math.min(3, body.split(x).length - 1), 0) }; }).filter((x) => !!x).sort((a, b) => b!.n - a!.n).slice(0, 8);
  }, [q, index]);
  const pick = (h?: { p: Entry; id: string } | null) => { if (!h) return; setOpen(false); go(`/docs/${h.p.slug}`, { state: { h: h.id } }); };
  return <><button type="button" className="searchbtn" onClick={() => setOpen(true)} aria-label="Search the documentation"><I n="search" s={16} /><span>Search</span><kbd>/</kbd></button>
    {open ? <Dialog title="Search the documentation" onClose={() => setOpen(false)}><input ref={input} autoFocus className="searchbox" type="search" placeholder="Try: rollback, list, emulator" aria-label="Search" value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setAt((a) => Math.min(hits.length - 1, a + 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setAt((a) => Math.max(0, a - 1)); } else if (e.key === 'Enter') pick(hits[at]); }} /><div className="hits">{hits.map((h, i) => <button key={h!.p.slug} type="button" className={i === at ? 'on' : ''} onMouseEnter={() => setAt(i)} onClick={() => pick(h)}><b>{h!.p.title}</b><small>{h!.sub}</small></button>)}{q && !hits.length ? <p className="tip">Nothing found for “{q}”.</p> : null}</div></Dialog> : null}</>;
}
