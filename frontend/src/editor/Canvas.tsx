import { Background, BackgroundVariant, BaseEdge, Controls, EdgeLabelRenderer, Handle, MarkerType, MiniMap, Panel, Position, ReactFlow, ReactFlowProvider, getSmoothStepPath, useReactFlow, useStore as useFlow, useUpdateNodeInternals } from '@xyflow/react';
import type { Connection, Edge, EdgeProps, Node as FlowNode, NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/base.css';
import { COMPONENTS, arrows } from '@panelark/format';
import { create } from 'zustand';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { act, arrowId, connect, connectNew, copy, duplicate, nudge, paste, removeSelected, setProp, useStore, wrapIn } from '../lib/store.ts';
import { I } from '../lib/ui.tsx';
import { ArrowPop } from './Right.tsx';
import { find, sampleScope } from '../lib/tree.ts';
import { ScreenView } from './ScreenView.tsx';
import { startDrag } from './dnd.ts';

export const FRAME_W = 360, FRAME_H = 740;
const TAPPABLE = (t: string) => !!COMPONENTS[t]?.tappable;

/** Only one component in the whole canvas shows its dots because of the pointer. */
const useHover = create<{ at?: [string, string] }>(() => ({}));
interface Spot { id: string; l: number; t: number; r: number; b: number }
type Side = 'r' | 'l' | 't' | 'b';
const SIDES: Record<Side, Position> = { r: Position.Right, l: Position.Left, t: Position.Top, b: Position.Bottom };
const nodeOf = (handle: string) => handle.slice(0, handle.lastIndexOf('|'));

/** The words of a component that can be typed straight on the canvas. Text that comes from data is changed on the right. */
const WORDS: Record<string, string> = { text: 'text', button: 'text', badge: 'text', topBar: 'title', textField: 'label', switch: 'label', checkbox: 'label', select: 'label' };
export const useCanvas = create<{ typing?: { screen: string; node: string }; menu?: { x: number; y: number; screen: string; node?: string } }>(() => ({}));
function typeOn(screen: string, node: string) {
  // A double-click also marks a word on the page, and then Copy would copy that word.
  getSelection()?.removeAllRanges();
  const n = find(useStore.getState().draft!.screens[screen], node), k = n && WORDS[n.type], v = k && n!.props?.[k];
  if (k && !(typeof v === 'string' && v.includes('{{'))) useCanvas.setState({ typing: { screen, node }, menu: undefined }); else window.dispatchEvent(new CustomEvent('panelark-edit-text'));
}
function Typing({ screen, node, box }: { screen: string; node: string; box: HTMLElement }) {
  const n = useStore((s) => find(s.draft!.screens[screen], node)), { getZoom } = useReactFlow(), [place, setPlace] = useState<Record<string, string | number>>(), ref = useRef<HTMLTextAreaElement>(null), k = WORDS[n?.type ?? ''], value = String(n?.props?.[k] ?? ''), was = useRef(value);
  useLayoutEffect(() => { const el = box.querySelector<HTMLElement>(`[data-nid="${CSS.escape(node)}"]:not([data-copy])`); if (!el) return; const z = getZoom(), a = box.getBoundingClientRect(), r = el.getBoundingClientRect(), t = [...el.querySelectorAll<HTMLElement>('*')].find((x) => x.childNodes.length === 1 && x.firstChild?.nodeType === 3) ?? el, c = getComputedStyle(t);
    setPlace({ left: (r.left - a.left) / z - 6, top: (r.top - a.top) / z - 4, width: Math.max(r.width / z, 120) + 12, minHeight: r.height / z + 8, fontSize: c.fontSize, fontWeight: c.fontWeight, lineHeight: c.lineHeight, letterSpacing: c.letterSpacing, textAlign: n?.type === 'button' ? 'center' : c.textAlign }); }, [node]);
  useEffect(() => { ref.current?.focus(); ref.current?.select(); }, [!!place]);
  const end = () => useCanvas.setState({ typing: undefined });
  if (!n || !place) return null;
  return <textarea ref={ref} className="typing nodrag nopan" style={place} rows={1} aria-label="Text" value={value} onChange={(e) => setProp(screen, node, k, e.target.value)} onBlur={end} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') { setProp(screen, node, k, was.current); end(); } else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); end(); } }} />;
}

const Frame = memo(function Frame({ id }: NodeProps) {
  const draft = useStore((s) => s.draft)!, pick = useStore((s) => s.pick), select = useStore((s) => s.select), screen = draft.screens[id];
  const typing = useCanvas((c) => (c.typing?.screen === id ? c.typing.node : undefined)), ref = useRef<HTMLDivElement>(null), update = useUpdateNodeInternals(), { getZoom } = useReactFlow();
  const [spots, setSpots] = useState<Spot[]>([]), hover = useHover((h) => (h.at?.[0] === id ? h.at[1] : undefined)), setHover = (n?: string) => { if (n !== hover || !n) useHover.setState((h) => (n ? { at: [id, n] } : h.at?.[0] === id ? { at: undefined } : h)); };
  const mine = pick?.screen === id, selected = mine ? pick.nodes : [];
  const sources = useMemo(() => [...new Set(arrows(draft.screens).filter((a) => a.from === id).map((a) => a.node))], [draft.screens, id]);
  const el = (n: string) => ref.current?.querySelector<HTMLElement>(`[data-nid="${CSS.escape(n)}"]:not([data-copy])`);
  const lone = selected.length === 1 && TAPPABLE(el(selected[0])?.dataset.type ?? '') ? selected[0] : undefined;
  const measure = useCallback(() => {
    const box = ref.current?.getBoundingClientRect(), z = getZoom(); if (!box) return;
    const next = [...new Set([...sources, ...(lone ? [lone] : []), ...(hover ? [hover] : [])])].flatMap((n) => { const r = el(n)?.getBoundingClientRect(); return r ? [{ id: n, l: Math.round((r.left - box.left) / z), t: Math.round((r.top - box.top) / z), r: Math.round((r.right - box.left) / z), b: Math.round((r.bottom - box.top) / z) }] : []; });
    setSpots((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  }, [sources, lone, hover, getZoom]);
  /** Shows the dots on whatever can be tapped under the pointer. They stay while the pointer moves from the edge to a dot. */
  const over = (e: PointerEvent) => {
    if (e.buttons) return; const t = e.target as HTMLElement; if (t.closest('.dot')) return;
    let n = t.closest<HTMLElement>('[data-nid]'); while (n && (n.dataset.copy || !TAPPABLE(n.dataset.type ?? '') || n.dataset.nid === screen.layout.id)) n = n.parentElement?.closest<HTMLElement>('[data-nid]') ?? null;
    if (n) { setHover(n.dataset.nid); return; }
    const r = hover ? el(hover)?.getBoundingClientRect() : undefined; if (r && e.clientX > r.left - 16 && e.clientX < r.right + 16 && e.clientY > r.top - 16 && e.clientY < r.bottom + 16) return;
    setHover(undefined);
  };
  useLayoutEffect(measure, [draft, measure]);
  useEffect(() => { const o = new ResizeObserver(measure); if (ref.current) o.observe(ref.current); return () => o.disconnect(); }, [measure]);
  useEffect(() => { update(id); }, [spots, id, update]);
  if (!screen) return null;
  const down = (e: PointerEvent, node: string) => {
    if (e.button !== 0) return; e.stopPropagation();
    if (draft.layers?.[`${id}/${node}`]?.locked) return;
    const now = useStore.getState().pick;
    if (e.shiftKey || e.metaKey || e.ctrlKey) { const had = now?.screen === id ? now.nodes : []; select({ screen: id, nodes: had.includes(node) ? had.filter((n) => n !== node) : [...had, node] }); return; }
    const root = node === screen.layout.id;
    if (!(now?.screen === id && now.nodes.includes(node))) select({ screen: id, nodes: root ? [] : [node] });
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (!root) startDrag(e, { kind: 'move', screen: id, id: node, label: COMPONENTS[(e.currentTarget as HTMLElement).dataset.type ?? '']?.label ?? node }, () => select({ screen: id, nodes: [node] }));
  };
  return (
    <div className={`frame${mine && !selected.length ? ' picked' : ''}`} data-screen={id}>
      <div className="frame-name" title="Drag to move the screen"><b>{screen.title || id}</b>{draft.app.start === id ? <span>Start</span> : null}</div>
      <div className="frame-body nodrag" ref={ref} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); const n = (e.target as HTMLElement).closest<HTMLElement>('[data-nid]')?.dataset.nid, own = n === screen.layout.id ? undefined : n; const now = useStore.getState().pick; if (!(own && now?.screen === id && now.nodes.includes(own))) select({ screen: id, nodes: own ? [own] : [] }); useCanvas.setState({ menu: { x: e.clientX, y: e.clientY, screen: id, node: own } }); }} style={{ width: FRAME_W, minHeight: FRAME_H }} onPointerMove={over} onPointerLeave={(e) => { if (!e.buttons && !(e.relatedTarget as HTMLElement | null)?.closest?.('.dot')) setHover(undefined); }}>
        {(Object.keys(SIDES) as Side[]).map((k) => <Handle key={k} type="target" position={SIDES[k]} id={`in-${k}`} className={`hit-target at-${k}`} />)}
        <div className="frame-clip"><ScreenView grow screen={screen} scope={sampleScope(draft, screen)} ctx={{ theme: draft.app.theme, screen: id, edit: { selected, hidden: (n) => !!draft.layers?.[`${id}/${n}`]?.hidden, onDown: down, onDouble: (n) => typeOn(id, n) } }} /></div>
        {typing && ref.current ? <Typing key={typing} screen={id} node={typing} box={ref.current} /> : null}
        {spots.flatMap((p) => (Object.keys(SIDES) as Side[]).map((k) => { const live = p.id === (hover ?? lone); return <Handle key={p.id + k} type="source" position={SIDES[k]} id={`${p.id}|${k}`} className={`dot${live ? ' live' : ''}`} style={{ left: k === 'l' ? p.l : k === 'r' ? p.r : (p.l + p.r) / 2, top: k === 't' ? p.t : k === 'b' ? p.b : (p.t + p.b) / 2, right: 'auto', bottom: 'auto' }} title={live ? 'Drag to a screen' : undefined} />; }))}
      </div>
    </div>
  );
});

function Arrow({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, markerEnd, data }: EdgeProps) {
  const on = useStore((s) => s.edge === id), zoom = useFlow((s) => s.transform[2]), [path, x, y] = getSmoothStepPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, borderRadius: 22 });
  return <><BaseEdge id={id} path={path} markerEnd={markerEnd} interactionWidth={22} className={`arrow${on ? ' on' : ''}${data?.tab ? ' tab' : ''}`} />
    <circle cx={sourceX} cy={sourceY} r={6} className="arrow-start" />
    {on ? <EdgeLabelRenderer><div className="arrowpop nodrag nopan nowheel" style={{ transform: `translate(${x}px, ${y}px) scale(${1 / zoom}) translate(-50%, 14px)` }}><ArrowPop id={id} /></div></EdgeLabelRenderer> : null}</>;
}

/** Shown when an arrow is dropped on empty space. */
function DropMenu({ at, onClose }: { at: { x: number; y: number; from: string; node: string; flow: { x: number; y: number } }; onClose(): void }) {
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }, d = (e: Event) => { if (!(e.target as HTMLElement).closest('.dropmenu')) onClose(); }; window.addEventListener('keydown', k); window.addEventListener('pointerdown', d, true); return () => { window.removeEventListener('keydown', k); window.removeEventListener('pointerdown', d, true); }; }, []);
  const go = (run: () => void) => () => { onClose(); run(); };
  return <div className="dropmenu" role="menu" style={{ left: Math.min(at.x, innerWidth - 250), top: Math.min(at.y, innerHeight - 260) }}><b>When it is tapped</b>
    <button type="button" role="menuitem" onClick={go(() => connectNew(at.from, at.node, at.flow))}><I n="plus" />Open a new screen here</button>
    <button type="button" role="menuitem" onClick={go(() => act(at.from, at.node, { do: 'back' }))}><I n="undo" />Go back</button>
    <button type="button" role="menuitem" onClick={go(() => act(at.from, at.node, { do: 'toast', text: 'Done' }))}><I n="info" />Show a message</button>
    <button type="button" role="menuitem" onClick={go(() => act(at.from, at.node, { do: 'openUrl', url: 'https://' }))}><I n="link" />Open a web page</button></div>;
}
/** What people expect behind the right mouse button. */
function Menu({ at }: { at: { x: number; y: number; screen: string; node?: string } }) {
  const box = useRef<HTMLDivElement>(null), close = () => useCanvas.setState({ menu: undefined }), type = at.node ? find(useStore.getState().draft!.screens[at.screen], at.node)?.type ?? '' : '';
  useEffect(() => { box.current?.querySelector('button')?.focus({ preventScroll: true }); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); const l = [...box.current!.querySelectorAll('button')], i = l.indexOf(document.activeElement as HTMLButtonElement); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus(); } }, d = (e: Event) => { if (!box.current?.contains(e.target as globalThis.Node)) close(); }; window.addEventListener('keydown', k, true); window.addEventListener('pointerdown', d, true); window.addEventListener('wheel', close, { passive: true }); return () => { window.removeEventListener('keydown', k, true); window.removeEventListener('pointerdown', d, true); window.removeEventListener('wheel', close); }; }, []);
  const item = (icon: string, name: string, run: () => void, keys = '') => <button type="button" role="menuitem" onClick={() => { close(); run(); }}><I n={icon} s={16} />{name}<kbd>{keys}</kbd></button>, mod = /Mac/.test(navigator.platform) ? '⌘' : 'Ctrl ';
  return <div ref={box} className="dropmenu rmenu" role="menu" style={{ left: Math.min(at.x, innerWidth - 250), top: Math.max(8, Math.min(at.y, innerHeight - (at.node ? 400 : 110))) }}>{at.node ? <>
    {WORDS[type] ? item('text', 'Edit text', () => typeOn(at.screen, at.node!), 'Double-click') : null}{item('copy', 'Copy', () => { copy(); }, `${mod}C`)}{item('plus', 'Duplicate', duplicate, `${mod}D`)}{item('download', 'Paste after', paste, `${mod}V`)}<hr />
    {item('up', 'Move up', () => nudge(-1), '↑')}{item('down', 'Move down', () => nudge(1), '↓')}<hr />{item('row', 'Put in a row', () => wrapIn('row'))}{item('column', 'Put in a column', () => wrapIn('column'))}{item('card', 'Put in a card', () => wrapIn('card'))}<hr />{item('trash', 'Delete', removeSelected, 'Delete')}</>
    : <>{item('download', 'Paste here', paste, `${mod}V`)}{item('eye', 'Fit this screen', () => window.dispatchEvent(new CustomEvent('panelark-fit', { detail: at.screen })))}</>}</div>;
}
/** The size of the canvas. Click for full size, click again to see every screen. */
function Zoom() { const z = useFlow((s) => s.transform[2]), { zoomTo, fitView } = useReactFlow(); return <Panel position="bottom-right" className="zoomed"><button type="button" title="Full size, or all screens" onClick={() => void (Math.abs(z - 1) < 0.01 ? fitView({ padding: 0.12, duration: 300, maxZoom: 1 }) : zoomTo(1, { duration: 300 }))}>{Math.round(z * 100)}%</button></Panel>; }
const nodeTypes = { frame: Frame }, edgeTypes = { arrow: Arrow };

/** Marks the screen an arrow would be connected to. */
function aim(e?: globalThis.PointerEvent) {
  const hit = e && document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-screen]');
  document.querySelectorAll('.frame.aimed').forEach((f) => { if (f !== hit) f.classList.remove('aimed'); }); hit?.classList.add('aimed');
}

function Flow() {
  const draft = useStore((s) => s.draft)!, edit = useStore((s) => s.edit), select = useStore((s) => s.select), selectEdge = useStore((s) => s.selectEdge), edge = useStore((s) => s.edge);
  const menu = useCanvas((c) => c.menu); useEffect(() => () => useCanvas.setState({ typing: undefined, menu: undefined }), []);
  const [moving, setMoving] = useState<Record<string, { x: number; y: number }>>({}), flow = useReactFlow(), [drop, setDrop] = useState<Parameters<typeof DropMenu>[0]['at']>(), [sizes, setSizes] = useState<Record<string, { width: number; height: number }>>({});
  const nodes = useMemo<FlowNode[]>(() => Object.keys(draft.screens).map((id) => ({ id, type: 'frame', position: moving[id] ?? draft.positions[id] ?? { x: 0, y: 0 }, data: {}, dragHandle: '.frame-name', measured: sizes[id] })), [draft.screens, draft.positions, moving, sizes]);
  const edges = useMemo<Edge[]>(() => arrows(draft.screens).filter((a) => draft.screens[a.to]).map((a) => { const id = arrowId(a), on = id === edge, p = draft.positions[a.from] ?? { x: 0, y: 0 }, q = draft.positions[a.to] ?? { x: 0, y: 0 }, dx = q.x - p.x, dy = q.y - p.y;
    // The arrow leaves on the side that faces the other screen.
    const [from, to]: [Side, Side] = Math.abs(dx) < FRAME_W && Math.abs(dy) > FRAME_H * 0.6 ? (dy > 0 ? ['b', 't'] : ['t', 'b']) : dx >= 0 ? ['r', 'l'] : ['l', 'r'];
    return { id, source: a.from, sourceHandle: `${a.node}|${from}`, target: a.to, targetHandle: `in-${to}`, type: 'arrow', data: { tab: a.tab !== undefined }, zIndex: on ? 20 : 10, markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16, color: 'var(--blue)' } }; }), [draft.screens, draft.positions, edge]);
  // Show every screen as soon as their sizes are known.
  const ready = Object.keys(sizes).length >= Object.keys(draft.screens).length, shown = useRef(false);
  useEffect(() => { if (ready && !shown.current) { shown.current = true; requestAnimationFrame(() => void flow.fitView({ padding: 0.12, maxZoom: 1 })); } }, [ready, flow]);
  useEffect(() => {
    const go = (e: Event) => { const id = (e as CustomEvent).detail as string | undefined; void flow.fitView({ nodes: id ? [{ id }] : undefined, padding: id ? 0.25 : 0.12, duration: 350, maxZoom: 1 }); };
    window.addEventListener('panelark-fit', go); return () => window.removeEventListener('panelark-fit', go);
  }, [flow]);
  return (<>
    <ReactFlow
      nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} fitView fitViewOptions={{ padding: 0.12, maxZoom: 1 }} minZoom={0.1} maxZoom={2.5}
      panOnScroll zoomOnScroll={false} zoomOnPinch zoomActivationKeyCode={['Meta', 'Control']} panOnDrag={[0, 1, 2]} selectionOnDrag={false} selectNodesOnDrag={false} deleteKeyCode={null} connectionRadius={30} zoomOnDoubleClick={false}
      onNodesChange={(cs) => { for (const c of cs) if (c.type === 'position' && c.position) setMoving((m) => ({ ...m, [c.id]: c.position! })); else if (c.type === 'dimensions' && c.dimensions) setSizes((m) => (m[c.id]?.width === c.dimensions!.width && m[c.id]?.height === c.dimensions!.height ? m : { ...m, [c.id]: c.dimensions! })); }}
      onNodeDragStop={(_e, n) => { edit((d) => { d.positions[n.id] = { x: Math.round(n.position.x), y: Math.round(n.position.y) }; }); setMoving({}); }}
      onNodeClick={(e, n) => { if ((e.target as HTMLElement).closest('.frame-name')) select({ screen: n.id, nodes: [] }); }}
      onPaneMouseMove={(e) => { if (!e.buttons && useHover.getState().at) useHover.setState({ at: undefined }); }}
      onPaneClick={() => { select(undefined); selectEdge(undefined); }} onEdgeClick={(_e, x) => selectEdge(x.id)}
      onConnect={(c: Connection) => { if (c.source && c.target && c.sourceHandle) connect(c.source, nodeOf(c.sourceHandle), c.target); }}
      onConnectStart={() => { setDrop(undefined); window.addEventListener('pointermove', aim); }}
      onConnectEnd={(e, st) => {
        window.removeEventListener('pointermove', aim); aim();
        if (st.isValid || !st.fromNode || !st.fromHandle?.id || !('clientX' in e)) return;
        const node = nodeOf(st.fromHandle.id), under = document.elementFromPoint(e.clientX, e.clientY), hit = under?.closest<HTMLElement>('[data-screen]')?.dataset.screen;
        if (hit) { if (hit !== st.fromNode.id) connect(st.fromNode.id, node, hit); }
        else if (under?.closest('.react-flow')) setDrop({ x: e.clientX, y: e.clientY, from: st.fromNode.id, node, flow: flow.screenToFlowPosition({ x: e.clientX, y: e.clientY }) });
      }}
      isValidConnection={(c) => c.source !== c.target} proOptions={{ hideAttribution: false }} attributionPosition="bottom-right"
      connectionLineStyle={{ stroke: 'var(--blue)', strokeWidth: 3 }}
    >
      <Background variant={BackgroundVariant.Dots} gap={24} size={1.6} color="var(--dots)" />
      <MiniMap pannable zoomable position="bottom-left" nodeColor="var(--paper)" nodeStrokeColor="var(--line-strong)" nodeStrokeWidth={14} nodeBorderRadius={40} maskColor="var(--mask)" />
      <Controls showInteractive={false} position="bottom-right" fitViewOptions={{ padding: 0.12, duration: 300 }} />
      <Zoom />
    </ReactFlow>{menu ? <Menu key={`${menu.x},${menu.y}`} at={menu} /> : null}{drop ? <DropMenu at={drop} onClose={() => setDrop(undefined)} /> : null}</>
  );
}
export const Canvas = () => <ReactFlowProvider><Flow /></ReactFlowProvider>;
