import { PGlite } from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { request } from 'node:http';
import { after, before, test } from 'node:test';
import { randomBytes } from 'node:crypto';
import type { Envelope } from '@panelark/format';
import { unzipSync } from 'fflate';
import { readConfig } from '../src/config.ts';
import type { Config } from '../src/config.ts';
import { STEPS, openDb } from '../src/db.ts';
import type { Db } from '../src/db.ts';
import { createApp } from '../src/server.ts';
import { isGenuine, lock, unlock } from '../src/signing.ts';

let base = '', db: Db, server: ReturnType<typeof createApp>;
const secret = randomBytes(32);
const PASSWORD = 'correct horse battery';
const start = async (over: Partial<Config> = {}) => {
  const app = createApp({ port: 0, host: '127.0.0.1', dataDir: 'memory', secret, password: PASSWORD, trustProxy: false, staticDir: '/nowhere', ...over }, db).listen(0, '127.0.0.1');
  await new Promise((r) => app.once('listening', r));
  return { app, base: `http://127.0.0.1:${(app.address() as AddressInfo).port}` };
};
before(async () => { db = await openDb(process.env.TEST_DATABASE_URL, 'memory'); const s = await start(); server = s.app; base = s.base; });
after(async () => { server.close(); server.closeAllConnections(); await db.close(); });

class Person {
  cookie = '';
  async call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const raw = body instanceof Uint8Array;
    const r = await fetch(base + path, { method, body: body === undefined ? undefined : raw ? (body as any) : JSON.stringify(body), headers: { ...(this.cookie ? { cookie: this.cookie } : {}), ...headers } });
    const set = r.headers.get('set-cookie'); if (set) this.cookie = set.split(';')[0];
    const type = r.headers.get('content-type') ?? '';
    return { status: r.status, headers: r.headers, body: type.includes('json') ? await r.json() as any : Buffer.from(await r.arrayBuffer()) as any };
  }
  async join() { const r = await this.call('POST', '/v1/auth/login', { password: PASSWORD }); assert.equal(r.status, 200); return this; }
}
const open = (e: Envelope) => JSON.parse(Buffer.from(e.payload, 'base64').toString());

test('the password opens the editor, and only the right one', async () => {
  const a = new Person();
  assert.equal((await a.call('GET', '/v1/info')).body.access, 'password');
  assert.equal((await a.call('GET', '/v1/projects')).body.error, 'signed-out');
  assert.equal((await a.call('POST', '/v1/auth/login', { password: 'wrong' })).status, 401);
  assert.equal((await a.call('POST', '/v1/auth/login', {})).status, 401);
  await a.join();
  assert.equal((await a.call('GET', '/v1/info')).body.access, 'in');
  assert.equal((await a.call('GET', '/v1/projects')).status, 200);
  const other = await start({ password: 'another long password' });
  assert.equal((await fetch(`${other.base}/v1/projects`, { headers: { cookie: a.cookie } })).status, 401, 'a new password signs everyone out');
  other.app.close();
  await a.call('POST', '/v1/auth/logout'); assert.equal((await a.call('GET', '/v1/projects')).status, 401);
});

test('without a password only this computer gets in', async () => {
  const { app, base: open } = await start({ password: undefined }), port = new URL(open).port;
  const ask = (headers: Record<string, string>, path = '/v1/projects') => new Promise<number>((ok, no) => request({ host: '127.0.0.1', port, path, headers }, (r) => { r.resume(); ok(r.statusCode!); }).on('error', no).end());
  assert.equal(await ask({ host: `localhost:${port}` }), 200);
  assert.equal(await ask({ host: 'localhost:5173' }), 200, 'through the development website');
  assert.equal(await ask({ host: `192.168.1.20:${port}` }), 403);
  assert.equal(await ask({ host: 'evil.example' }), 403, 'another website cannot point its name here');
  assert.equal(await ask({ host: 'localhost', 'x-forwarded-for': '203.0.113.9' }), 403, 'nor can a web server in front let everyone in');
  assert.equal(await ask({ host: `192.168.1.20:${port}` }, '/v1/projects/none/release'), 404, 'phones can still ask for screens');
  app.close();
});

test('a server for other people needs a password', () => {
  const env = { PANELARK_SECRET: 'x'.repeat(32) };
  assert.throws(() => readConfig({ ...env, NODE_ENV: 'production' }), /PANELARK_PASSWORD/);
  assert.throws(() => readConfig({ ...env, PANELARK_PUBLIC_URL: 'https://a.example' }), /PANELARK_PASSWORD/);
  assert.throws(() => readConfig({ ...env, PANELARK_PASSWORD: 'short' }), /10 characters/);
  assert.equal(readConfig({ ...env, NODE_ENV: 'production', PANELARK_PASSWORD: PASSWORD }).password, PASSWORD);
});

test('publish, verify, change, publish again, go back', async () => {
  const a = await new Person().join(), p = (await a.call('POST', '/v1/projects', { name: 'Plant shop' })).body;
  assert.match(p.id, /^plant-shop-/);
  assert.equal((await a.call('GET', `/v1/projects/${p.id}/release`)).body.error, 'not-published');
  assert.equal((await a.call('POST', `/v1/projects/${p.id}/publish`, { rev: p.rev, note: 'First' })).body.version, 1);
  const stranger = new Person(), one = await stranger.call('GET', `/v1/projects/${p.id}/release`);
  assert.ok(isGenuine(one.body, p.publicKey));
  const tampered = { ...one.body, payload: Buffer.from(Buffer.from(one.body.payload, 'base64').toString().replace('Plant', 'Plane')).toString('base64') };
  assert.equal(isGenuine(tampered, p.publicKey), false);
  const r1 = open(one.body); assert.equal(r1.version, 1); assert.equal(r1.app.start, 'welcome');
  assert.ok(!JSON.stringify(r1).includes('"sample"') && !JSON.stringify(r1).includes('/orders'), 'sample data and API paths stay on the server');
  assert.equal((await stranger.call('GET', `/v1/projects/${p.id}/release`, undefined, { 'if-none-match': '"1"' })).status, 304);

  const full = (await a.call('GET', `/v1/projects/${p.id}`)).body, d = full.draft; d.screens.welcome.layout.children[1].children[0].props.text = 'Summer sale';
  assert.equal((await a.call('PUT', `/v1/projects/${p.id}`, { rev: full.rev, draft: d })).body.rev, 2);
  assert.equal((await a.call('PUT', `/v1/projects/${p.id}`, { rev: full.rev, draft: d })).body.error, 'changed-elsewhere');
  assert.equal(open((await stranger.call('GET', `/v1/projects/${p.id}/release`)).body).version, 1, 'saving a draft does not publish it');
  assert.deepEqual((await a.call('GET', `/v1/projects/${p.id}/check`)).body.changes, [{ screen: 'welcome', what: 'changed' }]);
  await a.call('POST', `/v1/projects/${p.id}/publish`, {});
  assert.ok(JSON.stringify(open((await stranger.call('GET', `/v1/projects/${p.id}/release`)).body)).includes('Summer sale'));
  assert.equal((await a.call('POST', `/v1/projects/${p.id}/rollback`, { to: 1 })).body.version, 3);
  const back = open((await stranger.call('GET', `/v1/projects/${p.id}/release`)).body);
  assert.equal(back.version, 3); assert.equal(back.rollbackOf, 1); assert.ok(!JSON.stringify(back).includes('Summer sale'));
  assert.equal((await a.call('GET', `/v1/projects/${p.id}/versions`)).body.length, 3);
});

test('a broken draft can be saved but not published', async () => {
  const a = await new Person().join(), p = (await a.call('POST', '/v1/projects', { name: 'B', template: 'blank' })).body, d = (await a.call('GET', `/v1/projects/${p.id}`)).body.draft;
  d.screens.home.layout.children.push({ id: 'go', type: 'button', props: { text: 'Go' }, on: { tap: [{ do: 'navigate', to: 'gone' }] } });
  assert.equal((await a.call('PUT', `/v1/projects/${p.id}`, { rev: p.rev, draft: d })).status, 200);
  const r = await a.call('POST', `/v1/projects/${p.id}/publish`, {});
  assert.equal(r.status, 422); assert.equal(r.body.issues[0].code, 'broken-arrow');
  assert.equal((await a.call('PUT', `/v1/projects/${p.id}`, { rev: 2, draft: { app: {} } })).status, 400);
});

test('strangers cannot see or change a project', async () => {
  const a = await new Person().join(), p = (await a.call('POST', '/v1/projects', { name: 'Private' })).body;
  for (const [m, path, body] of [['GET', ''], ['PUT', '', {}], ['DELETE', ''], ['POST', '/publish', {}], ['POST', '/rollback', { to: 1 }], ['GET', '/versions'], ['GET', '/keys'], ['POST', '/keys', { name: 'x' }], ['GET', '/check'], ['GET', '/download/android'], ['GET', '/assets'], ['GET', '/export'], ['POST', '/preview-token', {}]] as const) {
    assert.equal((await new Person().call(m, `/v1/projects/${p.id}${path}`, body)).status, 401, `${m} ${path}`);
  }
  assert.equal((await a.call('POST', '/v1/projects', { name: 'x' }, { origin: 'https://evil.example' })).status, 403);
});

test('API keys can publish but not manage the project', async () => {
  const a = await new Person().join(), p = (await a.call('POST', '/v1/projects', { name: 'Keys' })).body, other = (await a.call('POST', '/v1/projects', { name: 'Other' })).body;
  const k = (await a.call('POST', `/v1/projects/${p.id}/keys`, { name: 'CI' })).body, h = { authorization: `Bearer ${k.key}` }, ci = new Person();
  assert.equal((await ci.call('POST', `/v1/projects/${p.id}/publish`, {}, h)).body.version, 1);
  assert.equal((await ci.call('DELETE', `/v1/projects/${p.id}`, undefined, h)).status, 403);
  assert.equal((await ci.call('POST', `/v1/projects/${other.id}/publish`, {}, h)).status, 401);
  assert.ok(!JSON.stringify((await a.call('GET', `/v1/projects/${p.id}/keys`)).body).includes(k.key), 'the key is shown only once');
  await a.call('DELETE', `/v1/projects/${p.id}/keys/${k.id}`);
  assert.equal((await ci.call('POST', `/v1/projects/${p.id}/publish`, {}, h)).status, 401);
});

test('the live version as files works on any web hosting', async () => {
  const a = await new Person().join(), p = (await a.call('POST', '/v1/projects', { name: 'Files' })).body;
  assert.equal((await a.call('GET', `/v1/projects/${p.id}/export`)).body.error, 'not-published');
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), randomBytes(30)]), up = (await a.call('POST', `/v1/projects/${p.id}/assets`, new Uint8Array(png))).body, d = (await a.call('GET', `/v1/projects/${p.id}`)).body;
  d.draft.screens.welcome.layout.children[0].props.src = up.src;
  await a.call('PUT', `/v1/projects/${p.id}`, { rev: d.rev, draft: d.draft }); await a.call('POST', `/v1/projects/${p.id}/publish`, {});
  const files = unzipSync((await a.call('GET', `/v1/projects/${p.id}/export`)).body), sent = JSON.parse(Buffer.from(files[`v1/projects/${p.id}/release`]).toString());
  assert.ok(isGenuine(sent, p.publicKey)); assert.equal(open(sent).version, 1);
  assert.deepEqual(sent, (await new Person().call('GET', `/v1/projects/${p.id}/release`)).body, 'the same bytes as from the server');
  assert.ok(Buffer.from(files[`v1/assets/${up.id}`]).equals(png));
});

test('installed apps are listed and compared', async () => {
  const a = await new Person().join(), p = (await a.call('POST', '/v1/projects', { name: 'Apps' })).body; await a.call('POST', `/v1/projects/${p.id}/publish`, {});
  await new Person().call('GET', `/v1/projects/${p.id}/release`, undefined, { 'x-panelark-app': '1.8', 'x-panelark-library': '0.1.0', 'x-panelark-platform': 'android', 'x-panelark-supports': 'column,text,image,button,spacer,topBar' });
  const apps = (await a.call('GET', `/v1/projects/${p.id}/check`)).body.apps;
  assert.equal(apps[0].appVersion, '1.8'); assert.equal(apps[0].fit, 'missing'); assert.deepEqual(apps[0].screens.products.components, ['list']);
});

test('preview shows the draft, signed, until the link is renewed', async () => {
  const a = await new Person().join(), p = (await a.call('POST', '/v1/projects', { name: 'Prev' })).body, r = await new Person().call('GET', `/v1/preview/${p.previewToken}`);
  assert.ok(isGenuine(r.body, p.publicKey)); assert.equal(open(r.body).draft, true);
  await a.call('POST', `/v1/projects/${p.id}/preview-token`);
  assert.equal((await new Person().call('GET', `/v1/preview/${p.previewToken}`)).status, 404);
});

test('pictures: only real pictures are kept', async () => {
  const a = await new Person().join(), p = (await a.call('POST', '/v1/projects', { name: 'Pic' })).body, png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), randomBytes(40)]);
  const up = await a.call('POST', `/v1/projects/${p.id}/assets`, new Uint8Array(png)); assert.equal(up.status, 200);
  const got = await new Person().call('GET', `/v1/assets/${up.body.id}`); assert.ok(got.body.equals(png)); assert.equal(got.headers.get('content-type'), 'image/png');
  assert.equal((await a.call('POST', `/v1/projects/${p.id}/assets`, new TextEncoder().encode('<svg onload=alert(1)>'))).status, 415);
  assert.equal((await a.call('GET', '/v1/assets/monstera')).status, 200);
  assert.equal((await a.call('GET', '/v1/assets/..%2f..%2fpackage')).status, 404);
  assert.equal((await a.call('GET', '/%2e%2e/%2e%2e/package.json')).status, 404);
});

test('private keys are encrypted in the database', async () => {
  assert.ok((await db.q('select private_key from projects')).every((r) => !r.private_key.includes('PRIVATE') && unlock(r.private_key, secret).includes('PRIVATE KEY')));
  assert.throws(() => unlock(lock('x', secret), randomBytes(32)));
});

test('projects made when Panelark had accounts are kept', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'panelark-')), old = new PGlite(join(dir, 'db'));
  for (const q of ['create table migrations (step integer primary key)', ...STEPS[0], 'insert into migrations values (1)', "insert into accounts (id, email, name, password) values ('a', 'a@example.com', 'A', 'x')", "insert into projects (id, owner_id, name, draft, key_id, public_key, private_key, preview_token) values ('old', 'a', 'Old', '{}', 'k', 'p', 's', 't')"]) await old.exec(q);
  await old.close();
  const now = await openDb(undefined, dir); assert.equal((await now.q('select name from projects'))[0].name, 'Old'); await now.close(); rmSync(dir, { recursive: true });
});
