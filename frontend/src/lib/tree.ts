import { COMPONENTS, eachAction, walk } from '@panelark/format';
import type { Action, Draft, Json, Node, Screen } from '@panelark/format';

export const find = (screen: Screen, id: string): Node | undefined => { let hit: Node | undefined; walk(screen.layout, (n) => { if (n.id === id) hit ??= n; }); return hit; };
export function parentOf(screen: Screen, id: string): { parent: Node; index: number } | undefined {
  let hit: { parent: Node; index: number } | undefined;
  walk(screen.layout, (n) => { const i = n.children?.findIndex((c) => c.id === id) ?? -1; if (i >= 0) hit ??= { parent: n, index: i }; });
  return hit;
}
export const idsIn = (screen: Screen) => { const s = new Set<string>(); walk(screen.layout, (n) => { s.add(n.id); }); return s; };
export function freshId(base: string, taken: Set<string>): string { const b = base.replace(/\d+$/, '') || 'item'; if (!taken.has(base)) { taken.add(base); return base; } let i = 2; while (taken.has(b + i)) i++; taken.add(b + i); return b + i; }

/** Copies a component and gives every part an id that is free in the target screen. Sheets keep their links. */
export function copyInto(node: Node, taken: Set<string>): Node {
  const copy = structuredClone(node), renamed = new Map<string, string>();
  walk(copy, (n) => { const id = freshId(n.id, taken); if (id !== n.id) renamed.set(n.id, id); n.id = id; });
  walk(copy, (n) => { for (const ev of ['tap', 'change'] as const) eachAction(n.on?.[ev], (a) => { if (a.do === 'openSheet' && renamed.has(a.sheet)) a.sheet = renamed.get(a.sheet)!; }); });
  return copy;
}

export const holds = (type: string) => !!COMPONENTS[type]?.container;

const PRESETS: Record<string, Partial<Node>> = {
  column: { style: { gap: 12 } }, row: { style: { gap: 12, align: 'center' } }, stack: { style: { height: 160, background: '$surface', radius: 14 } }, scroll: { style: { gap: 12 } },
  card: { style: { padding: 16, gap: 8, background: '$surface', radius: 14 } }, list: { style: { gap: 12 } }, image: { style: { height: 180, radius: 14, background: '$surface' } },
  button: { style: { width: 'fill' } }, sheet: { props: { title: 'Sheet' }, style: { padding: 20, gap: 12 } },
};
export function make(type: string, taken: Set<string>, draft: Draft, screen: string): Node {
  const def = COMPONENTS[type], props: Record<string, Json> = {};
  for (const [k, p] of Object.entries(def?.props ?? {})) if (p.default !== undefined && p.default !== '' && !(k === 'maxLines') && !(k === 'fit')) props[k] = structuredClone(p.default);
  if (type === 'image') Object.assign(props, { src: 'asset:monstera', alt: 'A picture', fit: 'cover' });
  if (type === 'bottomTabs') props.items = Object.values(draft.screens).slice(0, 3).map((s, i) => ({ label: s.title ?? s.id, icon: ['home', 'search', 'user'][i], to: s.id }));
  if (type === 'text') props.text = 'Write something';
  const n: Node = { id: freshId(type, taken), type, props, ...structuredClone(PRESETS[type] ?? {}) };
  if (PRESETS[type]?.props) n.props = { ...props, ...PRESETS[type].props };
  if (def?.container) n.children = [];
  void screen;
  return n;
}

export function atPath(node: Node, path: (string | number)[]): { list: Action[]; index: number } | undefined {
  let cur: any = node.on;
  for (const k of path.slice(0, -1)) cur = cur?.[k];
  return Array.isArray(cur) ? { list: cur, index: path.at(-1) as number } : undefined;
}

/** Example values, used to draw screens in the editor before any API is connected. */
export function sampleScope(draft: Draft, screen: Screen, params: Record<string, unknown> = {}): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  for (const [k, d] of Object.entries(screen.data ?? {})) data[k] = draft.sources.find((s) => s.name === d.source)?.sample ?? null;
  return { data, state: structuredClone(screen.state ?? {}), params };
}

/** Every place in example data that a text or picture can show, such as `item.name`. */
export function fields(value: unknown, prefix: string, depth = 0): { path: string; sample: string }[] {
  if (Array.isArray(value)) return [];
  if (value && typeof value === 'object') return depth > 3 ? [] : Object.entries(value).flatMap(([k, v]) => fields(v, `${prefix}.${k}`, depth + 1));
  return [{ path: prefix, sample: value === null || value === undefined ? '' : String(value).slice(0, 40) }];
}
export function lookupsFor(draft: Draft, screen: Screen, node: Node): { path: string; sample: string }[] {
  const scope = sampleScope(draft, screen), out = [...fields(scope.data, 'data'), ...fields(scope.state, 'state'), ...(screen.params ?? []).map((p) => ({ path: `params.${p}`, sample: '' }))];
  let cur: Node | undefined = node; const lists: Node[] = [];
  while (cur) { if (cur.repeat) lists.unshift(cur); cur = parentOf(screen, cur.id)?.parent; }
  for (const l of lists) { const arr = l.repeat!.items.split('.').reduce<any>((v, k) => v?.[k], scope); out.unshift(...fields(Array.isArray(arr) ? arr[0] : undefined, l.repeat!.as ?? 'item')); }
  return out.filter((f) => !f.path.endsWith('.undefined') && f.path.includes('.'));
}
export function arraysIn(draft: Draft, screen: Screen): string[] {
  const out: string[] = [], look = (v: unknown, p: string, d: number) => { if (Array.isArray(v)) out.push(p); else if (v && typeof v === 'object' && d < 4) for (const [k, x] of Object.entries(v)) look(x, `${p}.${k}`, d + 1); };
  look(sampleScope(draft, screen).data, 'data', 0);
  return out;
}
