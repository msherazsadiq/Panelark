// Writes schema/ from the catalog, and the Kotlin icon list for the mobile repo.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ACTIONS, COMPONENTS, ICONS, STYLE_KEYS } from '../src/index.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const any = {}, str = { type: 'string' }, obj = { type: 'object' };
const color = { type: 'string', pattern: '^(\\$[A-Za-z][A-Za-z0-9]*|#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?)$' }, num = { type: 'number' }, size = { anyOf: [{ enum: ['fill', 'wrap'] }, num] };
const style: Record<string, object> = {
  width: size, height: size, background: color, color, borderColor: color, shadow: { type: 'boolean' }, align: { enum: ['start', 'center', 'end', 'stretch'] }, justify: { enum: ['start', 'center', 'end', 'between'] },
  fontWeight: { enum: ['regular', 'medium', 'bold'] }, textAlign: { enum: ['start', 'center', 'end'] }, position: { enum: ['topStart', 'topCenter', 'topEnd', 'centerStart', 'center', 'centerEnd', 'bottomStart', 'bottomCenter', 'bottomEnd'] },
};
const node = {
  type: 'object', required: ['id', 'type'],
  properties: {
    id: str, type: { ...str, description: `Built in: ${Object.keys(COMPONENTS).join(', ')}. Your own components are allowed too.` }, name: str, props: obj,
    style: { type: 'object', properties: Object.fromEntries(STYLE_KEYS.map((k) => [k, style[k] ?? num])) },
    children: { type: 'array', items: { $ref: '#/$defs/node' } },
    repeat: { type: 'object', required: ['items'], properties: { items: str, as: str, key: str } },
    showIf: { type: 'object', required: ['value'], properties: { value: str, equals: any, notEquals: any, greater: num, less: num, empty: { type: 'boolean' } } },
    bind: str, on: { type: 'object', properties: { tap: { $ref: '#/$defs/actions' }, change: { $ref: '#/$defs/actions' } } }, fallback: { $ref: '#/$defs/node' },
  },
};
const actions = { type: 'array', items: { type: 'object', required: ['do'], properties: { do: { ...str, description: `One of: ${Object.keys(ACTIONS).join(', ')}` }, onSuccess: { $ref: '#/$defs/actions' }, onError: { $ref: '#/$defs/actions' } } } };
const head = { $schema: 'https://json-schema.org/draft/2020-12/schema' };
const screen = { ...head, title: 'Panelark screen', type: 'object', required: ['format', 'id', 'layout'], properties: {
  format: { const: 1 }, id: { type: 'string', pattern: '^[a-z][a-z0-9_]*$' }, title: str, params: { type: 'array', items: str },
  data: { type: 'object', additionalProperties: { type: 'object', required: ['source'], properties: { source: str, params: obj, loading: str, empty: str, error: str } } },
  state: obj, layout: { $ref: '#/$defs/node' }, on: { type: 'object', properties: { screenOpen: { $ref: '#/$defs/actions' } } } }, $defs: { node, actions } };
const list = { type: 'array', items: str }, colors = { type: 'object', additionalProperties: { type: 'string', pattern: '^#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$' } };
const app = { ...head, title: 'Panelark app file', type: 'object', required: ['format', 'id', 'name', 'start', 'screens', 'theme'], properties: {
  format: { const: 1 }, id: str, name: str, start: str, screens: { ...list, minItems: 1 }, theme: { type: 'object', required: ['colors'], properties: { colors, dark: colors, radius: num } }, sources: list, endpoints: list, natives: list, components: list } };
const save = (f: string, v: string) => writeFileSync(root + f, v);
mkdirSync(root + 'schema', { recursive: true });
save('schema/screen.schema.json', JSON.stringify(screen, null, 2) + '\n');
save('schema/app.schema.json', JSON.stringify(app, null, 2) + '\n');
save('schema/Icons.kt', `package com.panelark.ui\n\n// Generated from format/src/icons.ts in the main repo. Do not edit here.\ninternal val iconPaths: Map<String, String> = mapOf(\n${Object.entries(ICONS).map(([k, v]) => `    "${k}" to "${v}",`).join('\n')}\n)\n`);
console.log('Wrote schema/');
