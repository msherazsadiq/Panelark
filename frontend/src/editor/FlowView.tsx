import { Background, BackgroundVariant, BaseEdge, Controls, EdgeLabelRenderer, Handle, Position, ReactFlow, ReactFlowProvider, getBezierPath, useReactFlow } from '@xyflow/react';
import type { Edge, EdgeProps, Node as FlowNode, NodeProps } from '@xyflow/react';
import { COMPONENTS, walk } from '@panelark/format';
import type { Action, Draft, Node, Screen } from '@panelark/format';
import { useEffect, useMemo, useState } from 'react';
import type { DragEvent, ReactNode } from 'react';
import { create } from 'zustand';
import { addStep, fieldsOf, loadOn, removeStep, setStep, useStore } from '../lib/store.ts';
import type { Lane } from '../lib/store.ts';
import { find, lookupsFor } from '../lib/tree.ts';
import { Button, I, IconButton } from '../lib/ui.tsx';
import { Sample } from './Dialogs.tsx';
import { Actions, Choose, KINDS, Row, Values, inWords } from './Right.tsx';

/** The same screens as in Design, seen as steps: data comes in on the left, and what each tap does goes out on the right. */
type Chosen = { kind: 'step'; lane: Lane; at: number } | { kind: 'data'; key: string } | undefined;
type Asking = { lane: Lane; at: number; x: number; y: number } | { data: true; x: number; y: number } | undefined;
export const useFlowUi = create<{ on: boolean; screen?: string; chosen: Chosen; asking: Asking }>(() => ({ on: false, chosen: undefined, asking: undefined }));
const ui = useFlowUi.setState, STEP = 'application/x-panelark-step', SOURCE = 'application/x-panelark-source';
const W = 236, COL = 312, H = 96;
const same = (a: Lane, b: Lane) => a.node === b.node && a.path.join() === b.path.join();
/** Removes the chosen step or data. The Delete key uses it. */
export function removeChosen() {
  const { chosen: c, screen } = useFlowUi.getState(); if (!c || !screen) return; ui({ chosen: undefined });
  if (c.kind === 'step') removeStep(c.lane, c.at); else useStore.getState().edit((d) => { const s = d.screens[screen]; delete s.data![c.key]; if (!Object.keys(s.data!).length) delete s.data; });
}

const nameOf = (n: Node) => String(n.props?.text || n.props?.label || n.props?.title || n.props?.alt || n.id);
interface Trigger { node?: string; event: string; name: string; when: string; icon: string; list: Action[] }
/** Everything on the screen that can start something. Buttons are listed even when they do nothing yet. */
function triggers(s: Screen): Trigger[] {
  const out: Trigger[] = [{ event: 'screenOpen', name: 'Screen opens', when: '', icon: 'phone', list: s.on?.screenOpen ?? [] }];
  walk(s.layout, (n) => { for (const ev of ['tap', 'change'] as const) if (n.on?.[ev]?.length || (ev === 'tap' && n.type === 'button')) out.push({ node: n.id, event: ev, name: nameOf(n), when: ev === 'tap' ? 'Tapped' : 'Changed', icon: COMPONENTS[n.type]?.icon ?? 'star', list: n.on?.[ev] ?? [] }); });
  return out;
}

function build(draft: Draft, id: string): { nodes: FlowNode[]; edges: Edge[] } {
  const s = draft.screens[id], nodes: FlowNode[] = [], edges: Edge[] = [], list = triggers(s), rows = 74;
  const put = (nid: string, type: string, x: number, y: number, data: object) => nodes.push({ id: nid, type, position: { x, y }, data: data as Record<string, unknown> });
  const join = (from: string, port: string, to: string, data: object = {}) => edges.push({ id: `${from}|${port}>${to}`, source: from, sourceHandle: port, target: to, targetHandle: 'in', type: 'wire', data: data as Record<string, unknown> });
  /** Draws a list of steps from left to right and returns how many rows it used. */
  const chain = (acts: Action[], lane: Lane, first: number, col: number, row: number, from: string, port: string, label?: string): number => {
    let src = from, out = port, note = label;
    for (let i = first; i < acts.length; i++) {
      const a = acts[i], nid = `${lane.node ?? '$'}:${lane.path.join('.')}:${i}`;
      put(nid, 'step', COL * (col + i - first), row * H, { a, lane, at: i }); join(src, out, nid, { lane, at: i, label: note }); note = undefined;
      if (a.do === 'submit') {
        const base = [...lane.path, i], c = col + i - first + 1; let used = chain(a.onSuccess ?? [], { ...lane, path: [...base, 'onSuccess'] }, 0, c, row, nid, 'ok', 'Works');
        used += chain(a.onError ?? [], { ...lane, path: [...base, 'onError'] }, 0, c, row + used, nid, 'no', 'Fails');
        if (i + 1 < acts.length) used += chain(acts, lane, i + 1, c, row + used, nid, 'then', 'After both');
        return used;
      }
      src = nid; out = 'out';
    }
    const last = acts.at(-1)?.do; if (last === 'navigate' || last === 'back') return 1;
    const nid = `end:${lane.node ?? '$'}:${lane.path.join('.')}:${first}`; put(nid, 'plus', COL * (col + acts.length - first), row * H + 16, { lane, at: acts.length }); join(src, out, nid, { label: note, open: true });
    return 1;
  };
  let row = 0; const at: number[] = [];
  for (const [i, t] of list.entries()) { at.push(row); row += chain(t.list, { screen: id, node: t.node, path: [t.event] }, 0, 1, row, 'screen', `t${i}`); }
  put('screen', 'screen', 0, -rows + 4, { s, list, at });
  const data = Object.entries(s.data ?? {}); data.forEach(([key, d], i) => { put(`data:${key}`, 'data', -COL - 20, i * 128 - rows + 4, { key, source: d.source }); join(`data:${key}`, 'out', 'screen', { label: key, data: true }); });
  put('adddata', 'adddata', -COL - 20, data.length * 128 - rows + 4, { some: data.length > 0 });
  return { nodes, edges };
}

/** Lets a step or data be dropped here. */
function useDrop(kind: string, run: (v: string) => void) {
  const [over, setOver] = useState(false), has = (e: DragEvent) => e.dataTransfer.types.includes(kind);
  return { over, on: { onDragOver: (e: DragEvent) => { if (has(e)) { e.preventDefault(); setOver(true); } }, onDragLeave: () => setOver(false), onDrop: (e: DragEvent) => { setOver(false); if (has(e)) { e.preventDefault(); run(e.dataTransfer.getData(kind)); } } } };
}
const insert = (lane: Lane, at: number) => (raw: string) => { addStep(lane, at, JSON.parse(raw)); ui({ chosen: { kind: 'step', lane, at }, asking: undefined }); };

function StepNode({ data }: NodeProps) {
  const { a, lane, at } = data as { a: Action; lane: Lane; at: number }, draft = useStore((s) => s.draft)!, c = useFlowUi((s) => s.chosen), k = KINDS.find((x) => x.do === a.do), on = c?.kind === 'step' && c.at === at && same(c.lane, lane), sub = a.do === 'submit' ? draft.endpoints.find((e) => e.name === a.endpoint) : undefined;
  return <button type="button" className={`fstep${on ? ' on' : ''} do-${a.do}`} onClick={() => ui({ chosen: { kind: 'step', lane, at } })}><Handle type="target" id="in" position={Position.Left} /><i><I n={k?.icon ?? 'bolt'} s={20} /></i><span><b>{k?.name ?? a.do}</b><small>{sub ? `${sub.method} ${sub.path}` : inWords(a, draft)}</small></span>
    {a.do === 'submit' ? <><Handle type="source" id="ok" position={Position.Right} style={{ top: '26%' }} className="ok" /><Handle type="source" id="no" position={Position.Right} style={{ top: '74%' }} className="no" /><Handle type="source" id="then" position={Position.Bottom} /></> : a.do === 'navigate' || a.do === 'back' ? null : <Handle type="source" id="out" position={Position.Right} />}</button>;
}
function PlusNode({ data }: NodeProps) {
  const { lane, at } = data as { lane: Lane; at: number }, d = useDrop(STEP, insert(lane, at));
  return <button type="button" {...d.on} className={`fplus${d.over ? ' over' : ''}`} aria-label="Add a step" onClick={(e) => ui({ asking: { lane, at, x: e.clientX, y: e.clientY } })}><Handle type="target" id="in" position={Position.Left} /><I n="plus" s={20} /></button>;
}
function ScreenNode({ data }: NodeProps) {
  const { s, list, at } = data as { s: Screen; list: Trigger[]; at: number[] }, d = useDrop(SOURCE, (v) => loadOn(s.id, v));
  return <div {...d.on} className={`fscreen${d.over ? ' over' : ''}`}><Handle type="target" id="in" position={Position.Left} style={{ top: 34 }} /><header><I n="phone" s={18} /><b>{s.title || s.id}</b></header>
    {list.map((t, i) => <div key={i} className="ftrig" style={{ top: 70 + at[i] * H }}><I n={t.icon} s={16} w={1.8} /><span><b>{t.name}</b>{t.when ? <small>{t.when}</small> : null}</span><Handle type="source" id={`t${i}`} position={Position.Right} /></div>)}<div style={{ height: 70 + (at.at(-1) ?? 0) * H + H - 20 }} /></div>;
}
function DataNode({ data }: NodeProps) {
  const { key, source } = data as { key: string; source: string }, src = useStore((s) => s.draft!.sources.find((x) => x.name === source)), c = useFlowUi((s) => s.chosen), f = src ? fieldsOf(src.sample) : [];
  return <button type="button" className={`fstep fdata${c?.kind === 'data' && c.key === key ? ' on' : ''}`} onClick={() => ui({ chosen: { kind: 'data', key } })}><i><I n="data" s={20} /></i><span><b>{source}</b><small>{src ? `GET ${src.path}` : 'Not in this project'}</small><small className="ff">{f.slice(0, 4).map((x) => x.name).join(', ')}{f.length > 4 ? '…' : ''}</small></span><Handle type="source" id="out" position={Position.Right} /></button>;
}
function AddData({ data }: NodeProps) {
  const id = useFlowUi((s) => s.screen)!, d = useDrop(SOURCE, (v) => loadOn(id, v));
  return <button type="button" {...d.on} className={`fadd${d.over ? ' over' : ''}`} onClick={(e) => ui({ asking: { data: true, x: e.clientX, y: e.clientY } })}><I n="plus" s={17} />{(data as { some: boolean }).some ? 'Load more data' : 'Load data from your API'}</button>;
}
function Wire({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data }: EdgeProps) {
  const d = data as { lane?: Lane; at?: number; label?: string; open?: boolean; data?: boolean }, [path, x, y] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, curvature: 0.35 }), tone = d.label === 'Works' ? ' ok' : d.label === 'Fails' ? ' no' : '';
  const drop = useDrop(STEP, d.lane ? insert(d.lane, d.at!) : () => {});
  return <><BaseEdge id={id} path={path} interactionWidth={18} className={`wire${d.open ? ' open' : ''}${d.data ? ' data' : ''}${tone}`} /><EdgeLabelRenderer>
    {d.label ? <span className={`wlabel${tone}`} style={{ transform: `translate(-50%, -50%) translate(${d.data ? x : sourceX + 34}px, ${d.data ? y : sourceY - 12}px)` }}>{d.label}</span> : null}
    {d.lane ? <button type="button" {...drop.on} className={`wplus nodrag nopan${drop.over ? ' over' : ''}`} aria-label="Add a step here" style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)` }} onClick={(e) => ui({ asking: { lane: d.lane!, at: d.at!, x: e.clientX, y: e.clientY } })}><I n="plus" s={14} w={2.5} /></button> : null}</EdgeLabelRenderer></>;
}
const nodeTypes = { step: StepNode, plus: PlusNode, screen: ScreenNode, data: DataNode, adddata: AddData }, edgeTypes = { wire: Wire };

function Ask({ children, x, y }: { children: ReactNode; x: number; y: number }) {
  const close = () => ui({ asking: undefined });
  useEffect(() => { const d = (e: Event) => { if (!(e.target as HTMLElement).closest('.fask')) close(); }, k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); }; window.addEventListener('pointerdown', d, true); window.addEventListener('keydown', k); return () => { window.removeEventListener('pointerdown', d, true); window.removeEventListener('keydown', k); }; }, []);
  return <div className="fask" style={{ left: Math.max(8, Math.min(x + 12, innerWidth - 300)), top: Math.max(8, Math.min(y - 40, innerHeight - 520)) }}>{children}</div>;
}

function Steps() {
  const draft = useStore((s) => s.draft)!, id = useFlowUi((s) => s.screen)!, ask = useFlowUi((s) => s.asking), flow = useReactFlow(), g = useMemo(() => build(draft, id), [draft, id]), [moved, setMoved] = useState<Record<string, { x: number; y: number }>>({}), [sizes, setSizes] = useState<Record<string, { width: number; height: number }>>({});
  useEffect(() => { setMoved({}); const t = setTimeout(() => void flow.fitView({ padding: 0.12, maxZoom: 1, duration: 250 }), 60); return () => clearTimeout(t); }, [id]);
  const nodes = g.nodes.map((n) => ({ ...n, measured: sizes[n.id], position: moved[n.id] ? { x: n.position.x + moved[n.id].x, y: n.position.y + moved[n.id].y } : n.position })), screen = draft.screens[id];
  return <><ReactFlow nodes={nodes} edges={g.edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} minZoom={0.2} maxZoom={1.6} fitView fitViewOptions={{ padding: 0.12, maxZoom: 1 }} panOnScroll zoomOnScroll={false} zoomActivationKeyCode={['Meta', 'Control']} zoomOnDoubleClick={false} deleteKeyCode={null} nodesConnectable={false} elementsSelectable={false} attributionPosition="bottom-right"
      onNodesChange={(cs) => { for (const c of cs) if (c.type === 'dimensions' && c.dimensions) setSizes((m) => ({ ...m, [c.id]: c.dimensions! })); else if (c.type === 'position' && c.position) { const o = g.nodes.find((n) => n.id === c.id)?.position; if (o) setMoved((m) => ({ ...m, [c.id]: { x: c.position!.x - o.x, y: c.position!.y - o.y } })); } }} onPaneClick={() => ui({ chosen: undefined })}>
      <Background variant={BackgroundVariant.Dots} gap={24} size={1.6} color="var(--dots)" /><Controls showInteractive={false} position="bottom-right" /></ReactFlow>
    {ask && 'lane' in ask ? <Ask x={ask.x} y={ask.y}><Choose screen={screen} onPick={(a) => insert(ask.lane, ask.at)(JSON.stringify(a))} onClose={() => ui({ asking: undefined })} /></Ask> : ask ? <Ask x={ask.x} y={ask.y}><div className="choose"><header><b>Which data?</b><IconButton icon="close" label="Close" onClick={() => ui({ asking: undefined })} /></header>{draft.sources.map((s) => <button key={s.name} type="button" onClick={() => { loadOn(id, s.name); ui({ asking: undefined }); }}><I n="data" s={18} /><span><b>{s.name}</b><small>GET {s.path}</small></span></button>)}<button type="button" onClick={() => { ui({ asking: undefined }); window.dispatchEvent(new CustomEvent('panelark-open', { detail: 'data' })); }}><I n="plus" s={18} /><span><b>New data</b><small>Name an address of your API</small></span></button></div></Ask> : null}</>;
}
export const FlowCanvas = () => <ReactFlowProvider><Steps /></ReactFlowProvider>;

export function FlowLeft() {
  const draft = useStore((s) => s.draft)!, id = useFlowUi((s) => s.screen)!, s = draft.screens[id], drag = (kind: string, v: string) => ({ draggable: true, onDragStart: (e: DragEvent) => { e.dataTransfer.setData(kind, v); e.dataTransfer.effectAllowed = 'copy'; } });
  const start: Partial<Record<Action['do'], object>> = { navigate: { to: '' }, toast: { text: 'Done' }, openUrl: { url: 'https://' }, submit: { endpoint: draft.endpoints[0]?.name ?? '' }, setState: { name: Object.keys(s?.state ?? {})[0] ?? '', value: true }, native: { name: draft.app.natives?.[0] ?? '' }, openSheet: { sheet: s?.layout.children?.find((c) => c.type === 'sheet')?.id ?? '' } };
  return <aside className="side left"><div className="scroll"><section><h3>Screen</h3>{Object.values(draft.screens).map((x) => <div key={x.id} className={`srow${x.id === id ? ' on' : ''}`}><button type="button" onClick={() => ui({ screen: x.id, chosen: undefined })}><I n="phone" s={16} w={1.8} /><span>{x.title || x.id}</span></button></div>)}</section>
    <section><h3>Data</h3>{draft.sources.map((x) => <button key={x.name} type="button" className="fitem" {...drag(SOURCE, x.name)} onClick={() => loadOn(id, x.name)}><I n="data" s={17} />{x.name}</button>)}<Button kind="plain" icon="plus" onClick={() => window.dispatchEvent(new CustomEvent('panelark-open', { detail: 'data' }))}>New data or endpoint</Button></section>
    <section><h3>Steps</h3>{KINDS.map((k) => <button key={k.do} type="button" className="fitem" title={k.about} {...drag(STEP, JSON.stringify({ do: k.do, ...start[k.do] }))}><I n={k.icon} s={17} />{k.name}</button>)}<p className="tip">Drag a step onto a plus. Or click any plus to choose one.</p></section></div></aside>;
}

export function FlowRight() {
  const draft = useStore((s) => s.draft)!, id = useFlowUi((s) => s.screen)!, c = useFlowUi((s) => s.chosen), screen = draft.screens[id], { edit } = useStore.getState(), [url, setUrl] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  let body: ReactNode = <div className="nothing"><I n="bolt" s={28} w={1.6} /><h3>How this screen works</h3><p>Data comes in from your API on the left. On the right you see what happens after each tap, step by step.</p><dl><div><dt>Add a step</dt><dd>Press a plus, or drag one in</dd></div><div><dt>Change a step</dt><dd>Click it</dd></div><div><dt>Remove a step</dt><dd>Click it, press Delete</dd></div><div><dt>Move things</dt><dd>Drag them. It does not change the app</dd></div></dl><small>Everything here is the same as Actions in Design. Change it in either place.</small></div>;
  if (c?.kind === 'step') {
    let list: any = c.lane.node ? find(screen, c.lane.node)?.on : screen.on; for (const k of c.lane.path) list = list?.[k]; const a = (list as Action[] | undefined)?.[c.at];
    if (a) { const look = lookupsFor(draft, screen, (c.lane.node && find(screen, c.lane.node)) || screen.layout); body = <><div className="phead"><I n={KINDS.find((k) => k.do === a.do)?.icon ?? 'bolt'} /><div><b>Step {c.at + 1}</b><small>{inWords(a, draft)}</small></div></div><div className="scroll"><section><Actions key={c.lane.path.join() + c.at} only list={[a]} screen={screen} look={look} onChange={(l) => (l[0] ? setStep(c.lane, c.at, l[0]) : removeChosen())} />{a.do === 'submit' ? <p className="tip">Your backend gets these values as JSON. What happens next depends on its answer: <b>Works</b> for a status from 200 to 299, <b>Fails</b> for anything else.</p> : null}</section></div></>; }
  } else if (c?.kind === 'data' && screen.data?.[c.key]) {
    const ref = screen.data[c.key], i = draft.sources.findIndex((s) => s.name === ref.source), src = draft.sources[i], look = lookupsFor(draft, screen, screen.layout);
    const get = async () => { setBusy(true); setNote(''); try { const r = await fetch(url, { headers: { Accept: 'application/json' } }); if (!r.ok) throw new Error(`Your API answered with status ${r.status}.`); const v = await r.json(); edit((d) => { d.sources[i].sample = v; }); setNote('The example is updated.'); } catch (e) { setNote(e instanceof TypeError ? 'The browser could not read that address. Many APIs allow only apps. Open it yourself and paste the answer below.' : (e as Error).message); } setBusy(false); };
    body = <><div className="phead"><I n="data" /><div><b>{ref.source}</b><small>On this screen: data.{c.key}</small></div><IconButton icon="trash" label="Stop loading it here" onClick={removeChosen} /></div><div className="scroll">
      {src ? <section><h3>Address</h3><Row label="GET"><input aria-label="Path" className="mono" value={src.path} onChange={(e) => edit((d) => { d.sources[i].path = e.target.value; }, `sp${i}`)} /></Row><p className="tip">The part after your API’s address. The app knows the rest.</p></section> : null}
      <section><h3>Send with it</h3><Values value={ref.params ?? {}} look={look} onChange={(v) => edit((d) => { const r = d.screens[id].data![c.key]; if (v) r.params = v; else delete r.params; }, `fp:${c.key}`)} /></section>
      <section><h3>What people see</h3>{([['loading', 'While loading', 'Loading…'], ['empty', 'If empty', 'Nothing here yet.'], ['error', 'If it fails', 'This could not be loaded.']] as const).map(([k, l, h]) => <Row key={k} label={l}><input aria-label={l} value={ref[k] ?? ''} placeholder={h} onChange={(e) => edit((d) => { const r = d.screens[id].data![c.key]; if (e.target.value) r[k] = e.target.value; else delete r[k]; }, `fd:${c.key}:${k}`)} /></Row>)}</section>
      {src ? <section><h3>Example answer</h3><div className="fetch"><input aria-label="Full address" className="mono" placeholder="https://api.example.com/products" value={url} onChange={(e) => setUrl(e.target.value)} /><Button busy={busy} disabled={!/^https?:\/\//.test(url)} onClick={get}>Get</Button></div>{note ? <p className="tip" role="status">{note}</p> : null}<Sample key={JSON.stringify(src.sample).length + ref.source} value={src.sample} onChange={(v) => edit((d) => { d.sources[i].sample = v; }, `sv${i}`)} /><p className="tip">Only for designing. It is never published.</p></section> : null}</div></>;
  }
  return <aside className="side right">{body}</aside>;
}
