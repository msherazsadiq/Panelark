import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { randomBytes } from 'node:crypto';
import type { Envelope } from '@panelark/format';
import { openDb } from '../src/db.ts';
import type { Db } from '../src/db.ts';
import { createApp } from '../src/server.ts';
import { isGenuine, lock, unlock } from '../src/signing.ts';

let base = '', db: Db, server: ReturnType<typeof createApp>;
const secret = randomBytes(32);
before(async () => {
  db = await openDb(process.env.TEST_DATABASE_URL, 'memory');
  server = createApp({ port: 0, host: '127.0.0.1', dataDir: 'memory', secret, signups: true, trustProxy: false, staticDir: '/nowhere' }, db).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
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
  async join(email: string) { const r = await this.call('POST', '/v1/auth/signup', { email, name: 'Test', password: 'correct horse' }); assert.equal(r.status, 200); return this; }
}
const open = (e: Envelope) => JSON.parse(Buffer.from(e.payload, 'base64').toString());

test('accounts: sign up, sign out, sign in, wrong password', async () => {
  const a = await new Person().join('One@Example.com');
  assert.equal((await a.call('GET', '/v1/auth/me')).body.email, 'one@example.com');
  await a.call('POST', '/v1/auth/logout'); assert.equal((await a.call('GET', '/v1/auth/me')).status, 401);
  assert.equal((await a.call('POST', '/v1/auth/login', { email: 'one@example.com', password: 'wrong' })).status, 401);
  assert.equal((await a.call('POST', '/v1/auth/login', { email: 'one@example.com', password: 'correct horse' })).status, 200);
  assert.equal((await new Person().call('POST', '/v1/auth/signup', { email: 'one@example.com', name: 'x', password: 'correct horse' })).status, 409);
  assert.equal((await new Person().call('POST', '/v1/auth/signup', { email: 'two@example.com', name: 'x', password: 'short' })).status, 400);
});

test('accounts: change name, email and password, then delete', async () => {
  const a = await new Person().join('acct@example.com'), other = new Person(), put = (b: object) => a.call('PUT', '/v1/auth/me', b);
  assert.equal((await other.call('POST', '/v1/auth/login', { email: 'acct@example.com', password: 'correct horse' })).status, 200);
  assert.equal((await put({ name: 'New name' })).body.name, 'New name');
  assert.equal((await put({ email: 'acct2@example.com' })).status, 403, 'a new email needs the password');
  assert.equal((await put({ email: 'one@example.com', password: 'correct horse' })).status, 409);
  assert.equal((await put({ email: 'acct2@example.com', password: 'correct horse' })).body.email, 'acct2@example.com');
  assert.equal((await put({ password: 'correct horse', newPassword: 'short' })).status, 400);
  assert.equal((await put({ password: 'correct horse', newPassword: 'battery staple' })).status, 200);
  assert.equal((await a.call('GET', '/v1/auth/me')).status, 200, 'this browser stays signed in');
  assert.equal((await other.call('GET', '/v1/auth/me')).status, 401, 'other browsers do not');
  await a.call('POST', '/v1/projects', { name: 'Gone' });
  assert.equal((await a.call('DELETE', '/v1/auth/me', { password: 'wrong' })).status, 403);
  assert.equal((await a.call('DELETE', '/v1/auth/me', { password: 'battery staple' })).status, 200);
  assert.equal((await a.call('GET', '/v1/projects')).status, 401);
  assert.equal((await db.q("select count(*) as n from projects where name = 'Gone'"))[0].n * 1, 0);
});

test('publish, verify, change, publish again, go back', async () => {
  const a = await new Person().join('pub@example.com'), p = (await a.call('POST', '/v1/projects', { name: 'Plant shop' })).body;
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
  const a = await new Person().join('broken@example.com'), p = (await a.call('POST', '/v1/projects', { name: 'B', template: 'blank' })).body, d = (await a.call('GET', `/v1/projects/${p.id}`)).body.draft;
  d.screens.home.layout.children.push({ id: 'go', type: 'button', props: { text: 'Go' }, on: { tap: [{ do: 'navigate', to: 'gone' }] } });
  assert.equal((await a.call('PUT', `/v1/projects/${p.id}`, { rev: p.rev, draft: d })).status, 200);
  const r = await a.call('POST', `/v1/projects/${p.id}/publish`, {});
  assert.equal(r.status, 422); assert.equal(r.body.issues[0].code, 'broken-arrow');
  assert.equal((await a.call('PUT', `/v1/projects/${p.id}`, { rev: 2, draft: { app: {} } })).status, 400);
});

test('other people cannot see or change a project', async () => {
  const a = await new Person().join('owner@example.com'), b = await new Person().join('other@example.com'), p = (await a.call('POST', '/v1/projects', { name: 'Private' })).body;
  for (const [m, path, body] of [['GET', ''], ['PUT', '', {}], ['DELETE', ''], ['POST', '/publish', {}], ['POST', '/rollback', { to: 1 }], ['GET', '/versions'], ['GET', '/keys'], ['POST', '/keys', { name: 'x' }], ['GET', '/check'], ['GET', '/download/android'], ['GET', '/assets']] as const) {
    assert.equal((await b.call(m, `/v1/projects/${p.id}${path}`, body)).status, 404, `${m} ${path}`);
    assert.equal((await new Person().call(m, `/v1/projects/${p.id}${path}`, body)).status, 401, `${m} ${path}`);
  }
  assert.equal((await b.call('GET', '/v1/projects')).body.length, 0);
  assert.equal((await a.call('POST', '/v1/projects', { name: 'x' }, { origin: 'https://evil.example' })).status, 403);
});

test('API keys can publish but not manage the project', async () => {
  const a = await new Person().join('keys@example.com'), p = (await a.call('POST', '/v1/projects', { name: 'Keys' })).body, other = (await a.call('POST', '/v1/projects', { name: 'Other' })).body;
  const k = (await a.call('POST', `/v1/projects/${p.id}/keys`, { name: 'CI' })).body, h = { authorization: `Bearer ${k.key}` }, ci = new Person();
  assert.equal((await ci.call('POST', `/v1/projects/${p.id}/publish`, {}, h)).body.version, 1);
  assert.equal((await ci.call('DELETE', `/v1/projects/${p.id}`, undefined, h)).status, 403);
  assert.equal((await ci.call('POST', `/v1/projects/${other.id}/publish`, {}, h)).status, 401);
  assert.ok(!JSON.stringify((await a.call('GET', `/v1/projects/${p.id}/keys`)).body).includes(k.key), 'the key is shown only once');
  await a.call('DELETE', `/v1/projects/${p.id}/keys/${k.id}`);
  assert.equal((await ci.call('POST', `/v1/projects/${p.id}/publish`, {}, h)).status, 401);
});

test('installed apps are listed and compared', async () => {
  const a = await new Person().join('apps@example.com'), p = (await a.call('POST', '/v1/projects', { name: 'Apps' })).body; await a.call('POST', `/v1/projects/${p.id}/publish`, {});
  await new Person().call('GET', `/v1/projects/${p.id}/release`, undefined, { 'x-panelark-app': '1.8', 'x-panelark-library': '0.1.0', 'x-panelark-platform': 'android', 'x-panelark-supports': 'column,text,image,button,spacer,topBar' });
  const apps = (await a.call('GET', `/v1/projects/${p.id}/check`)).body.apps;
  assert.equal(apps[0].appVersion, '1.8'); assert.equal(apps[0].fit, 'missing'); assert.deepEqual(apps[0].screens.products.components, ['list']);
});

test('preview shows the draft, signed, until the link is renewed', async () => {
  const a = await new Person().join('prev@example.com'), p = (await a.call('POST', '/v1/projects', { name: 'Prev' })).body, r = await new Person().call('GET', `/v1/preview/${p.previewToken}`);
  assert.ok(isGenuine(r.body, p.publicKey)); assert.equal(open(r.body).draft, true);
  await a.call('POST', `/v1/projects/${p.id}/preview-token`);
  assert.equal((await new Person().call('GET', `/v1/preview/${p.previewToken}`)).status, 404);
});

test('pictures: only real pictures are kept', async () => {
  const a = await new Person().join('pic@example.com'), p = (await a.call('POST', '/v1/projects', { name: 'Pic' })).body, png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), randomBytes(40)]);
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
