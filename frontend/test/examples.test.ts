import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COMPONENTS, SHOP_DATA, checkBundle, defaultTheme, toBundle } from '@panelark/format';
import type { Draft } from '@panelark/format';
import { BLOCKS, EXAMPLES, NOTES } from '../src/docs/examples.ts';

test('every component has a live example and a note', () => { assert.deepEqual(Object.keys(EXAMPLES).sort(), Object.keys(COMPONENTS).sort()); assert.deepEqual(Object.keys(NOTES).sort(), Object.keys(COMPONENTS).sort()); });

test('every example can be published without a problem', () => {
  for (const [k, list] of [...Object.entries(EXAMPLES), ...Object.entries(BLOCKS).map(([k, b]) => [k, [b]] as const)]) for (const x of list) {
    const scr = (id: string) => ({ format: 1 as const, id, state: x.state ?? {}, data: { products: { source: 'products.list' } }, layout: { id: 'root', type: 'column', children: id === 'demo' ? x.nodes : [] } });
    const d = { app: { format: 1, id: 'demo', name: 'x', start: 'demo', screens: [], theme: defaultTheme() }, screens: { demo: scr('demo'), other: scr('other'), other2: scr('other2') }, sources: [{ name: 'products.list', path: '/', sample: SHOP_DATA['products.list'] }], endpoints: [], positions: {} } as unknown as Draft;
    assert.deepEqual(checkBundle(toBundle(d)).filter((i) => i.code !== 'unreachable-screen'), [], `${k}: ${x.title}`);
  }
});
