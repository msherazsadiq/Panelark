import { newDraft } from '@panelark/format';
import type { Draft } from '@panelark/format';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Player } from '../editor/Player.tsx';
import { ScreenView } from '../editor/ScreenView.tsx';
import { SITE } from '../lib/api.ts';
import { find, sampleScope } from '../lib/tree.ts';
import { Bird, I, useTitle } from '../lib/ui.tsx';
import { Code } from './Code.tsx';
import { REPO } from './Layout.tsx';

const base = () => newDraft('home', 'Plant shop', 'shop');
type Look = { name: string; title: string; sub: string; button: string; color: string; on: string; badge?: string };
const LOOKS: Look[] = [
  { name: 'Today', title: 'Bring green home', sub: 'Easy plants for busy people', button: 'Shop plants', color: '#18181B', on: '#FFFFFF' },
  { name: 'Weekend sale', title: '20% off this weekend', sub: 'Every plant, until Sunday night', button: 'See the offers', color: '#D9304A', on: '#FFFFFF' },
  { name: 'New arrivals', title: 'Meet the new plants', sub: 'Four rare ones, just unpacked', button: 'Take a look', color: '#2F6BF2', on: '#FFFFFF' },
];
const dress = (l: Look): Draft => { const d = base(), w = d.screens.welcome; find(w, 'title')!.props!.text = l.title; find(w, 'subtitle')!.props!.text = l.sub; find(w, 'shop')!.props!.text = l.button; Object.assign(d.app.theme.colors, { primary: l.color, onPrimary: l.on }); return d; };

/** The product at work: a design changes on the canvas, someone presses Publish, and the phone follows. */
function Show() {
  const drafts = useMemo(() => LOOKS.map(dress), []), [at, setAt] = useState(1), [live, setLive] = useState(0), [v, setV] = useState(7), [press, setPress] = useState(false), [auto, setAuto] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const publish = () => { setPress(true); setTimeout(() => { setPress(false); setLive(at); setV((n) => n + 1); }, 420); };
  useEffect(() => { if (!auto) return; const t = setTimeout(() => (at === live ? setAt((at + 1) % LOOKS.length) : publish()), at === live ? 3400 : 2200); return () => clearTimeout(t); }, [auto, at, live]);
  const d = drafts[at], small = (k: string) => <div className="hs-s"><div><ScreenView grow screen={d.screens[k]} scope={sampleScope(d, d.screens[k])} ctx={{ theme: d.app.theme, screen: k }} /></div></div>, hold = (run: () => void) => () => { setAuto(false); run(); };
  return <div className="hs"><div className="hs-win"><div className="hs-bar"><Bird size={24} /><b>Plant shop</b><span className="push" /><button type="button" className={`btn ink${press ? ' press' : ''}`} disabled={at === live && !press} onClick={hold(publish)}>{at === live ? 'Published' : 'Publish'}</button></div>
      <div className="hs-canvas"><div aria-hidden="true" inert className="hs-screens">{small('welcome')}{small('products')}<svg viewBox="0 0 400 380"><path d="M162 236H190Q200 236 200 226V84Q200 74 210 74H219" /><path className="tip" d="M217 67L229 74L217 81Z" /><circle cx="162" cy="236" r="5" /></svg></div>
        <div className="hs-panel" role="radiogroup" aria-label="Choose a design">{LOOKS.map((l, i) => <button key={l.name} type="button" role="radio" aria-checked={at === i} onClick={hold(() => setAt(i))}><i style={{ background: l.color }} />{l.name}</button>)}</div></div></div>
    <div className="hs-phone"><div className="phone"><Player key={v} draft={drafts[live]} /></div><span className="ver" key={v}><i />Version {v} is live</span></div></div>;
}

const RUN = 'git clone https://github.com/msherazsadiq/Panelark.git\ncd Panelark\nnpm install\nnpm run dev';

export default function Home() {
  useTitle(''); const code = useMemo(() => 'val panelark = PanelarkClient(\n    serverUrl = "https://panelark.mycompany.com",\n    projectId = "plant-shop-x7k2",\n    publicKey = "MFkwEwYHKoZIzj0C…",\n    dataBaseUrl = "https://api.mycompany.com",\n) {\n    source("products.list", get("/products"))\n    endpoint("order.create", post("/orders"))\n}\n\nsetContent { PanelarkApp(panelark) }', []);
  return <main>
    <section className="hero"><div className="wrap"><div className="hero-text"><h1>Change your app without a new release</h1><p>Design screens on the web, connect them with arrows and press Publish. The Android and iOS app people already have shows the new screens.</p><div className="btnrow">{SITE ? <Link className="btn ink big" to="/docs/quickstart">Get started</Link> : <Link className="btn ink big" to="/projects">Open your projects</Link>}{SITE ? <a className="btn big" href={REPO} target="_blank" rel="noopener"><I n="github" />View on GitHub</a> : <Link className="btn big" to="/docs/quickstart">Read the quickstart</Link>}</div><p className="hero-note">Free and open source. It runs on your own computer or server.</p></div><Show /></div></section>
    <section className="wrap band split code-split"><div><h2>Running in four lines</h2><p>There is nothing to sign up for. You need Node.js, and the database is built in. Everything you make stays on your computer.</p><p>When your app goes to real people, put the same program on your own server, or place the published files on any web hosting.</p><div className="btnrow"><Link className="btn" to="/docs/quickstart">Follow the quickstart</Link><Link className="btn" to="/docs/self-host">Run your own server</Link></div></div><Code lang="bash" title="Terminal" code={RUN} /></section>
    <section className="tint"><div className="wrap band"><h2>Your team designs. The app stays native.</h2><div className="three">
      <article><I n="arrow" s={26} /><h3>Arrows are the navigation</h3><p>Every screen sits on one canvas. Drag from a button to a screen, and tapping that button opens it. The drawing and the app cannot disagree.</p></article>
      <article><I n="data" s={26} /><h3>Your backend stays yours</h3><p>The app gets products, orders and logins straight from your own API. That data never passes through Panelark.</p></article>
      <article><I n="phone" s={26} /><h3>Real Compose components</h3><p>The library draws native components from data. It never downloads or runs code.</p></article></div></div></section>
    <section className="wrap band"><div className="split"><div><h2>See old app versions before you publish</h2><p>People keep old versions for months. Before anything goes live, Panelark compares your screens with every version that is still in use, and tells you what each one will show.</p><Link to="/docs/app-versions">How versions are checked</Link></div>
      <table className="fits"><tbody><tr><td><b>App 2.1</b></td><td className="same">Shows everything</td></tr><tr><td><b>App 2.0</b></td><td className="same">Shows everything</td></tr><tr><td><b>App 1.8</b></td><td className="simpler">Shows a simpler version<small>Products: list becomes a column</small></td></tr></tbody></table></div></section>
    <section className="tint"><div className="wrap split code-split"><div><h2>One dependency, a few lines</h2><p>Add the library, paste your project’s two values and name your APIs. Release the app once. After that, changes to layout, text, colors and navigation need only Publish.</p><p className="tip">New native code, or an API the app does not know yet, still needs a release.</p><div className="btnrow"><Link className="btn" to="/docs/install">Add it to your app</Link><Link className="btn" to="/downloads">Download a demo app</Link></div></div><Code lang="kotlin" title="MainActivity.kt" code={code} /></div></section>
    <section className="wrap band"><h2>Start with what you need</h2><div className="links">{[['quickstart', 'Quickstart', 'From nothing to a change on a phone.'], ['demo-app', 'Demo app', 'Download, open, run.'], ['editor', 'The editor', 'Canvas, layers, arrows and shortcuts.'], ['connect-api', 'Connect your API', 'Show real data and send forms.'], ['self-host', 'Your own server', 'For your team and your live app.'], ['components', 'Component reference', 'All 20, with every setting.']].map(([s, t, d]) => <Link key={s} to={`/docs/${s}`}><b>{t}</b><span>{d}</span></Link>)}</div></section>
  </main>;
}
