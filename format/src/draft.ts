import { defaultTheme } from './catalog.ts';
import { SHOP, SHOP_DATA } from './samples.ts';
import type { AppFile, Bundle, Json, Screen } from './types.ts';

export interface Source { name: string; path: string; sample: Json }
export interface Endpoint { name: string; method: 'POST' | 'PUT' | 'PATCH' | 'DELETE'; path: string }

/** What the editor saves. Everything beside `app` and `screens` stays on the server and is never sent to phones. */
export interface Draft extends Bundle {
  sources: Source[];
  endpoints: Endpoint[];
  positions: Record<string, { x: number; y: number }>;
  layers?: Record<string, { hidden?: boolean; locked?: boolean }>;
}

/** The part of a draft that is published. Sample data, API paths and editor layout are left out. */
export function toBundle(d: Draft): Bundle {
  const app: AppFile = { ...d.app, screens: Object.keys(d.screens), sources: d.sources.map((s) => s.name), endpoints: d.endpoints.map((e) => e.name) };
  return { app, screens: d.screens };
}

/** The first screens with enough example data to draw a small picture of the project. */
export type Cover = Pick<Draft, 'app' | 'screens' | 'sources'>;
export function cover(d: Draft): Cover {
  const x = (k: string) => (k === d.app.start ? -1e9 : d.positions[k]?.x ?? 0), ids = Object.keys(d.screens).sort((a, b) => x(a) - x(b)).slice(0, 3), used = new Set(ids.flatMap((k) => Object.values(d.screens[k].data ?? {}).map((v) => v.source)));
  return { app: d.app, screens: Object.fromEntries(ids.map((k) => [k, d.screens[k]])), sources: d.sources.filter((s) => used.has(s.name)).map((s) => ({ ...s, sample: Array.isArray(s.sample) ? s.sample.slice(0, 6) : s.sample })) };
}

export const emptyScreen = (id: string, title: string): Screen => ({
  format: 1, id, title,
  layout: { id: 'root', type: 'column', children: [{ id: 'bar', type: 'topBar', props: { title, showBack: false } }, { id: 'content', type: 'column', style: { padding: 20, gap: 12 }, children: [] }] },
});

export type Template = 'shop' | 'blank';
export function newDraft(id: string, name: string, template: Template): Draft {
  if (template === 'shop') {
    const s = structuredClone(SHOP);
    return {
      app: { ...s.app, id, name }, screens: s.screens, positions: { welcome: { x: 0, y: 0 }, products: { x: 440, y: 0 }, product_details: { x: 880, y: 0 } },
      sources: [{ name: 'products.list', path: '/products', sample: SHOP_DATA['products.list'] }, { name: 'products.get', path: '/products/{id}', sample: SHOP_DATA['products.get'] }],
      endpoints: [{ name: 'order.create', method: 'POST', path: '/orders' }],
    };
  }
  return { app: { format: 1, id, name, start: 'home', screens: ['home'], theme: defaultTheme() }, screens: { home: emptyScreen('home', 'Home') }, sources: [], endpoints: [], positions: { home: { x: 0, y: 0 } } };
}

/** Checks the outer shape of a draft before it is stored. `checkBundle` does the rest at publish time. */
export function isDraft(v: unknown): v is Draft {
  const o = v as Draft;
  const obj = (x: unknown) => !!x && typeof x === 'object' && !Array.isArray(x);
  return obj(o) && obj(o.app) && typeof o.app.start === 'string' && typeof o.app.name === 'string' && obj(o.app.theme) && obj(o.screens) && obj(o.positions) && Array.isArray(o.sources) && Array.isArray(o.endpoints)
    && o.sources.every((s) => obj(s) && typeof s.name === 'string') && o.endpoints.every((s) => obj(s) && typeof s.name === 'string')
    && Object.values(o.screens).every((s) => obj(s) && typeof s.id === 'string' && obj(s.layout));
}
