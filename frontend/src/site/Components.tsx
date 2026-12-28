import { ACTIONS, COMPONENTS, defaultTheme } from '@panelark/format';
import type { Draft, Node } from '@panelark/format';
import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { BLOCKS, EXAMPLES, NOTES } from '../docs/examples.ts';
import type { Example } from '../docs/examples.ts';
import { SHOP_DATA } from '@panelark/format';
import { Player } from '../editor/Player.tsx';
import { Copy, I, useTitle } from '../lib/ui.tsx';
import { Code } from './Code.tsx';

const GROUPS = ['Layout', 'Content', 'Input', 'App frame'] as const;
const slug = (t: string) => t.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
const TYPES = Object.keys(COMPONENTS), bySlug = Object.fromEntries(TYPES.map((t) => [slug(t), t]));

/** A tiny app around the example, so taps, typing and sheets work. */
export const toDraft = (x: Example): Draft => {
  const screen = (id: string, children: Node[]) => ({ format: 1 as const, id, title: id, state: x.state ?? {}, data: { products: { source: 'products.list' } }, layout: { id: 'root', type: 'column', style: { padding: x.pad ?? 20 }, children } });
  const tabs = x.nodes.filter((n) => n.type === 'bottomTabs');
  return { app: { format: 1, id: 'demo', name: 'Example', start: 'demo', screens: ['demo', 'other', 'other2'], theme: defaultTheme() }, screens: { demo: screen('demo', x.nodes), other: screen('other', tabs), other2: screen('other2', tabs) }, sources: [{ name: 'products.list', path: '/products', sample: SHOP_DATA['products.list'] }], endpoints: [], positions: {} } as Draft;
};

function Live({ x, phone }: { x: Example; phone?: boolean }) {
  const [view, setView] = useState<'look' | 'json'>('look'), [dark, setDark] = useState(false), [again, setAgain] = useState(0), draft = useMemo(() => toDraft(x), [x]), json = JSON.stringify(x.nodes.length === 1 ? x.nodes[0] : x.nodes, null, 2);
  return <div className="try-it"><div className="try-bar"><div role="tablist"><button type="button" role="tab" aria-selected={view === 'look'} onClick={() => setView('look')}>Preview</button><button type="button" role="tab" aria-selected={view === 'json'} onClick={() => setView('json')}>JSON</button></div>
    <button type="button" className="ibtn" aria-label={dark ? 'Show it light' : 'Show it dark'} title={dark ? 'Show it light' : 'Show it dark'} onClick={() => setDark(!dark)}><I n={dark ? 'sun' : 'moon'} /></button><button type="button" className="ibtn" aria-label="Start again" title="Start again" onClick={() => setAgain(again + 1)}><I n="undo" /></button><Copy text={json} label="Copy for the editor" /></div>
    {view === 'look' ? <div className={`try-stage${phone ? ' tall' : ''}`}><div className={phone ? 'phone' : 'try-card'} style={phone ? undefined : { height: x.h }}><Player key={again} draft={draft} dark={dark} grow={!phone && !x.h} /></div></div> : <Code lang="json" code={json} />}</div>;
}

const accepts: Record<string, string> = { text: 'Text', number: 'Number', bool: 'true or false', icon: 'Icon name', image: 'Address or upload', options: 'List of text', tabs: 'List of tabs' };

function Side({ at }: { at?: string }) {
  const cur = (s: string) => (s === at ? 'page' as const : undefined);
  return <aside className="dside cside"><nav aria-label="Components"><section><Link className="allc" to="/components" aria-current={at ? undefined : 'page'}>All components</Link></section>
    {GROUPS.map((g) => <section key={g}><b>{g}</b><ul>{TYPES.filter((t) => COMPONENTS[t].group === g).map((t) => <li key={t}><Link to={`/components/${slug(t)}`} aria-current={cur(slug(t))}>{COMPONENTS[t].label}</Link></li>)}</ul></section>)}
    <section><b>Ready-made parts</b><ul>{Object.entries(BLOCKS).map(([k, b]) => <li key={k}><Link to={`/components/${k}`} aria-current={cur(k)}>{b.title}</Link></li>)}</ul></section></nav></aside>;
}

function Tile({ to, title, x, about, phone }: { to: string; title: string; x: Example; about?: string; phone?: boolean }) {
  const draft = useMemo(() => toDraft(x), [x]);
  return <Link className={`ctile${phone ? ' tall' : ''}`} to={to}><div className="ctile-pic" aria-hidden="true" inert><div className="ctile-in"><Player draft={draft} grow /></div></div><b>{title}</b>{about ? <span>{about}</span> : null}</Link>;
}

function All() {
  useTitle('Components');
  return <article className="call-page"><h1>Components</h1><p className="dlead">Twenty native components, plus ready-made parts built from them. Everything here is live: open one, try it, copy it, and paste it onto a screen in the editor.</p>
    {GROUPS.map((g) => <section key={g}><h2>{g}</h2><div className="ctiles">{TYPES.filter((t) => COMPONENTS[t].group === g).map((t) => <Tile key={t} to={`/components/${slug(t)}`} title={COMPONENTS[t].label} x={EXAMPLES[t][0]} about={COMPONENTS[t].help} />)}</div></section>)}
    <section><h2>Ready-made parts</h2><p>Common screens, already put together.</p><div className="ctiles">{Object.entries(BLOCKS).map(([k, b]) => <Tile key={k} to={`/components/${k}`} title={b.title} about={b.about} x={b} phone />)}</div></section></article>;
}

const HowTo = ({ part }: { part?: boolean }) => <section><h2>Use it</h2><ol className="steps"><li><b>{part ? 'Copy it' : 'Drag it in'}</b><p>{part ? 'Press Copy for the editor above.' : 'In the editor, open Add and drag it onto a screen. Or press Copy for the editor above.'}</p></li><li><b>{part ? 'Paste it on a screen' : 'Change it on the right'}</b><p>{part ? 'Open your project, click a screen and press Ctrl V, or Command V on a Mac. State values it needs are added for you.' : 'Its settings and styles are in the panel on the right.'}</p></li><li><b>Publish</b><p>Apps that are already installed show it the next time they open.</p></li></ol></section>;

function One({ type }: { type: string }) {
  const c = COMPONENTS[type]; useTitle(c.label);
  const events = [c.tappable ? 'tap' : '', c.input ? 'change' : ''].filter(Boolean);
  return <article><p className="crumb"><Link to="/components">Components</Link><I n="right" s={12} />{c.group}</p><h1>{c.label}</h1><p className="dlead">{c.help}</p>
    {EXAMPLES[type].map((x, i) => <section key={x.title}>{i ? <h2>{x.title}</h2> : null}<p>{x.about}</p><Live x={x} /></section>)}
    <HowTo />
    <section><h2>Settings</h2>{Object.keys(c.props).length ? <div className="tw"><table><thead><tr><th>Name</th><th>Accepts</th><th>If left out</th><th>What it does</th></tr></thead><tbody>{Object.entries(c.props).map(([k, p]) => <tr key={k}><td><code>{k}</code></td><td>{p.choices ? p.choices.map((v) => <code key={v} className="opt">{v}</code>) : accepts[p.type]}</td><td>{p.required ? 'Required' : p.default === '' || p.default === undefined ? 'Nothing' : <code>{JSON.stringify(p.default).replace(/"/g, '')}</code>}</td><td>{p.help}</td></tr>)}</tbody></table></div> : <p>It has no settings of its own. Change it with <Link to="/docs/styles">styles</Link>.</p>}
      <p>{c.container ? 'It can hold other components. ' : ''}{events.length ? <>It can run <Link to="/docs/actions">actions</Link> on <code>{events[0]}</code>{events[1] ? <> and <code>{events[1]}</code></> : null}, such as “{ACTIONS.navigate.label}”.</> : 'It does not run actions.'} All components take <Link to="/docs/styles">styles</Link> and a <Link to="/docs/values">show-if test</Link>.</p></section>
    <section><h2>Good to know</h2><ul>{NOTES[type].map((t) => <li key={t}>{t}</li>)}<li>Works in library {c.since} and newer. For older apps, add a <Link to="/docs/app-versions">fallback</Link>.</li></ul></section></article>;
}

function Part({ k }: { k: string }) {
  const b = BLOCKS[k]; useTitle(b.title);
  return <article><p className="crumb"><Link to="/components">Components</Link><I n="right" s={12} />Ready-made parts</p><h1>{b.title}</h1><p className="dlead">{b.about}</p><section><Live x={b} phone /></section><HowTo part /></article>;
}

export default function Components() {
  const { slug: s } = useParams(), type = s ? bySlug[s] : undefined;
  if (s && !type && !BLOCKS[s]) return <Navigate to="/components" replace />;
  return <div className="docs comps"><div className="dgrid two"><Side at={s} /><main className="dmain" key={s}>{!s ? <All /> : type ? <One type={type} /> : <Part k={s} />}</main></div></div>;
}
