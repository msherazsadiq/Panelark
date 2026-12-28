import { COMPONENTS } from '@panelark/format';
import type { Node } from '@panelark/format';
import { useEffect, useState } from 'react';
import { Button, I, IconButton } from '../lib/ui.tsx';
import { BLOCKS } from '../docs/examples.ts';
import { addComponent, addPart, addScreen, did, fieldsOf, removeScreen, showData, useStore } from '../lib/store.ts';
import { startDrag } from './dnd.ts';

const GROUPS = ['Content', 'Input', 'Layout', 'App frame'] as const;

const PART_ICON: Record<string, string> = { 'sign-in': 'lock', onboarding: 'image', 'product-grid': 'list', 'product-page': 'card', cart: 'check', profile: 'user', settings: 'switch', 'empty-state': 'info', feedback: 'textField' };
function Add() {
  const [q, setQ] = useState(''), w = q.trim().toLowerCase(), say = useStore((s) => s.say);
  const parts = Object.entries(BLOCKS).filter(([, b]) => `${b.title} ${b.about}`.toLowerCase().includes(w)), none = !parts.length && !Object.values(COMPONENTS).some((c) => `${c.label} ${c.help}`.toLowerCase().includes(w));
  return <div className="scroll">
    <label className="find"><I n="search" s={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a component" aria-label="Find a component" /></label>
    {GROUPS.map((g) => { const list = Object.entries(COMPONENTS).filter(([, c]) => c.group === g && `${c.label} ${c.help}`.toLowerCase().includes(w)); return list.length ? <section key={g}><h3>{g}</h3><div className="palette">{list.map(([t, c]) => <button key={t} type="button" title={c.help} onPointerDown={(e) => { if (e.button === 0) startDrag(e, { kind: 'new', type: t, label: c.label }, () => addComponent(t)); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); addComponent(t); } }}><I n={c.icon} s={20} w={1.7} /><span>{c.label}</span></button>)}</div></section> : null; })}
    {parts.length ? <section><h3>Ready-made</h3><div className="parts">{parts.map(([k, b]) => <button key={k} type="button" title={b.about} onClick={() => { addPart(b.nodes, b.state); say(`${b.title} was added. Undo takes it off again.`); }}><I n={PART_ICON[k] ?? 'card'} s={17} w={1.8} /><span><b>{b.title}</b><small>{b.about}</small></span></button>)}</div></section> : null}
    {none ? <p className="tip">No component is called “{q}”. Your developers can <a href="/docs/own-components" target="_blank">add their own</a>.</p> : <p className="tip">Drag onto a screen, or click to add below what is selected.</p>}
  </div>;
}

const nameOf = (n: Node) => n.name || (typeof n.props?.text === 'string' && n.props.text) || (typeof n.props?.title === 'string' && n.props.title) || (typeof n.props?.label === 'string' && n.props.label) || n.id;

function Layer({ n, screen, depth }: { n: Node; screen: string; depth: number }) {
  const pick = useStore((s) => s.pick), layer = useStore((s) => s.draft!.layers?.[`${screen}/${n.id}`]), { select, edit } = useStore.getState(), [shut, setShut] = useState(false), on = pick?.screen === screen && pick.nodes.includes(n.id);
  const flip = (k: 'hidden' | 'locked') => edit((d) => { d.layers ??= {}; const key = `${screen}/${n.id}`; d.layers[key] = { ...d.layers[key], [k]: !d.layers[key]?.[k] }; if (!d.layers[key].hidden && !d.layers[key].locked) delete d.layers[key]; });
  return <>
    <div className={`layer${on ? ' on' : ''}${layer?.hidden ? ' off' : ''}`} style={{ paddingLeft: 8 + depth * 14 }}>
      {n.children?.length ? <button type="button" className="fold" aria-label={shut ? 'Open' : 'Close'} onClick={() => setShut(!shut)}><I n={shut ? 'right' : 'down'} s={12} w={2.5} /></button> : <span className="fold" />}
      <button type="button" className="layer-name" onClick={(e) => { const had = e.shiftKey && pick?.screen === screen ? pick.nodes : []; select({ screen, nodes: had.includes(n.id) ? had.filter((x) => x !== n.id) : [...had, n.id] }); }}><I n={COMPONENTS[n.type]?.icon ?? 'star'} s={15} w={1.8} /><span>{nameOf(n)}</span></button>
      <IconButton icon={layer?.locked ? 'lock' : 'unlock'} label={layer?.locked ? 'Unlock' : 'Lock'} on={layer?.locked} onClick={() => flip('locked')} /><IconButton icon={layer?.hidden ? 'eyeOff' : 'eye'} label={layer?.hidden ? 'Show in editor' : 'Hide in editor'} on={layer?.hidden} onClick={() => flip('hidden')} />
    </div>
    {shut ? null : n.children?.map((c) => <Layer key={c.id} n={c} screen={screen} depth={depth + 1} />)}
  </>;
}

function Screens() {
  const draft = useStore((s) => s.draft)!, pick = useStore((s) => s.pick), select = useStore((s) => s.select), open = pick?.screen;
  const go = (id: string) => { select({ screen: id, nodes: [] }); window.dispatchEvent(new CustomEvent('panelark-fit', { detail: id })); };
  return <div className="scroll">
    <section><h3>Screens<span><IconButton icon="plus" label="Add a screen" onClick={() => { const id = addScreen(); setTimeout(() => window.dispatchEvent(new CustomEvent('panelark-fit', { detail: id })), 80); }} /></span></h3>
      {Object.values(draft.screens).map((s) => <div key={s.id} className={`srow${open === s.id ? ' on' : ''}`}><button type="button" onClick={() => go(s.id)}><I n="phone" s={16} w={1.8} /><span>{s.title || s.id}</span>{draft.app.start === s.id ? <em>Start</em> : null}</button><IconButton icon="copy" label="Duplicate screen" onClick={() => addScreen('', s.id)} /><IconButton icon="trash" label="Delete screen" onClick={() => removeScreen(s.id)} /></div>)}
    </section>
    <section><h3>Layers</h3>{open && draft.screens[open] ? <div className="layers">{draft.screens[open].layout.children?.map((n) => <Layer key={n.id} n={n} screen={open} depth={0} />)}{draft.screens[open].layout.children?.length ? null : <p className="tip">This screen is empty.</p>}</div> : <p className="tip">Choose a screen to see what is on it.</p>}</section>
  </div>;
}

/** Everything the app can show. One click puts it on the open screen. */
function DataTab() {
  const draft = useStore((s) => s.draft)!, pick = useStore((s) => s.pick), sc = draft.screens[pick?.screen ?? draft.app.start], open = () => window.dispatchEvent(new CustomEvent('panelark-open', { detail: 'data' }));
  useEffect(() => did('data'), []);
  return <div className="scroll"><section><p className="tip">Data is what changes: products, orders, names. Click some to put it on <b>{sc?.title || sc?.id}</b>.</p></section>
    {draft.sources.map((s) => { const many = Array.isArray(s.sample), f = fieldsOf(s.sample); return <section key={s.name} className="dsrc"><h3>{s.name}<small>{many ? `${(s.sample as unknown[]).length} items` : 'one item'}</small></h3>
      {many && f.length ? <Button className="addlist" icon="list" onClick={() => showData(s.name)}>Add as a list</Button> : null}
      <div className="chips">{f.map((x) => <button key={x.name} type="button" title={`Add ${x.name}`} onClick={() => showData(s.name, x.name)}><I n={x.picture ? 'image' : 'text'} s={15} w={1.8} /><b>{x.name}</b><span>{x.picture ? 'picture' : String(x.value)}</span></button>)}</div>{f.length ? null : <p className="tip">The example has no fields. Open it and paste an answer from your API.</p>}</section>; })}
    <section><Button icon="data" onClick={open}>{draft.sources.length ? 'Add or edit data' : 'Add your first data'}</Button><p className="tip">Paste an answer from your own API as an example. Your real data goes straight from your backend to the phone.</p></section></div>;
}

export function Left() {
  const [tab, setTab] = useState<'add' | 'data' | 'screens'>('add');
  useEffect(() => { const go = (e: Event) => setTab((e as CustomEvent).detail); window.addEventListener('panelark-left', go); return () => window.removeEventListener('panelark-left', go); }, []);
  return <aside className="side left"><div className="tabs" role="tablist">{([['add', 'Add'], ['data', 'Data'], ['screens', 'Layers']] as const).map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>{tab === 'add' ? <Add /> : tab === 'data' ? <DataTab /> : <Screens />}</aside>;
}
