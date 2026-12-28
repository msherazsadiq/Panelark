import { ACTIONS, COMPONENTS, STYLE_KEYS } from './catalog.ts';
import { ICONS } from './icons.ts';
import { lookupsIn } from './lookup.ts';
import type { Action, Bundle, Node, Screen } from './types.ts';
import { FORMAT_VERSION } from './types.ts';

export type Level = 'error' | 'warning';
export interface Issue { code: string; level: Level; screen?: string; node?: string; message: string; fix: string }

/** Every message the checker can give. The documentation page is made from this list. */
export const PROBLEMS: Record<string, { level: Level; title: string; why: string; fix: string }> = {
  'not-json': { level: 'error', title: 'The file is not valid JSON', why: 'A comma, quote or bracket is missing or extra.', fix: 'Open the file in an editor that marks JSON errors and fix the marked line.' },
  'wrong-shape': { level: 'error', title: 'A required part is missing or has the wrong type', why: 'Every screen needs format, id and layout, and every component needs an id and a type.', fix: 'Add the part the message names.' },
  'format-version': { level: 'error', title: 'The format version is not supported', why: `This server understands format ${FORMAT_VERSION}.`, fix: `Set "format" to ${FORMAT_VERSION}.` },
  'start-missing': { level: 'error', title: 'The start screen does not exist', why: 'The app opens on the start screen, so it has to exist.', fix: 'Choose an existing screen as the start screen.' },
  'screen-missing': { level: 'error', title: 'A screen in the list does not exist', why: 'The app file names a screen that is not in the project.', fix: 'Add the screen, or remove it from the list.' },
  'duplicate-id': { level: 'error', title: 'Two components have the same id', why: 'Ids connect arrows, sheets and saved state, so each can be used once in a screen.', fix: 'Rename one of them.' },
  'unknown-component': { level: 'error', title: 'The component type is not known', why: 'It is not built in, and it is not in the list of your own components.', fix: 'Check the spelling, or add it to your own components in Settings.' },
  'not-a-container': { level: 'error', title: 'This component cannot hold others', why: 'Only column, row, stack, scroll, list, card and sheet can have children.', fix: 'Move the children into a container.' },
  'missing-prop': { level: 'error', title: 'A setting is missing', why: 'The component cannot be drawn without it.', fix: 'Fill in the setting the message names.' },
  'wrong-prop': { level: 'error', title: 'A setting has a value that is not allowed', why: 'The setting accepts only certain values.', fix: 'Use one of the values in the message.' },
  'unknown-prop': { level: 'warning', title: 'A setting is not used', why: 'The component does not have this setting, so the phone ignores it.', fix: 'Check the spelling, or remove it.' },
  'unknown-style': { level: 'warning', title: 'A style is not used', why: 'There is no style with this name, so the phone ignores it.', fix: 'Check the spelling, or remove it.' },
  'unknown-color': { level: 'error', title: 'The theme has no color with this name', why: 'Names that start with $ come from the theme.', fix: 'Add the color to the theme, or choose another.' },
  'unknown-action': { level: 'error', title: 'The action is not known', why: 'The phone skips actions it does not know, so the button would do nothing.', fix: 'Use one of the actions in the reference.' },
  'broken-arrow': { level: 'error', title: 'An arrow points to a screen that does not exist', why: 'Tapping the button would do nothing.', fix: 'Connect it to another screen, or remove the arrow.' },
  'missing-param': { level: 'error', title: 'An arrow does not pass a value the screen needs', why: 'The next screen lists this value, so it would open empty.', fix: 'Add the value to the arrow, or remove it from the screen.' },
  'action-field': { level: 'error', title: 'An action is not finished', why: 'It needs a value before it can run.', fix: 'Fill in the field the message names.' },
  'unknown-lookup': { level: 'error', title: 'A {{ }} lookup finds nothing', why: 'It names data, state or a param that this screen does not have.', fix: 'Fix the name, or add the data, state value or param to the screen.' },
  'unknown-source': { level: 'error', title: 'The data source is not in the project', why: 'Screens can only use sources listed in Data.', fix: 'Add the source in Data, or choose another.' },
  'unknown-endpoint': { level: 'error', title: 'The endpoint is not in the project', why: 'Screens can only send to endpoints listed in Data.', fix: 'Add the endpoint in Data, or choose another.' },
  'unknown-sheet': { level: 'error', title: 'The bottom sheet does not exist', why: 'openSheet has to name a bottom sheet on the same screen.', fix: 'Add a bottom sheet, or choose another.' },
  'unknown-state': { level: 'error', title: 'The state value does not exist', why: 'Inputs and setState need a state value on the same screen.', fix: 'Add the state value to the screen.' },
  'no-bind': { level: 'warning', title: 'An input is not connected', why: 'What people type is lost, because it is not saved to a state value.', fix: 'Choose a state value for the input.' },
  'no-action': { level: 'warning', title: 'A button does nothing', why: 'It has no actions.', fix: 'Draw an arrow from it, or add an action.' },
  'no-repeat': { level: 'warning', title: 'A list is not connected to data', why: 'It shows its children only once.', fix: 'Choose the data the list repeats.' },
  'no-alt': { level: 'warning', title: 'A picture has no description', why: 'People who use a screen reader will not know what it shows.', fix: 'Write a short description.' },
  'unsafe-link': { level: 'error', title: 'The link is not a web address', why: 'openUrl opens only https and http addresses, plus mailto and tel.', fix: 'Write the full address, starting with https://' },
  'unreachable-screen': { level: 'warning', title: 'No arrow leads to this screen', why: 'People cannot open it from another screen.', fix: 'Connect it, or remove it if it is not needed.' },
  'too-deep': { level: 'error', title: 'Components are nested too deeply', why: 'More than 40 levels can make a phone slow or stop.', fix: 'Remove containers that hold only one child.' },
  'bad-condition': { level: 'error', title: 'A show-if test is not finished', why: 'It needs a value to look at and one test.', fix: 'Choose a value and one of: equals, notEquals, greater, less, empty.' },
};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const MAX_DEPTH = 40;

export interface Navigation { from: string; node: string; to: string; tab?: number; path: (string | number)[] }

/** Runs `visit` for a component and everything inside it. */
export function walk(node: Node, visit: (n: Node, parent: Node | null, depth: number) => void, parent: Node | null = null, depth = 0): void {
  visit(node, parent, depth);
  if (depth > MAX_DEPTH) return;
  for (const c of Array.isArray(node.children) ? node.children : []) if (isObj(c)) walk(c as unknown as Node, visit, node, depth + 1);
}

export function eachAction(list: Action[] | undefined, visit: (a: Action, path: (string | number)[]) => void, path: (string | number)[] = []): void {
  (Array.isArray(list) ? list : []).forEach((a, i) => {
    if (!isObj(a)) return;
    visit(a, [...path, i]);
    if (a.do === 'submit') { eachAction(a.onSuccess, visit, [...path, i, 'onSuccess']); eachAction(a.onError, visit, [...path, i, 'onError']); }
  });
}

/** Every arrow in the project. Arrows are not stored: they are the navigate actions themselves. */
export function arrows(screens: Record<string, Screen>): Navigation[] {
  const out: Navigation[] = [];
  for (const s of Object.values(screens)) walk(s.layout, (n) => {
    for (const ev of ['tap', 'change'] as const) eachAction(n.on?.[ev], (a, p) => { if (a.do === 'navigate' && a.to) out.push({ from: s.id, node: n.id, to: a.to, path: [ev, ...p] }); });
    if (n.type === 'bottomTabs' && Array.isArray(n.props?.items)) (n.props.items as { to?: string }[]).forEach((t, i) => { if (t?.to && t.to !== s.id) out.push({ from: s.id, node: n.id, to: t.to, tab: i, path: ['items', i] }); });
  });
  return out;
}

export function checkBundle(bundle: Bundle): Issue[] {
  const issues: Issue[] = [];
  const add = (code: string, message: string, screen?: string, node?: string) => issues.push({ code, level: PROBLEMS[code].level, message, fix: PROBLEMS[code].fix, ...(screen ? { screen } : {}), ...(node ? { node } : {}) });

  const app = bundle?.app;
  if (!isObj(app) || !isObj(bundle.screens)) { add('wrong-shape', 'The project needs an app file and a list of screens.'); return issues; }
  if (app.format !== FORMAT_VERSION) add('format-version', `The app file has format ${String(app.format)}.`);
  const colors = isObj(app.theme) && isObj(app.theme.colors) ? app.theme.colors : {};
  const listed = Array.isArray(app.screens) ? app.screens : [];
  if (!listed.length) add('wrong-shape', 'The app file needs at least one screen in "screens".');
  if (!Object.hasOwn(bundle.screens, app.start)) add('start-missing', `The start screen "${String(app.start)}" does not exist.`);
  for (const id of listed) if (!Object.hasOwn(bundle.screens, id)) add('screen-missing', `The screen "${id}" is listed but does not exist.`);

  const sources = new Set(app.sources ?? []), endpoints = new Set(app.endpoints ?? []), own = new Set(app.components ?? []);

  for (const [key, s] of Object.entries(bundle.screens)) {
    if (!isObj(s) || typeof s.id !== 'string' || !isObj(s.layout)) { add('wrong-shape', `The screen "${key}" needs an id and a layout.`, key); continue; }
    if (s.id !== key) add('wrong-shape', `The screen saved as "${key}" calls itself "${s.id}".`, key);
    if (s.format !== FORMAT_VERSION) add('format-version', `The screen has format ${String(s.format)}.`, key);
    const params = new Set(Array.isArray(s.params) ? s.params : []), state = isObj(s.state) ? s.state : {}, data = isObj(s.data) ? s.data : {};
    const ids = new Set<string>(), sheets = new Set<string>();
    let deep = false;
    walk(s.layout, (n, _p, d) => { if (n.type === 'sheet') sheets.add(n.id); if (d > MAX_DEPTH) deep = true; });
    if (deep) add('too-deep', 'This screen has more than 40 levels of components.', key);

    const lookup = (path: string, items: Set<string>, node?: string) => {
      const [root, name] = path.split('.');
      const found = items.has(root) || (root === 'data' && Object.hasOwn(data, name)) || (root === 'state' && Object.hasOwn(state, name)) || (root === 'params' && params.has(name));
      if (!found) add('unknown-lookup', `{{ ${path} }} finds nothing on this screen.`, key, node);
    };
    const scan = (v: unknown, items: Set<string>, node?: string): void => {
      if (typeof v === 'string') lookupsIn(v).forEach((p) => lookup(p, items, node));
      else if (Array.isArray(v)) v.forEach((x) => scan(x, items, node));
      else if (isObj(v)) Object.values(v).forEach((x) => scan(x, items, node));
    };
    const actions = (list: Action[] | undefined, items: Set<string>, node?: string) => eachAction(list, (a) => {
      const def = Object.hasOwn(ACTIONS, a.do) ? ACTIONS[a.do] : undefined;
      if (!def) { add('unknown-action', `"${String(a.do)}" is not an action.`, key, node); return; }
      const rec = a as unknown as Record<string, unknown>;
      for (const f of def.fields) if (f.required && (rec[f.name] === undefined || rec[f.name] === '')) add('action-field', `"${def.label}" needs "${f.name}".`, key, node);
      for (const [k, v] of Object.entries(rec)) if (k !== 'onSuccess' && k !== 'onError') scan(v, items, node);
      if (a.do === 'navigate' && a.to) {
        const target = Object.hasOwn(bundle.screens, a.to) ? bundle.screens[a.to] : undefined;
        if (!target) add('broken-arrow', `The arrow points to "${a.to}", which does not exist.`, key, node);
        else for (const p of target.params ?? []) if (!isObj(a.params) || !Object.hasOwn(a.params, p)) add('missing-param', `"${a.to}" needs the value "${p}", but the arrow does not pass it.`, key, node);
      }
      if (a.do === 'submit' && a.endpoint && !endpoints.has(a.endpoint)) add('unknown-endpoint', `The endpoint "${a.endpoint}" is not in the project.`, key, node);
      if (a.do === 'refresh' && a.data && !Object.hasOwn(data, a.data)) add('unknown-lookup', `This screen has no data called "${a.data}".`, key, node);
      if (a.do === 'openSheet' && a.sheet && !sheets.has(a.sheet)) add('unknown-sheet', `There is no bottom sheet called "${a.sheet}" on this screen.`, key, node);
      if (a.do === 'setState' && a.name && !Object.hasOwn(state, a.name)) add('unknown-state', `This screen has no state value called "${a.name}".`, key, node);
      if (a.do === 'openUrl' && a.url && !/^(https?:\/\/|mailto:|tel:|\{\{)/i.test(a.url)) add('unsafe-link', `"${a.url}" is not a full web address.`, key, node);
    });

    for (const [name, d] of Object.entries(data)) {
      if (!isObj(d) || !d.source) add('wrong-shape', `The data "${name}" needs a source.`, key);
      else { if (!sources.has(d.source)) add('unknown-source', `The data "${name}" uses the source "${d.source}", which is not in the project.`, key); scan(d.params, new Set()); }
    }
    actions(s.on?.screenOpen, new Set());

    const visit = (n: Node, items: Set<string>, depth: number, fallback = false) => {
      if (depth > MAX_DEPTH) return;
      if (typeof n.id !== 'string' || !n.id || typeof n.type !== 'string') { add('wrong-shape', 'A component needs an id and a type.', key, typeof n.id === 'string' ? n.id : undefined); return; }
      if (!fallback) { if (ids.has(n.id)) add('duplicate-id', `The id "${n.id}" is used more than once.`, key, n.id); ids.add(n.id); }
      const def = Object.hasOwn(COMPONENTS, n.type) ? COMPONENTS[n.type] : undefined;
      if (!def && !own.has(n.type)) add('unknown-component', `"${n.type}" is not a component.`, key, n.id);
      if (def && !def.container && n.children?.length) add('not-a-container', `A ${def.label.toLowerCase()} cannot hold other components.`, key, n.id);
      const inner = new Set(items);
      if (n.repeat) {
        if (typeof n.repeat.items !== 'string' || !n.repeat.items) add('wrong-shape', 'A list needs the data it repeats in repeat.items.', key, n.id);
        else lookup(n.repeat.items, items, n.id);
        inner.add(n.repeat.as ?? 'item');
      }
      const props = isObj(n.props) ? n.props : {};
      if (def) {
        for (const [name, p] of Object.entries(def.props)) {
          const v = props[name];
          const missing = v === undefined || v === '' || (Array.isArray(v) && !v.length);
          if (missing) { if (p.required) add('missing-prop', `The ${def.label.toLowerCase()} needs "${name}".`, key, n.id); continue; }
          if (typeof v === 'string' && v.includes('{{')) continue;
          if (p.type === 'choice' && !p.choices!.includes(String(v))) add('wrong-prop', `"${name}" is "${String(v)}". It can be: ${p.choices!.join(', ')}.`, key, n.id);
          if (p.type === 'number' && typeof v !== 'number') add('wrong-prop', `"${name}" has to be a number.`, key, n.id);
          if (p.type === 'bool' && typeof v !== 'boolean') add('wrong-prop', `"${name}" has to be true or false.`, key, n.id);
          if (p.type === 'icon' && !Object.hasOwn(ICONS, String(v))) add('wrong-prop', `There is no icon called "${String(v)}".`, key, n.id);
        }
        for (const name of Object.keys(props)) if (!Object.hasOwn(def.props, name)) add('unknown-prop', `The ${def.label.toLowerCase()} has no setting called "${name}".`, key, n.id);
        if (def.input && !n.bind) add('no-bind', `The ${def.label.toLowerCase()} is not connected to a state value.`, key, n.id);
        if (n.type === 'button' && !n.on?.tap?.length) add('no-action', `The button "${String(props.text ?? n.id)}" does nothing yet.`, key, n.id);
        if (n.type === 'list' && !n.repeat) add('no-repeat', 'The list is not connected to data.', key, n.id);
        if (n.type === 'image' && !props.alt) add('no-alt', 'The picture has no description.', key, n.id);
        if (n.type === 'bottomTabs' && Array.isArray(props.items)) for (const t of props.items as { to?: string; label?: string }[]) if (!t?.to || !Object.hasOwn(bundle.screens, t.to)) add('broken-arrow', `The tab "${t?.label ?? ''}" points to "${t?.to ?? ''}", which does not exist.`, key, n.id);
      }
      for (const [name, v] of Object.entries(isObj(n.style) ? n.style : {})) {
        if (!(STYLE_KEYS as readonly string[]).includes(name)) add('unknown-style', `There is no style called "${name}".`, key, n.id);
        else if (typeof v === 'string' && v.startsWith('$') && !Object.hasOwn(colors, v.slice(1))) add('unknown-color', `The theme has no color called "${v}".`, key, n.id);
      }
      if (n.bind && !Object.hasOwn(state, n.bind)) add('unknown-state', `This screen has no state value called "${n.bind}".`, key, n.id);
      if (n.showIf) {
        const tests = ['equals', 'notEquals', 'greater', 'less', 'empty'].filter((k) => k in n.showIf!);
        if (!n.showIf.value || tests.length !== 1) add('bad-condition', 'The show-if test needs a value and exactly one test.', key, n.id);
        else lookup(n.showIf.value, inner, n.id);
      }
      scan(n.props, inner, n.id);
      actions(n.on?.tap, inner, n.id); actions(n.on?.change, inner, n.id);
      for (const c of Array.isArray(n.children) ? n.children : []) if (isObj(c)) visit(c as unknown as Node, inner, depth + 1, fallback); else add('wrong-shape', 'A child is not a component.', key, n.id);
      if (n.fallback) visit(n.fallback, inner, depth + 1, true);
    };
    visit(s.layout, new Set(), 0);
  }

  if (issues.every((i) => i.code !== 'wrong-shape')) {
    const reached = new Set(arrows(bundle.screens).map((a) => a.to));
    for (const id of Object.keys(bundle.screens)) if (id !== app.start && !reached.has(id)) add('unreachable-screen', `No arrow leads to "${id}".`, id);
  }
  return issues.sort((a, b) => (a.level === b.level ? 0 : a.level === 'error' ? -1 : 1));
}

export type Fit = 'same' | 'simpler' | 'missing';
/** How an installed app that knows only `supports` would show each screen. */
export function compatibility(bundle: Bundle, supports: string[]): { fit: Fit; screens: Record<string, { fit: Fit; components: string[] }> } {
  const known = new Set(supports), screens: Record<string, { fit: Fit; components: string[] }> = {};
  const rank: Record<Fit, number> = { same: 0, simpler: 1, missing: 2 };
  let worst: Fit = 'same';
  for (const s of Object.values(bundle.screens)) {
    let fit: Fit = 'same'; const unknown = new Set<string>();
    const visit = (n: Node): void => {
      if (!known.has(n.type)) { unknown.add(n.type); let f = n.fallback; while (f && !known.has(f.type)) f = f.fallback; const r: Fit = f ? 'simpler' : 'missing'; if (rank[r] > rank[fit]) fit = r; if (f) f.children?.forEach(visit); return; }
      n.children?.forEach(visit);
    };
    visit(s.layout);
    screens[s.id] = { fit, components: [...unknown] };
    if (rank[fit] > rank[worst]) worst = fit;
  }
  return { fit: worst, screens };
}
