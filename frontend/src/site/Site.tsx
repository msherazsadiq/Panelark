import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router-dom';
import { DEMO, api } from '../lib/api.ts';
import type { Account } from '../lib/api.ts';
import { I, IconButton, Logo, ThemeButton } from '../lib/ui.tsx';
import { Search } from './Search.tsx';

export function useAccount(): Account | null | undefined {
  const [a, set] = useState<Account | null>(), { key } = useLocation();
  useEffect(() => { let live = true; api.me().then((v) => live && set(v), () => live && set(null)); return () => { live = false; }; }, [key]);
  return a;
}

/** A round picture made from someone's initials. */
export const Face = ({ name, size = 36 }: { name: string; size?: number }) => <span className="face" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.4 }}>{name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?'}</span>;

function Profile({ me }: { me: Account }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), go = useNavigate(), { key } = useLocation();
  useEffect(() => setOpen(false), [key]);
  useEffect(() => { if (!open) return; const d = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }, k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus(); } }; window.addEventListener('pointerdown', d); window.addEventListener('keydown', k); return () => { window.removeEventListener('pointerdown', d); window.removeEventListener('keydown', k); }; }, [open]);
  return <div className="profile" ref={box}><button type="button" aria-label="Your account" aria-expanded={open} onClick={() => setOpen(!open)}><Face name={me.name} /></button>
    {open ? <div className="pmenu"><div><b>{me.name}</b><small>{me.email}</small></div><Link to="/account"><I n="user" s={17} />Account settings</Link><Link to="/projects"><I n="phone" s={17} />Projects</Link><button type="button" onClick={async () => { await api.signOut(); go('/'); }}><I n="out" s={17} />Sign out</button></div> : null}</div>;
}

export function Site() {
  const me = useAccount(), [open, setOpen] = useState(false), { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  return <div className="site">
    {DEMO ? <div className="demo-note">This is a live demo. Projects are kept in this browser, and nothing is sent to a server.</div> : null}
    <header className="top"><div className="top-in">
      <Link to="/" aria-label="Panelark, start"><Logo size={21} /></Link>
      <nav className={open ? 'open' : ''}><NavLink to="/docs/overview" className={() => (pathname.startsWith('/docs') ? 'active' : '')}>Docs</NavLink><NavLink to="/components">Components</NavLink><NavLink to="/downloads">Downloads</NavLink><NavLink to="/projects">Projects</NavLink></nav>
      <span className="push" /><Search /><ThemeButton />
      {DEMO ? <Link className="btn ink" to="/projects">Open the editor</Link> : me ? <Profile me={me} /> : me === null ? <Link className="btn ink" to="/signin">Sign in</Link> : null}
      <IconButton icon={open ? 'close' : 'menu'} label="Menu" className="burger" onClick={() => setOpen(!open)} />
    </div></header>
    <Outlet /><ScrollRestoration />
    <footer className="foot"><div><div className="foot-brand"><Logo size={20} /><p>Design app screens on the web and publish them to your live app.</p></div>
      <nav aria-label="Learn"><b>Learn</b><Link to="/docs/quickstart">Quickstart</Link><Link to="/docs/how-it-works">How it works</Link><Link to="/docs/editor">The editor</Link><Link to="/downloads">Downloads</Link></nav>
      <nav aria-label="Reference"><b>Reference</b><Link to="/components">Components</Link><Link to="/docs/actions">Actions</Link><Link to="/docs/kotlin-api">Kotlin API</Link><Link to="/docs/http-api">HTTP API</Link></nav>
      <nav aria-label="Project"><b>Project</b><Link to="/about">About</Link><Link to="/contact">Contact</Link><Link to="/license">License</Link><Link to="/trademarks">Name and logo</Link></nav>
      <nav aria-label="Help"><b>Help</b><Link to="/docs/faq">Questions</Link><Link to="/docs/errors">Error messages</Link><Link to="/docs/troubleshooting">Troubleshooting</Link><Link to="/docs/app-stores">App store rules</Link></nav>
    </div><p className="legal"><Link to="/terms">Terms</Link><Link to="/privacy">Privacy</Link><Link to="/cookies">Cookies</Link><Link to="/acceptable-use">Acceptable use</Link><Link to="/accessibility">Accessibility</Link><Link to="/security">Security</Link></p><p className="legal">Panelark is open source under the Apache License 2.0. Android is a trademark of Google LLC. iPhone, iOS and Xcode are trademarks of Apple Inc. Kotlin is a trademark of the Kotlin Foundation.</p></footer>
  </div>;
}
export const External = ({ href, children }: { href: string; children: string }) => <a href={href} target="_blank" rel="noopener">{children}<I n="link" s={13} /></a>;
