import { produce } from 'immer';
import { create } from 'zustand';
import { arrows, emptyScreen, walk } from '@panelark/format';
import type { Action, Draft, Json, Node, Style } from '@panelark/format';
import { api, ApiError } from './api.ts';
import type { ProjectInfo } from './api.ts';
import { copyText } from './ui.tsx';
import { atPath, copyInto, find, freshId, holds, idsIn, make, parentOf } from './tree.ts';

export interface Pick { screen: string; nodes: string[] }
export type SaveState = 'saved' | 'waiting' | 'saving' | 'failed' | 'conflict';
interface State {
  info?: ProjectInfo; draft?: Draft; past: Draft[]; future: Draft[]; pick?: Pick; edge?: string; save: SaveState; saveError?: string; message?: string;
  open(id: string): Promise<void>; close(): void;
  edit(run: (d: Draft) => void, group?: string): void; undo(): void; redo(): void; flush(): Promise<boolean>;
  select(p?: Pick): void; selectEdge(id?: string): void; say(m?: string): void;
}

let group = '', groupAt = 0, timer: ReturnType<typeof setTimeout> | undefined, saving: Promise<boolean> | undefined;

export const useStore = create<State>((set, get) => ({
  past: [], future: [], save: 'saved',
  async open(id) {
    const { draft, ...info } = await api.project(id);
    group = ''; set({ info, draft, past: [], future: [], pick: undefined, edge: undefined, save: 'saved', saveError: undefined });
  },
  close() { void get().flush(); set({ info: undefined, draft: undefined, past: [], future: [], pick: undefined, edge: undefined }); },
  edit(run, g = '') {
    const { draft, past } = get(); if (!draft) return;
    const next = produce(draft, run); if (next === draft) return;
    // Typing in one field is one step to undo.
    const join = g !== '' && g === group && Date.now() - groupAt < 1200; group = g; groupAt = Date.now();
    set({ draft: next, past: join ? past : [...past.slice(-99), draft], future: [] }); later();
  },
  undo() { const { past, draft, future } = get(); if (!past.length || !draft) return; group = ''; set({ draft: past.at(-1), past: past.slice(0, -1), future: [draft, ...future], edge: undefined }); tidy(); later(); },
  redo() { const { past, draft, future } = get(); if (!future.length || !draft) return; group = ''; set({ draft: future[0], past: [...past, draft], future: future.slice(1), edge: undefined }); tidy(); later(); },
  async flush() {
    clearTimeout(timer); if (saving) await saving;
    const { info, draft, save } = get(); if (!info || !draft || save === 'saved') return save !== 'conflict'; if (save === 'conflict') return false;
    set({ save: 'saving' });
    saving = api.save(info.id, info.rev, draft).then((i) => { const now = get(); if (now.info?.id !== info.id) return true; const same = now.draft === draft; set({ info: { ...info, ...i }, save: same ? 'saved' : 'waiting', saveError: undefined }); if (!same) later(); return true; })
      .catch((e) => { if (get().info?.id === info.id) set({ save: e instanceof ApiError && e.code === 'changed-elsewhere' ? 'conflict' : 'failed', saveError: e.message }); return false; })
      .finally(() => { saving = undefined; });
    return saving;
  },
  select(p) { set({ pick: p?.nodes.length || p ? p : undefined, edge: undefined }); },
  selectEdge(id) { set({ edge: id, pick: undefined }); },
  say(m) { set({ message: m }); if (m) setTimeout(() => { if (get().message === m) set({ message: undefined }); }, 3500); },
}));

function later() { const s = useStore.getState(); if (s.save === 'conflict') return; useStore.setState({ save: 'waiting' }); clearTimeout(timer); timer = setTimeout(() => void useStore.getState().flush(), 700); }
/** After undo, forget a selection that no longer exists. */
function tidy() { const { pick, draft } = useStore.getState(); if (!pick || !draft) return; const s = draft.screens[pick.screen]; useStore.setState({ pick: s ? { screen: pick.screen, nodes: pick.nodes.filter((n) => find(s, n)) } : undefined }); }

const edit = (run: (d: Draft) => void, g?: string) => useStore.getState().edit(run, g);
const sel = () => { const { pick, draft } = useStore.getState(); return pick && draft ? { ...pick, draft, view: draft.screens[pick.screen] } : undefined; };

export const setProp = (screen: string, id: string, name: string, value: Json | undefined) => edit((d) => { const n = find(d.screens[screen], id)!; n.props ??= {}; if (value === undefined) delete n.props[name]; else n.props[name] = value; }, `p:${id}:${name}`);
export const setStyle = (screen: string, ids: string[], patch: Partial<Style>) => edit((d) => { for (const id of ids) { const n = find(d.screens[screen], id)!; n.style = { ...n.style, ...patch }; for (const k of Object.keys(patch) as (keyof Style)[]) if (patch[k] === undefined) delete n.style[k]; if (!Object.keys(n.style).length) delete n.style; } }, `s:${ids.join()}:${Object.keys(patch).join()}`);
export const changeNode = (screen: string, id: string, run: (n: Node) => void, g?: string) => edit((d) => run(find(d.screens[screen], id)!), g);

/** Where a new component goes when it is clicked instead of dragged. */
function target(d: Draft, screen: string, nodes: string[]): { parent: string; index: number } {
  const s = d.screens[screen], n = nodes[0] ? find(s, nodes[0]) : undefined;
  if (n && holds(n.type) && n.id !== s.layout.id) return { parent: n.id, index: n.children?.length ?? 0 };
  if (n) { const p = parentOf(s, n.id); if (p) return { parent: p.parent.id, index: p.index + 1 }; }
  const main = [...(s.layout.children ?? [])].reverse().find((c) => c.type === 'column' && !c.repeat);
  return main ? { parent: main.id, index: main.children?.length ?? 0 } : { parent: s.layout.id, index: s.layout.children?.length ?? 0 };
}
const FRAME = ['topBar', 'bottomTabs', 'sheet'];
export function addComponent(type: string, screen?: string, at?: { parent: string; index: number }) {
  const { draft, pick } = useStore.getState(); if (!draft) return;
  const sc = screen ?? pick?.screen ?? draft.app.start; let id = '';
  edit((d) => {
    const s = d.screens[sc], n = make(type, idsIn(s), d, sc); id = n.id;
    let t = at ?? target(d, sc, pick?.screen === sc ? pick.nodes : []);
    // Bars and sheets belong to the screen itself.
    if (FRAME.includes(type)) t = { parent: s.layout.id, index: type === 'topBar' ? 0 : s.layout.children?.length ?? 0 };
    const p = find(s, t.parent)!; (p.children ??= []).splice(t.index, 0, n);
  });
  if (id) useStore.getState().select({ screen: sc, nodes: [id] });
}
export function moveNode(from: string, id: string, to: string, at: { parent: string; index: number }) {
  const { draft } = useStore.getState(); if (!draft) return;
  const node = find(draft.screens[from], id); if (!node || id === draft.screens[from].layout.id) return;
  let inside = false; walk(node, (n) => { if (from === to && n.id === at.parent) inside = true; }); if (inside) return;
  let newId = id;
  edit((d) => {
    const src = parentOf(d.screens[from], id)!; let index = at.index;
    if (from === to && src.parent.id === at.parent && src.index < index) index--;
    const [n] = src.parent.children!.splice(src.index, 1);
    const put = from === to ? n : copyInto(JSON.parse(JSON.stringify(n)), idsIn(d.screens[to])); newId = put.id;
    const p = find(d.screens[to], at.parent)!; (p.children ??= []).splice(index, 0, put);
  });
  useStore.getState().select({ screen: to, nodes: [newId] });
}
export function removeSelected() {
  const { edge, draft } = useStore.getState(); if (edge && draft) { removeArrow(edge); return; }
  const s = sel(); if (!s) return;
  const nodes = s.nodes.filter((n) => n !== s.view.layout.id);
  if (!nodes.length) return;
  edit((d) => { for (const id of nodes) { const p = parentOf(d.screens[s.screen], id); p?.parent.children!.splice(p.index, 1); } });
  useStore.getState().select({ screen: s.screen, nodes: [] });
}
/** Leaves out parts whose container is selected too. */
const tops = (s: NonNullable<ReturnType<typeof sel>>) => s.nodes.filter((id) => { let p = parentOf(s.view, id)?.parent; while (p) { if (s.nodes.includes(p.id)) return false; p = parentOf(s.view, p.id)?.parent; } return id !== s.view.layout.id; });
let clipboard: Node[] = [], copiedAt = 0;
export function copy() { const s = sel(); if (!s?.nodes.length) return false; clipboard = tops(s).map((id) => structuredClone(find(s.view, id)!)); copiedAt = Date.now(); if (clipboard.length) void copyText(JSON.stringify(clipboard.length === 1 ? clipboard[0] : clipboard, null, 2)); return clipboard.length > 0; }
/** Accepts components copied from the website or from another project. */
export function pasteText(text: string) {
  // Right after copying, the computer's own clipboard can still hold what was there before.
  if (Date.now() - copiedAt > 800) try {
    const v = JSON.parse(text), list = Array.isArray(v) ? v : [v], ok = (n: any): boolean => !!n && typeof n === 'object' && typeof n.type === 'string' && typeof n.id === 'string' && (n.children === undefined || (Array.isArray(n.children) && n.children.every(ok)));
    if (list.length && list.every(ok)) clipboard = list;
  } catch { /* Ordinary text. Paste what was copied here last. */ }
  paste();
}
export function paste() {
  const { draft, pick } = useStore.getState(); if (!draft || !clipboard.length) return;
  const sc = pick?.screen ?? draft.app.start, ids: string[] = [];
  edit((d) => { const s = d.screens[sc], t = target(d, sc, pick?.nodes ?? []), n = pick?.nodes[0] ? find(s, pick.nodes[0]) : undefined;
    // Pasting onto the thing just copied puts the copy after it, not inside it.
    const same = n && clipboard.some((c) => c.id === n.id) ? parentOf(s, n.id) : undefined; const parent = same ? same.parent : find(s, t.parent)!; let index = same ? same.index + 1 : t.index;
    const taken = idsIn(s); for (const c of clipboard) { const k = copyInto(c, taken); ids.push(k.id); (parent.children ??= []).splice(index++, 0, k); }
    // Inputs from somewhere else need their state values here too.
    for (const c of clipboard) walk(c, (x) => { if (x.bind && !(x.bind in (s.state ??= {}))) s.state[x.bind] = x.type === 'switch' || x.type === 'checkbox' ? false : ''; }); });
  useStore.getState().select({ screen: sc, nodes: ids });
}
/** Puts a ready-made part on the open screen. An empty screen takes it as its content. */
export function addPart(nodes: Node[], state: Record<string, Json> = {}, screen?: string) {
  const { draft, pick } = useStore.getState(); if (!draft) return; const sc = screen ?? pick?.screen ?? draft.app.start, ids: string[] = [];
  edit((d) => { const s = d.screens[sc], root = s.layout, taken = idsIn(s), list = (root.children ??= []), end = list.findIndex((c) => c.type === 'bottomTabs' || c.type === 'sheet'); let at = end < 0 ? list.length : end;
    // A new screen has one empty column. The part takes its place.
    const empty = list.findIndex((c) => c.type === 'column' && !c.children?.length); if (empty >= 0) { list.splice(empty, 1); at = empty; }
    for (const n of nodes) { const k = copyInto(n, taken); ids.push(k.id); list.splice(n.type === 'sheet' ? list.length : at++, 0, k); }
    s.state = { ...state, ...s.state }; });
  useStore.getState().select({ screen: sc, nodes: ids.slice(0, 1) });
}
export function duplicate() { const keep = clipboard; if (copy()) paste(); clipboard = keep; }
/** Moves the selection up or down among its neighbors. */
export function nudge(by: number) { const s = sel(); if (!s || s.nodes.length !== 1) return; edit((d) => { const p = parentOf(d.screens[s.screen], s.nodes[0]); if (!p) return; const to = p.index + by, list = p.parent.children!; if (to < 0 || to >= list.length) return; const [n] = list.splice(p.index, 1); list.splice(to, 0, n); }); }
export function wrapIn(type: 'row' | 'column' | 'card') {
  const s = sel(); if (!s?.nodes.length) return; const list = tops(s), first = parentOf(s.view, list[0]); if (!first || list.some((id) => parentOf(s.view, id)?.parent.id !== first.parent.id)) { useStore.getState().say('Choose components that sit side by side in the same container.'); return; }
  let id = '';
  edit((d) => { const sc = d.screens[s.screen], box = make(type, idsIn(sc), d, s.screen), p = find(sc, first.parent.id)!; id = box.id; const at = Math.min(...list.map((n) => p.children!.findIndex((c) => c.id === n))); box.children = p.children!.filter((c) => list.includes(c.id)); p.children = p.children!.filter((c) => !list.includes(c.id)); p.children.splice(at, 0, box); });
  useStore.getState().select({ screen: s.screen, nodes: [id] });
}
export function renameNode(screen: string, id: string, to: string) {
  const { draft } = useStore.getState(), next = to.trim().replace(/[^A-Za-z0-9_-]+/g, '_'); if (!draft || !next || next === id) return;
  if (idsIn(draft.screens[screen]).has(next)) { useStore.getState().say(`"${next}" is already used on this screen.`); return; }
  edit((d) => { const s = d.screens[screen]; find(s, id)!.id = next; walk(s.layout, (n) => { for (const ev of ['tap', 'change'] as const) for (const a of all(n.on?.[ev])) if (a.do === 'openSheet' && a.sheet === id) a.sheet = next; }); });
  useStore.getState().select({ screen, nodes: [next] });
}
const all = (l?: Action[]): Action[] => (l ?? []).flatMap((a) => (a.do === 'submit' ? [a, ...all(a.onSuccess), ...all(a.onError)] : [a]));
const everyAction = (d: Draft, run: (a: Action) => void) => { for (const s of Object.values(d.screens)) { all(s.on?.screenOpen).forEach(run); walk(s.layout, (n) => { all(n.on?.tap).forEach(run); all(n.on?.change).forEach(run); if (n.type === 'bottomTabs') (n.props?.items as any[] ?? []).forEach((t) => run(Object.assign(t, {}) as Action)); }); } };

export function addScreen(title = 'New screen', copyOf?: string) {
  let id = '';
  edit((d) => {
    id = freshId(copyOf ?? (title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^\d/, 's$&') || 'screen'), new Set(Object.keys(d.screens)));
    d.screens[id] = copyOf ? { ...structuredClone(JSON.parse(JSON.stringify(d.screens[copyOf]))), id, title: `${d.screens[copyOf].title ?? copyOf} copy` } : emptyScreen(id, title);
    d.app.screens = Object.keys(d.screens); const xs = Object.values(d.positions); d.positions[id] = copyOf ? { x: d.positions[copyOf].x, y: d.positions[copyOf].y + 860 } : { x: Math.max(-440, ...xs.map((p) => p.x)) + 440, y: Math.min(...xs.map((p) => p.y), Infinity) === Infinity ? 0 : Math.min(...xs.map((p) => p.y)) };
  });
  useStore.getState().select({ screen: id, nodes: [] });
  return id;
}
export function renameScreen(id: string, to: string) {
  const { draft } = useStore.getState(), next = to.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^[_\d]+|_+$/g, ''); if (!draft || !next || next === id) return;
  if (draft.screens[next]) { useStore.getState().say(`There is already a screen called "${next}".`); return; }
  edit((d) => {
    everyAction(d, (a) => { if ('to' in a && a.to === id) a.to = next; });
    d.screens = Object.fromEntries(Object.entries(d.screens).map(([k, s]) => (k === id ? [next, { ...s, id: next }] : [k, s])));
    d.positions[next] = d.positions[id]; delete d.positions[id]; if (d.app.start === id) d.app.start = next; d.app.screens = Object.keys(d.screens);
  });
  useStore.getState().select({ screen: next, nodes: [] });
}
export function removeScreen(id: string) {
  const { draft, say, select } = useStore.getState(); if (!draft) return;
  if (Object.keys(draft.screens).length === 1) { say('An app needs at least one screen.'); return; }
  edit((d) => { delete d.screens[id]; delete d.positions[id]; d.app.screens = Object.keys(d.screens); if (d.app.start === id) d.app.start = Object.keys(d.screens)[0]; });
  select(undefined);
}

export const arrowId = (a: { from: string; node: string; path: (string | number)[] }) => `${a.from}|${a.node}|${a.path.join('.')}`;
export function connect(from: string, node: string, to: string) {
  edit((d) => { const n = find(d.screens[from], node); if (!n) return; n.on ??= {}; n.on.tap ??= [];
    // One tap opens one screen, so a new arrow replaces the old one.
    const old = n.on.tap.find((a) => a.do === 'navigate'), params = Object.fromEntries((d.screens[to].params ?? []).map((p) => [p, guess(d, from, node, p)]));
    const next: Action = { do: 'navigate', to, ...(Object.keys(params).length ? { params } : {}) };
    if (old) n.on.tap[n.on.tap.indexOf(old)] = next; else n.on.tap.push(next); });
  did('connect'); const a = arrows(useStore.getState().draft!.screens).find((x) => x.from === from && x.node === node); if (a) useStore.getState().selectEdge(arrowId(a));
}
const looksLikePicture = (k: string, v: unknown) => typeof v === 'string' && (/^asset:/.test(v) || (/^https?:\/\//.test(v) && (/\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(v) || /photo|image|picture|avatar|thumb|logo/i.test(k))));
/** The fields of one item in example data, with a value to show. */
export function fieldsOf(sample: Json): { name: string; value: Json; picture: boolean }[] {
  const one = Array.isArray(sample) ? sample[0] : sample; if (!one || typeof one !== 'object' || Array.isArray(one)) return [];
  return Object.entries(one).filter(([, v]) => typeof v !== 'object').map(([name, value]) => ({ name, value, picture: looksLikePicture(name, value) }));
}
/** Puts data on the open screen: loads it there, then adds a list or one field. Returns nothing when no screen can take it. */
export function showData(source: string, field?: string) {
  const { draft, pick } = useStore.getState(); if (!draft) return; const sc = pick?.screen ?? draft.app.start, src = draft.sources.find((s) => s.name === source)!, many = Array.isArray(src.sample); let id = '';
  edit((d) => {
    const s = d.screens[sc]; s.data ??= {}; let key = Object.entries(s.data).find(([, v]) => v.source === source)?.[0];
    if (!key) {
      key = source.split('.')[0].replace(/[^A-Za-z0-9]/g, '') || 'data'; let i = 2; const base = key; while (key in s.data) key = `${base}${i++}`;
      const needs = [...src.path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
      s.data[key] = { source, ...(needs.length ? { params: Object.fromEntries(needs.map((n) => { const p = (s.params ?? []).find((x) => x.toLowerCase().endsWith(n.toLowerCase())) ?? n; if (!s.params?.includes(p)) s.params = [...(s.params ?? []), p]; return [n, `{{ params.${p} }}`]; })) } : {}) };
    }
    const taken = idsIn(s), all = fieldsOf(src.sample), spot = target(d, sc, pick?.screen === sc ? pick.nodes : []);
    const part = (f: { name: string; picture: boolean }, at: string, style: Style, variant = 'body'): Node => ({ id: freshId(f.name.replace(/[^A-Za-z0-9]/g, '') || 'value', taken), type: f.picture ? 'image' : 'text', props: f.picture ? { src: `{{ ${at}.${f.name} }}`, alt: all.find((x) => /name|title/i.test(x.name)) ? `{{ ${at}.${all.find((x) => /name|title/i.test(x.name))!.name} }}` : 'Picture' } : { text: `{{ ${at}.${f.name} }}`, variant }, style });
    let n: Node, place = spot;
    const f = all.find((x) => x.name === field);
    if (many) {
      // Inside a list of the same data, a field joins the item. Anywhere else it needs a new list.
      let up: Node | undefined = pick?.nodes[0] && pick.screen === sc ? find(s, pick.nodes[0]) : undefined; while (up && !up.repeat) up = parentOf(s, up.id)?.parent;
      if (f && up?.repeat?.items === `data.${key}`) n = part(f, up.repeat.as ?? 'item', f.picture ? { height: 120, radius: 12 } : {});
      else {
        const pic = all.find((x) => x.picture), words = all.filter((x) => !x.picture && !/^_?id$/i.test(x.name)), first = f && !f.picture ? f : words.find((x) => /name|title/i.test(x.name)) ?? words[0], second = words.find((x) => x !== first);
        const lines = [first && part(first, 'item', {}, 'title'), !f && second && part(second, 'item', { color: '$quiet' }, 'caption')].filter(Boolean) as Node[];
        const pics = f && !f.picture ? undefined : pic && part(f?.picture ? f : pic, 'item', { width: 56, height: 56, radius: 10 });
        n = { id: freshId('list', taken), type: 'list', props: { columns: 1 }, style: { gap: 10 }, repeat: { items: `data.${key}`, as: 'item', ...(all.some((x) => x.name === 'id') ? { key: 'id' } : {}) }, children: [{ id: freshId('item', taken), type: 'row', style: { gap: 14, align: 'center', padding: 10, radius: 14, background: '$surface' }, children: [...(pics ? [pics] : []), { id: freshId('words', taken), type: 'column', style: { weight: 1, gap: 2 }, children: lines }] }] };
        let box: Node | undefined = find(s, spot.parent); while (box && !box.repeat) box = parentOf(s, box.id)?.parent; if (box) { const p = parentOf(s, box.id)!; place = { parent: p.parent.id, index: p.index + 1 }; }
      }
    } else n = part(f ?? all[0], `data.${key}`, f?.picture ? { height: 220, radius: 14 } : {});
    id = n.id; (find(s, place.parent)!.children ??= []).splice(place.index, 0, n);
  });
  did('data'); useStore.getState().select({ screen: sc, nodes: [id] });
}

/** The first-steps guide remembers what was done on this computer. */
const GUIDE = 'panelark-guide';
const readGuide = (): Record<string, boolean> => { try { return JSON.parse(localStorage.getItem(GUIDE) ?? '{}'); } catch { return {}; } };
export const useGuide = create<{ done: Record<string, boolean> }>(() => ({ done: readGuide() }));
export function did(step: string, value = true) { if (!!useGuide.getState().done[step] === value) return; const done = { ...useGuide.getState().done, [step]: value }; useGuide.setState({ done }); try { localStorage.setItem(GUIDE, JSON.stringify(done)); } catch { /* It shows again next time. */ } }

// ---- the Flow view edits the same actions as steps ----
type Path = (string | number)[];
/** Which list of steps: on the screen itself when `node` is missing. `path` is like ['tap'] or ['tap', 0, 'onSuccess']. */
export interface Lane { screen: string; node?: string; path: Path }
function laneIn(d: Draft, l: Lane): Action[] {
  const s = d.screens[l.screen], host = l.node ? find(s, l.node)! : s; let cur: any = (host.on ??= {} as never);
  for (const k of l.path.slice(0, -1)) cur = cur[k]; return (cur[l.path.at(-1)!] ??= []);
}
function clean(d: Draft, l: Lane) { const s = d.screens[l.screen], host: any = l.node ? find(s, l.node) : s; let cur = host.on; for (const k of l.path.slice(0, -1)) cur = cur?.[k]; const k = l.path.at(-1)!; if (cur && !cur[k]?.length) delete cur[k]; if (host.on && !Object.keys(host.on).length) delete host.on; }
export const addStep = (l: Lane, at: number, a: Action) => edit((d) => { laneIn(d, l).splice(at, 0, a); });
export const setStep = (l: Lane, at: number, a: Action) => edit((d) => { laneIn(d, l)[at] = a; }, `step:${l.screen}:${l.node}:${l.path.join('.')}:${at}`);
export const removeStep = (l: Lane, at: number) => edit((d) => { laneIn(d, l).splice(at, 1); clean(d, l); });
/** Loads a source on a screen without adding anything to look at. */
export function loadOn(screen: string, source: string) { edit((d) => { const s = d.screens[screen], src = d.sources.find((x) => x.name === source)!; s.data ??= {}; if (Object.values(s.data).some((v) => v.source === source)) return; const base = source.split('.')[0].replace(/[^A-Za-z0-9]/g, '') || 'data'; let key = base, i = 2; while (key in s.data) key = `${base}${i++}`; const needs = [...src.path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]); s.data[key] = { source, ...(needs.length ? { params: Object.fromEntries(needs.map((n) => { const p = (s.params ?? []).find((x) => x.toLowerCase().endsWith(n.toLowerCase())) ?? n; if (!s.params?.includes(p)) s.params = [...(s.params ?? []), p]; return [n, `{{ params.${p} }}`]; })) } : {}) }; }); }

/** Makes a screen where the arrow was dropped and connects it. */
export function connectNew(from: string, node: string, at: { x: number; y: number }) { addScreen(); const id = useStore.getState().pick!.screen; edit((d) => { d.positions[id] = { x: Math.round(at.x), y: Math.round(at.y - 110) }; }); connect(from, node, id); }
/** Gives a component another action in place of its arrow. */
export function act(from: string, node: string, a: Action) {
  edit((d) => { const n = find(d.screens[from], node); if (!n) return; n.on ??= {}; n.on.tap ??= []; const i = n.on.tap.findIndex((x) => x.do === 'navigate'); if (i >= 0) n.on.tap[i] = a; else n.on.tap.push(a); });
  useStore.getState().select({ screen: from, nodes: [node] });
}
/** Inside a list, `productId` is most likely the id of the item that was tapped. */
function guess(d: Draft, screen: string, node: string, param: string): string { let p: Node | undefined = find(d.screens[screen], node); while (p && !p.repeat) p = parentOf(d.screens[screen], p.id)?.parent; return p ? `{{ ${p.repeat!.as ?? 'item'}.${/id$/i.test(param) ? 'id' : param} }}` : ''; }
export function removeArrow(id: string) {
  const a = arrows(useStore.getState().draft!.screens).find((x) => arrowId(x) === id); if (!a) return;
  edit((d) => { const n = find(d.screens[a.from], a.node)!; if (a.tab !== undefined) { (n.props!.items as Json[]).splice(a.tab, 1); return; } const at = atPath(n, a.path); at?.list.splice(at.index, 1); if (n.on?.tap && !n.on.tap.length) delete n.on.tap; });
  useStore.getState().selectEdge(undefined);
}
