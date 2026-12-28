import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as Key } from 'react';
import { useNavigate } from 'react-router-dom';
import { I } from '../lib/ui.tsx';

interface Entry { to: string; title: string; where: string; icon: string; text: string; heads: { id: string; text: string }[] }
interface Hit { e: Entry; id?: string; sub: string }
const FIRST: [string, string][] = [['/docs/quickstart', 'Run Panelark and see your first screen on a phone'], ['/docs/install', 'Put the library in an app you already have'], ['/docs/connect-api', 'Show real data from your own backend'], ['/docs/self-host', 'Put it on a server for your team'], ['/docs/troubleshooting', 'When something does not work']];
const LAST = 'panelark-searched';
const last = (): string[] => { try { const v = JSON.parse(localStorage.getItem(LAST) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 3) : []; } catch { return []; } };
const Mark = ({ t, words }: { t: string; words: string[] }) => { if (!words.length) return <>{t}</>; const r = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'ig'); return <>{t.split(r).map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p))}</>; };

export function Search() {
  const [open, setOpen] = useState(false);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.key === '/' && !(e.target as HTMLElement).closest('input,textarea,select')) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); setOpen(true); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  return <><button type="button" className="searchbtn" onClick={() => setOpen(true)} aria-label="Search the documentation"><I n="search" s={16} /><span>Search</span><kbd>/</kbd></button>{open ? <Box onClose={() => setOpen(false)} /> : null}</>;
}

function Box({ onClose }: { onClose(): void }) {
  const [q, setQ] = useState(''), [index, setIndex] = useState<Entry[]>([]), [at, setAt] = useState(0), go = useNavigate(), ref = useRef<HTMLDialogElement>(null), list = useRef<HTMLDivElement>(null);
  useEffect(() => { const d = ref.current!; d.showModal(); void import('./searchIndex.ts').then((m) => setIndex(m.entries())); return () => d.close(); }, []);
  const words = useMemo(() => q.toLowerCase().split(/\s+/).filter(Boolean), [q]);
  const groups = useMemo<{ name: string; hits: Hit[] }[]>(() => {
    const by = (to: string) => index.find((e) => e.to === to);
    if (!words.length) return [{ name: 'Opened last', hits: last().flatMap((to) => { const e = by(to); return e ? [{ e, sub: e.where }] : []; }) }, { name: 'Good places to start', hits: FIRST.flatMap(([to, sub]) => { const e = by(to); return e ? [{ e, sub }] : []; }) }].filter((g) => g.hits.length);
    const found = index.flatMap((e) => {
      const title = e.title.toLowerCase(), body = e.text.toLowerCase(), head = e.heads.find((h) => words.every((w) => h.text.toLowerCase().includes(w)));
      if (!words.every((w) => title.includes(w) || body.includes(w))) return [];
      const i = body.indexOf(words[0]), n = words.reduce((s, w) => s + (title === w ? 40 : title.startsWith(w) ? 22 : title.includes(w) ? 14 : 0) + (head ? 6 : 0) + Math.min(3, body.split(w).length - 1), 0);
      return [{ e, id: head?.id, n, sub: head && !title.includes(words[0]) ? head.text : i >= 0 ? `${i > 30 ? '…' : ''}${e.text.slice(Math.max(0, i - 30), i + 80).trim()}…` : e.where }];
    }).sort((a, b) => b.n - a.n);
    return [{ name: 'Components', hits: found.filter((h) => h.e.to.startsWith('/components')).slice(0, 4) }, { name: 'Documentation', hits: found.filter((h) => h.e.to.startsWith('/docs')).slice(0, 6) }].filter((g) => g.hits.length).sort((a, b) => (b.hits[0] as { n?: number }).n! - (a.hits[0] as { n?: number }).n!);
  }, [words, index]);
  const flat = groups.flatMap((g) => g.hits);
  useEffect(() => { list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }); }, [at]);
  const pick = (h?: Hit) => { if (!h) return; try { localStorage.setItem(LAST, JSON.stringify([h.e.to, ...last().filter((x) => x !== h.e.to)].slice(0, 3))); } catch { /* private window */ } onClose(); go(h.e.to, { state: { h: h.id } }); };
  const key = (e: Key) => { const by = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (by && flat.length) { e.preventDefault(); setAt((a) => (a + by + flat.length) % flat.length); } else if (e.key === 'Enter') { e.preventDefault(); pick(flat[at]); } };
  let n = -1;
  return <dialog ref={ref} className="find-box" aria-label="Search" onCancel={(e) => { e.preventDefault(); onClose(); }} onPointerDown={(e) => { if (e.target === ref.current) onClose(); }}><div>
    <label className="find-in"><I n="search" s={20} /><input autoFocus role="combobox" aria-expanded aria-controls="found" aria-activedescendant={flat[at] ? `hit-${at}` : undefined} aria-label="Search" placeholder="Search the documentation" value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} onKeyDown={key} /><button type="button" onClick={onClose} aria-label="Close"><kbd>Esc</kbd></button></label>
    <div className="find-list" id="found" role="listbox" aria-label="Results" ref={list}>{groups.map((g) => <section key={g.name} role="group" aria-label={g.name}><b>{g.name}</b>{g.hits.map((h) => { const i = ++n; return <button key={h.e.to} id={`hit-${i}`} type="button" role="option" aria-selected={i === at} tabIndex={-1} onPointerMove={() => setAt(i)} onClick={() => pick(h)}><i><I n={h.e.icon} s={18} w={1.8} /></i><span><strong><Mark t={h.e.title} words={words} /></strong><small><Mark t={h.sub} words={words} /></small></span><em>{words.length ? h.e.where : ''}</em><I n="right" s={15} /></button>; })}</section>)}
      {words.length && index.length && !flat.length ? <div className="find-none"><b>Nothing found for “{q}”</b><p>Try one word, such as list, publish or emulator.</p></div> : null}</div>
    <footer><span><kbd>↑</kbd><kbd>↓</kbd>Move</span><span><kbd>Enter</kbd>Open</span><span className="push" /><span><kbd>/</kbd>Search from any page</span></footer></div></dialog>;
}
