import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { NAV } from '../docs/nav.ts';
import { ORDER, inline, page, titleOf } from '../docs/pages.ts';
import { EMBED } from '../lib/api.ts';
import { I, copyText, useTitle } from '../lib/ui.tsx';

function Side({ slug, section }: { slug: string; section: string }) {
  const [q, setQ] = useState(''), [shut, setShut] = useState<Record<string, boolean>>({}), s = NAV.find((n) => n.title === section)!;
  const groups = (q ? NAV.flatMap((n) => n.groups) : s.groups).map((g) => ({ ...g, pages: g.pages.filter((p) => titleOf(p).toLowerCase().includes(q.toLowerCase())) })).filter((g) => g.pages.length);
  return <><div className="dsecs">{NAV.map((n) => <Link key={n.title} to={`/docs/${n.groups[0].pages[0]}`} aria-current={n.title === section ? 'true' : undefined}>{n.title}</Link>)}</div><label className="dfilter"><I n="search" s={15} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter" aria-label="Filter pages" /></label>
    <nav aria-label={section}>{groups.map((g) => { const closed = !q && shut[g.title]; return <section key={g.title}><button type="button" aria-expanded={!closed} onClick={() => setShut({ ...shut, [g.title]: !closed })}>{g.title}<I n={closed ? 'down' : 'up'} s={14} /></button>{closed ? null : <ul>{g.pages.map((p) => <li key={p}><Link to={`/docs/${p}`} aria-current={p === slug ? 'page' : undefined}>{titleOf(p)}</Link></li>)}</ul>}</section>; })}{q && !groups.length ? <p className="tip">No page has “{q}” in its name.</p> : null}</nav></>;
}

export default function Docs() {
  const { slug = 'overview' } = useParams(), p = useMemo(() => page(slug), [slug]), go = useNavigate(), loc = useLocation(), body = useRef<HTMLDivElement>(null), [at, setAt] = useState(''), [menu, setMenu] = useState(false);
  useTitle(p?.title ?? 'Documentation');
  const jump = (id: string, smooth = true) => document.getElementById(id)?.scrollIntoView({ behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  useEffect(() => { setMenu(false); const id = (loc.state as { h?: string } | null)?.h || (EMBED ? '' : decodeURIComponent(loc.hash.slice(1))); if (id) setTimeout(() => jump(id, false), 60); }, [slug, loc.key]);
  useEffect(() => { const heads = [...(body.current?.querySelectorAll<HTMLElement>('h2,h3') ?? [])]; const see = () => { let cur = heads[0]?.id ?? ''; for (const h of heads) if (h.getBoundingClientRect().top < 130) cur = h.id; setAt(cur); }; see(); window.addEventListener('scroll', see, { passive: true }); return () => window.removeEventListener('scroll', see); }, [slug]);
  if (!p) return slug === 'overview' ? null : <Navigate to="/docs/overview" replace />;
  const i = ORDER.findIndex((o) => o.slug === slug), prev = ORDER[i - 1], next = ORDER[i + 1], toc = p.heads.filter((h) => h.level <= (p.heads.filter((x) => x.level < 4).length > 24 ? 2 : 3));
  const click = async (e: React.MouseEvent) => {
    const t = e.target as HTMLElement, tab = t.closest<HTMLElement>('[data-tab]'), cp = t.closest<HTMLElement>('[data-copy]'), a = t.closest('a');
    if (tab) { const box = tab.closest('.ctabs')!, name = tab.textContent; document.querySelectorAll<HTMLElement>('.ctabs').forEach((c) => { const hit = [...c.querySelectorAll<HTMLElement>('[data-tab]')].find((b) => b.textContent === name); if (!hit && c !== box) return; c.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b === hit))); c.querySelectorAll<HTMLElement>('[role=tabpanel]').forEach((x) => { x.hidden = x.id !== hit!.dataset.tab; }); }); return; }
    if (cp) { if (await copyText(cp.closest('figure')!.querySelector('pre')!.textContent ?? '')) { cp.textContent = 'Copied'; setTimeout(() => { cp.textContent = 'Copy'; }, 1500); } return; }
    const h = a?.getAttribute('href'); if (!h || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (h.startsWith('#')) { e.preventDefault(); jump(h.slice(1)); if (!EMBED) history.replaceState(history.state, '', h); } else if (h.startsWith('/')) { e.preventDefault(); const [to, hash] = h.split('#'); go(to, { state: { h: hash } }); }
  };
  return <div className="docs">
    <div className="dgrid"><button type="button" className="dmenu" aria-expanded={menu} onClick={() => setMenu(!menu)}><I n={menu ? 'close' : 'menu'} />{menu ? 'Close' : 'All pages'}</button>
      <aside className={`dside${menu ? ' open' : ''}`}><Side slug={slug} section={p.section} /></aside>
      <main className="dmain"><article><p className="crumb"><Link to="/docs/overview">Docs</Link><I n="right" s={12} />{p.section}<I n="right" s={12} />{p.group}</p><h1>{p.title}</h1><p className="dlead" dangerouslySetInnerHTML={{ __html: inline(p.lead) }} />
        {toc.length > 2 ? <details className="tocm"><summary>On this page</summary><ul>{toc.map((h) => <li key={h.id} className={`l${h.level}`}><a href={`#${h.id}`} onClick={(e) => { e.preventDefault(); jump(h.id); }}>{h.text}</a></li>)}</ul></details> : null}
        <div className="prose" ref={body} key={slug} onClick={click} dangerouslySetInnerHTML={{ __html: p.html }} />
        <nav className={`pn${prev && next ? '' : ' one'}`} aria-label="Next and previous">{prev ? <Link to={`/docs/${prev.slug}`}><I n="left" s={20} /><span><small>Previous</small><b>{titleOf(prev.slug)}</b></span></Link> : null}{next ? <Link to={`/docs/${next.slug}`} className="nx"><span><small>Next</small><b>{titleOf(next.slug)}</b></span><I n="right" s={20} /></Link> : null}</nav></article></main>
      <aside className="dtoc">{toc.length ? <nav aria-label="On this page"><b>On this page</b><ul>{toc.map((h) => <li key={h.id} className={`l${h.level}`}><a href={`#${h.id}`} aria-current={at === h.id ? 'true' : undefined} onClick={(e) => { e.preventDefault(); jump(h.id); if (!EMBED) history.replaceState(history.state, '', `#${h.id}`); }}>{h.text}</a></li>)}</ul></nav> : null}</aside>
    </div></div>;
}
