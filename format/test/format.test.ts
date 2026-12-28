import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import Ajv from 'ajv/dist/2020.js';
import { PROBLEMS, arrows, checkBundle, compatibility, passes, resolve } from '../src/index.ts';
import { checkPath, load } from '../src/cli.ts';
import { SHOP } from '../src/samples.ts';

const dir = new URL('../samples/', import.meta.url).pathname;
const schema = (n: string) => JSON.parse(readFileSync(new URL(`../schema/${n}.schema.json`, import.meta.url), 'utf8'));

test('the shop sample is ready to publish, with no warnings', () => assert.deepEqual(checkPath(dir + 'shop'), []));

test('every broken sample gives the error it is named after', () => {
  const files = readdirSync(dir + 'broken');
  for (const f of files) {
    const code = f.slice(0, -5), found = checkPath(dir + 'broken/' + f);
    assert.ok(found.some((i) => i.code === code), `${f} gave ${found.map((i) => i.code).join(', ') || 'nothing'}`);
    for (const i of found) assert.ok(i.message.length > 10 && i.fix.length > 10);
  }
  assert.deepEqual(files.map((f) => f.slice(0, -5)).sort(), Object.keys(PROBLEMS).sort(), 'every problem has a broken sample');
});

test('samples match the JSON schema', () => {
  const ajv = new Ajv.default({ strict: false }), b = load(dir + 'shop');
  const app = ajv.compile(schema('app')), screen = ajv.compile(schema('screen'));
  assert.ok(app(b.app), JSON.stringify(app.errors));
  for (const s of Object.values(b.screens)) assert.ok(screen(s), JSON.stringify(screen.errors));
});

test('arrows come from navigate actions', () => assert.deepEqual(arrows(SHOP.screens).map((a) => `${a.from}>${a.to}`), ['welcome>products', 'products>product_details']));

test('lookups read values and keep their type, and never run code', () => {
  const s = { item: { price: 35, tags: ['a'] }, state: { on: true } };
  assert.equal(resolve('{{ item.price }}', s), 35);
  assert.equal(resolve('$' + '{{ item.price }} each', s), '$35 each');
  assert.deepEqual(resolve({ a: '{{ item.tags }}' }, s), { a: ['a'] });
  assert.equal(resolve('{{ item.constructor.name }}', s), undefined);
  assert.equal(resolve('{{ 1 + 1 }}', s), undefined);
  assert.equal(resolve('x{{ item.none }}y', s), 'xy');
});

test('show-if tests', () => {
  const s = { state: { n: 3, t: '', list: [] } };
  assert.equal(passes({ value: 'state.n', equals: 3 }, s), true);
  assert.equal(passes({ value: 'state.n', greater: 5 }, s), false);
  assert.equal(passes({ value: 'state.n', less: 5 }, s), true);
  assert.equal(passes({ value: 'state.t', empty: true }, s), true);
  assert.equal(passes({ value: 'state.list', empty: false }, s), false);
  assert.equal(passes({ value: 'state.n', notEquals: 3 }, s), false);
});

test('compatibility finds fallbacks and losses', () => {
  const all = ['column', 'image', 'text', 'spacer', 'button', 'topBar', 'list', 'card', 'row', 'switch', 'textField'];
  assert.equal(compatibility(SHOP, all).fit, 'same');
  assert.equal(compatibility(SHOP, all.filter((c) => c !== 'switch')).fit, 'missing');
  const b = structuredClone(SHOP); b.screens.products.layout.children![1].fallback = { id: 'f', type: 'column', children: [] };
  assert.equal(compatibility(b, all.filter((c) => c !== 'list')).screens.products.fit, 'simpler');
});

test('damaged input never throws', () => {
  for (const x of [null, 1, 'a', [], {}, { app: {} }, { app: {}, screens: {} }, { app: null, screens: { a: null } }, { app: { screens: 5, theme: 4 }, screens: { a: { id: 'a', layout: { id: 1, children: [null, 3, { type: {} }] } } } }]) assert.ok(checkBundle(x as never).length > 0);
});
