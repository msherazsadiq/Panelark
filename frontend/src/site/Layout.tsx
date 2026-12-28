import { Suspense, lazy, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { SITE } from '../lib/api.ts';
import { I, IconButton, Logo, ThemeButton } from '../lib/ui.tsx';
import { Search } from './Search.tsx';

export const REPO = 'https://github.com/msherazsadiq/Panelark', MOBILE = 'https://github.com/msherazsadiq/Panelark-Mobile';
const Lock = SITE ? null : lazy(() => import('./Lock.tsx'));

type L = [string, string];
const LEARN: L[] = [['Quickstart', '/docs/quickstart'], ['How it works', '/docs/how-it-works'], ['The editor', '/docs/editor'], ['Add it to your app', '/docs/install'], ['Run your own server', '/docs/self-host']];
const REFERENCE: L[] = [['Components', '/components'], ['Actions', '/docs/actions'], ['Kotlin API', '/docs/kotlin-api'], ['HTTP API', '/docs/http-api'], ['Screen format', '/docs/screen-format']];
const HELP: L[] = [['Questions', '/docs/faq'], ['Troubleshooting', '/docs/troubleshooting'], ['Error messages', '/docs/errors'], ['App store rules', '/docs/app-stores'], ['Contact', '/contact']];
const PROJECT: L[] = [['About', '/about'], ['GitHub', REPO], ['Release notes', '/docs/release-notes'], ['License', '/license'], ['Name and logo', '/trademarks']];
const LEGAL: L[] = [['Terms', '/terms'], ['Privacy', '/privacy'], ['Cookies', '/cookies'], ['Acceptable use', '/acceptable-use'], ['Accessibility', '/accessibility'], ['Security', '/security']];
const To = ({ l: [name, to] }: { l: L }) => (to.startsWith('http') ? <a href={to} target="_blank" rel="noopener">{name}</a> : <Link to={to}>{name}</Link>);
const Group = ({ name, list }: { name: string; list: L[] }) => <nav aria-label={name}><b>{name}</b>{list.map((l) => <To key={l[1]} l={l} />)}</nav>;

const BigFoot = () => <footer className="foot"><div><div className="foot-brand"><Logo size={21} /><p>Change your app’s screens without a new store release. Free, open source, and running on your own computer or server.</p><a className="btn" href={REPO} target="_blank" rel="noopener"><I n="github" />GitHub</a></div>
    <Group name="Learn" list={LEARN} /><Group name="Reference" list={REFERENCE} /><Group name="Help" list={HELP} /><Group name="Project" list={PROJECT} /></div>
  <div className="foot-end"><nav aria-label="Legal">{LEGAL.map((l) => <To key={l[1]} l={l} />)}</nav><p>© 2026 Muhammad Sheraz Sadiq and contributors. The code is under the Apache License 2.0.</p><p>Android is a trademark of Google LLC. iPhone, iOS and Xcode are trademarks of Apple Inc. Kotlin is a trademark of the Kotlin Foundation. Panelark is not connected to them.</p></div></footer>;
const SmallFoot = () => <footer className="foot slim"><div><Logo size={17} /><nav aria-label="Help"><Link to="/docs/quickstart">Quickstart</Link><Link to="/docs/troubleshooting">Troubleshooting</Link><Link to="/license">License</Link><Link to="/security">Report a security problem</Link><To l={['GitHub', REPO]} /></nav></div></footer>;

/** The bar at the top and the links at the bottom, for the website and for the app. */
export function Layout() {
  const [open, setOpen] = useState(false), { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  return <div className="site">
    <header className="top"><div className="top-in">
      <Link to="/" aria-label="Panelark, start"><Logo size={21} /></Link>
      <nav className={open ? 'open' : ''}>{SITE ? null : <NavLink to="/projects">Projects</NavLink>}<NavLink to="/docs/overview" className={() => (pathname.startsWith('/docs') ? 'active' : '')}>Docs</NavLink><NavLink to="/components">Components</NavLink>{SITE ? <NavLink to="/downloads">Downloads</NavLink> : null}</nav>
      <span className="push" /><Search />{SITE ? <a className="ibtn" href={REPO} target="_blank" rel="noopener" aria-label="Panelark on GitHub" title="Panelark on GitHub"><I n="github" /></a> : null}<ThemeButton />{Lock ? <Suspense><Lock /></Suspense> : null}
      {SITE ? <Link className="btn ink" to="/docs/quickstart">Get started</Link> : null}
      <IconButton icon={open ? 'close' : 'menu'} label="Menu" className="burger" onClick={() => setOpen(!open)} />
    </div></header>
    <Outlet /><ScrollRestoration />{SITE ? <BigFoot /> : <SmallFoot />}
  </div>;
}
