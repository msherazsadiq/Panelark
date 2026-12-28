import { createHmac, timingSafeEqual } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FORMAT_VERSION, buildDemo, checkBundle, compatibility, cover, isDraft, newDraft, toBundle } from '@panelark/format';
import type { DemoKind, Draft, Release } from '@panelark/format';
import { zipSync } from 'fflate';
import type { Config } from './config.ts';
import type { Db, Query, Row } from './db.ts';
import { HttpError, Limiter, Router, fail, readBytes } from './http.ts';
import type { Ctx } from './http.ts';
import { newKeys, seal, sha256, token } from './signing.ts';

const dir = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const MB = 1024 * 1024, DAY = 86_400_000;
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8' };

const imageType = (b: Buffer) =>
  b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'image/png'
    : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg'
      : b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' ? 'image/webp'
        : b.subarray(0, 4).toString() === 'GIF8' ? 'image/gif' : undefined;

const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32) || 'app';
const lanAddress = () => Object.values(networkInterfaces()).flat().find((n) => n && n.family === 'IPv4' && !n.internal)?.address;

export function createApp(cfg: Config, db: Db): Server {
  const r = new Router(), tries = new Limiter(20, 10 * 60_000);
  const text = (v: unknown, name: string, max: number, min = 1): string => {
    const s = typeof v === 'string' ? v.trim() : '';
    if (s.length < min || s.length > max) fail(400, 'bad-value', `${name} has to be ${min} to ${max} characters long.`);
    return s;
  };

  // ---- who is asking ----
  // There are no accounts. One password opens everything, and without one only this computer gets in.
  const cookie = (c: Ctx) => /(?:^|;\s*)panelark=([^;]+)/.exec(c.req.headers.cookie ?? '')?.[1];
  const lockId = cfg.password ? createHmac('sha256', cfg.secret).update(cfg.password).digest('hex') : '';
  const HERE = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
  /** Asked on this computer, for this computer. The name in the address is checked too, so that another website cannot point its own name here. */
  const isHere = (c: Ctx) => /^(::1|127\.|::ffff:127\.)/.test(c.req.socket.remoteAddress ?? '') && HERE.test(c.req.headers.host ?? '') && !c.req.headers['x-forwarded-for'] && !c.req.headers.forwarded;
  const state = async (c: Ctx): Promise<'in' | 'password' | 'elsewhere'> => {
    if (!cfg.password) return isHere(c) ? 'in' : 'elsewhere';
    const t = cookie(c);
    return t && (await db.q('select 1 as x from sessions where token = $1 and lock = $2 and expires_at > now()', [sha256(t), lockId])).length ? 'in' : 'password';
  };
  const enter = async (c: Ctx) => {
    const s = await state(c);
    if (s === 'password') fail(401, 'signed-out', 'Enter the password first.');
    if (s === 'elsewhere') fail(403, 'only-here', 'This Panelark has no password, so it opens only on the computer it runs on. To use it from other computers, set PANELARK_PASSWORD.');
  };
  /** The project, for someone in the editor or, where allowed, for one of its API keys. */
  const project = async (c: Ctx, allowKey = false): Promise<{ p: Row; by: string }> => {
    const bearer = /^Bearer (.+)$/.exec(c.req.headers.authorization ?? '')?.[1];
    if (bearer) {
      const k = (await db.q('select * from api_keys where hash = $1 and project_id = $2', [sha256(bearer), c.params.id]))[0];
      if (!k) fail(401, 'bad-key', 'This API key does not work for this project.');
      if (!allowKey) fail(403, 'key-not-allowed', 'API keys can read and replace the draft, publish and roll back. Do this in the editor.');
      await db.q('update api_keys set last_used_at = now() where id = $1', [k.id]);
      return { p: (await db.q('select * from projects where id = $1', [c.params.id]))[0], by: `API key ${k.name}` };
    }
    await enter(c);
    return { p: (await db.q('select * from projects where id = $1', [c.params.id]))[0] ?? fail(404, 'no-project', 'There is no project with this id.'), by: 'Editor' };
  };

  const origin = (c: Ctx) => cfg.publicUrl ?? `http://${c.req.headers.host ?? `localhost:${cfg.port}`}`;
  const view = (p: Row) => ({ id: p.id, name: p.name, rev: p.rev, publicKey: p.public_key, keyId: p.key_id, previewToken: p.preview_token, createdAt: p.created_at, updatedAt: p.updated_at });

  // ---- the door ----
  r.on('GET', '/v1/info', async (c) => ({ format: FORMAT_VERSION, access: await state(c), password: !!cfg.password, serverUrl: origin(c), lanUrl: cfg.publicUrl ? undefined : lanAddress() && `http://${lanAddress()}:${cfg.port}` }));
  const setCookie = (c: Ctx, value: string, age: number) => c.res.setHeader('Set-Cookie', `panelark=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${(cfg.publicUrl ?? '').startsWith('https:') ? '; Secure' : ''}`);
  r.on('POST', '/v1/auth/login', async (c) => {
    if (!cfg.password) fail(400, 'no-password', 'This Panelark has no password.');
    if (!tries.allow(c.ip)) fail(429, 'slow-down', 'Too many tries. Wait ten minutes and try again.');
    const given = createHmac('sha256', cfg.secret).update(String((await c.json()).password ?? '').slice(0, 500)).digest('hex');
    if (!timingSafeEqual(Buffer.from(given), Buffer.from(lockId))) fail(401, 'wrong-password', 'That password is not right.');
    const t = token(32);
    await db.q('delete from sessions where expires_at < now() or lock <> $1', [lockId]);
    await db.q('insert into sessions (token, lock, expires_at) values ($1, $2, $3)', [sha256(t), lockId, new Date(Date.now() + 30 * DAY)]);
    setCookie(c, t, 30 * 86400);
    return { ok: true };
  });
  r.on('POST', '/v1/auth/logout', async (c) => {
    const t = cookie(c); if (t) await db.q('delete from sessions where token = $1', [sha256(t)]);
    setCookie(c, '', 0);
    return { ok: true };
  });

  // ---- projects ----
  r.on('GET', '/v1/projects', async (c) => {
    await enter(c);
    return (await db.q('select p.*, (select max(version) from releases where project_id = p.id) as live from projects p order by updated_at desc')).map((p) => ({ ...view(p), live: p.live, screens: Object.keys(JSON.parse(p.draft).screens).length, cover: cover(JSON.parse(p.draft)) }));
  });
  r.on('POST', '/v1/projects', async (c) => {
    await enter(c);
    const b = await c.json(), name = text(b.name, 'The project name', 60), id = `${slug(name)}-${token(4).replace(/[^a-z0-9]/gi, 'x').toLowerCase()}`, k = newKeys(cfg.secret);
    const row = (await db.q('insert into projects (id, name, draft, key_id, public_key, private_key, preview_token) values ($1, $2, $3, $4, $5, $6, $7) returning *',
      [id, name, JSON.stringify(newDraft(id, name, b.template === 'blank' ? 'blank' : 'shop')), k.keyId, k.publicKey, k.privateKey, token(18)]))[0];
    return view(row);
  });
  r.on('GET', '/v1/projects/:id', async (c) => { const { p } = await project(c, true); const live = (await db.q('select max(version) as v from releases where project_id = $1', [p.id]))[0].v; return { ...view(p), live, draft: JSON.parse(p.draft) }; });
  r.on('PUT', '/v1/projects/:id', async (c) => {
    const { p } = await project(c, true), b = await c.json();
    if (!isDraft(b.draft)) fail(400, 'bad-draft', 'The draft is missing a part. It needs app, screens, sources, endpoints and positions.');
    const d: Draft = b.draft; d.app.id = p.id; d.app.format = FORMAT_VERSION; d.app.screens = Object.keys(d.screens);
    const name = text(d.app.name, 'The project name', 60);
    const row = (await db.q('update projects set draft = $1, name = $2, rev = rev + 1, updated_at = now() where id = $3 and rev = $4 returning *', [JSON.stringify(d), name, p.id, Number(b.rev)]))[0];
    return row ? view(row) : fail(409, 'changed-elsewhere', 'This project was changed in another window. Reload to see the newest version.');
  });
  r.on('DELETE', '/v1/projects/:id', async (c) => { const { p } = await project(c); await db.q('delete from projects where id = $1', [p.id]); return { ok: true }; });
  r.on('POST', '/v1/projects/:id/preview-token', async (c) => { const { p } = await project(c), t = token(18); await db.q('update projects set preview_token = $1 where id = $2', [t, p.id]); return { previewToken: t }; });

  // ---- publishing ----
  const release = async (q: Query, p: Row, body: Omit<Release, 'version' | 'project' | 'publishedAt'>, by: string, note: string) => {
    await q('select id from projects where id = $1 for update', [p.id]);
    const version = Number((await q('select coalesce(max(version), 0) as v from releases where project_id = $1', [p.id]))[0].v) + 1, at = new Date();
    const e = seal({ project: p.id, version, publishedAt: at.toISOString(), ...body }, p.key_id, p.private_key, cfg.secret);
    await q('insert into releases (project_id, version, payload, signature, note, rollback_of, published_by, published_at) values ($1, $2, $3, $4, $5, $6, $7, $8)', [p.id, version, e.payload, e.signature, note, body.rollbackOf ?? null, by, at]);
    return { version, publishedAt: at.toISOString() };
  };
  const appVersions = async (id: string) => (await db.q('select * from app_versions where project_id = $1 order by last_seen desc limit 50', [id]));
  r.on('GET', '/v1/projects/:id/check', async (c) => {
    const { p } = await project(c, true), bundle = toBundle(JSON.parse(p.draft)), last = (await db.q('select * from releases where project_id = $1 order by version desc limit 1', [p.id]))[0];
    return {
      issues: checkBundle(bundle),
      changes: changes(last ? JSON.parse(Buffer.from(last.payload, 'base64').toString()) : undefined, bundle),
      apps: (await appVersions(p.id)).map((v) => ({ appVersion: v.app_version, library: v.library, platform: v.platform, lastSeen: v.last_seen, ...compatibility(bundle, v.supports.split(',')) })),
    };
  });
  r.on('POST', '/v1/projects/:id/publish', async (c) => {
    const { p, by } = await project(c, true), b = await c.json();
    if (b.rev !== undefined && Number(b.rev) !== p.rev) fail(409, 'changed-elsewhere', 'The draft changed after you checked it. Check it again.');
    const bundle = toBundle(JSON.parse(p.draft)), errors = checkBundle(bundle).filter((i) => i.level === 'error');
    if (errors.length) fail(422, 'has-errors', `${errors.length} ${errors.length === 1 ? 'problem has' : 'problems have'} to be fixed before publishing.`, { issues: errors });
    return db.tx((q) => release(q, p, bundle, by, typeof b.note === 'string' ? b.note.trim().slice(0, 200) : ''));
  });
  r.on('POST', '/v1/projects/:id/rollback', async (c) => {
    const { p, by } = await project(c, true), to = Number((await c.json()).to);
    const old = (await db.q('select * from releases where project_id = $1 and version = $2', [p.id, to]))[0] ?? fail(404, 'no-version', 'There is no such version.');
    const { app, screens }: Release = JSON.parse(Buffer.from(old.payload, 'base64').toString());
    return db.tx((q) => release(q, p, { app, screens, rollbackOf: to }, by, `Back to version ${to}`));
  });
  r.on('GET', '/v1/projects/:id/versions', async (c) => { const { p } = await project(c, true); return (await db.q('select version, note, rollback_of, published_by, published_at from releases where project_id = $1 order by version desc limit 200', [p.id])).map((v) => ({ version: v.version, note: v.note, rollbackOf: v.rollback_of ?? undefined, by: v.published_by, publishedAt: v.published_at })); });

  // ---- what phones ask for: public, signed, and never a draft ----
  const header = (c: Ctx, name: string, max: number) => String(c.req.headers[name] ?? '').slice(0, max).replace(/[^\w.,+ ()-]/g, '');
  r.on('GET', '/v1/projects/:id/release', async (c) => {
    const row = (await db.q('select r.*, p.key_id from releases r join projects p on p.id = r.project_id where project_id = $1 order by version desc limit 1', [c.params.id]))[0];
    if (!row) fail(404, 'not-published', 'Nothing has been published for this project yet.');
    const app = header(c, 'x-panelark-app', 40), lib = header(c, 'x-panelark-library', 20), supports = header(c, 'x-panelark-supports', 2000);
    if (app && lib && supports) await db.q(`insert into app_versions (project_id, app_version, library, platform, supports) select $1, $2, $3, $4, $5 where (select count(*) from app_versions where project_id = $1) < 200
      on conflict (project_id, app_version, library, platform) do update set supports = excluded.supports, last_seen = now()`, [c.params.id, app, lib, header(c, 'x-panelark-platform', 20) || 'unknown', supports]);
    c.res.setHeader('Access-Control-Allow-Origin', '*'); c.res.setHeader('Cache-Control', 'no-cache'); c.res.setHeader('ETag', `"${row.version}"`);
    if (c.req.headers['if-none-match'] === `"${row.version}"`) { c.res.writeHead(304).end(); return; }
    return { keyId: row.key_id, payload: row.payload, signature: row.signature };
  });
  r.on('GET', '/v1/preview/:token', async (c) => {
    const p = (await db.q('select * from projects where preview_token = $1', [c.params.token]))[0] ?? fail(404, 'no-preview', 'This preview link is no longer in use. Scan the code again.');
    c.res.setHeader('Cache-Control', 'no-cache'); c.res.setHeader('ETag', `"${p.rev}"`);
    if (c.req.headers['if-none-match'] === `"${p.rev}"`) { c.res.writeHead(304).end(); return; }
    return seal({ project: p.id, version: p.rev, publishedAt: new Date(p.updated_at).toISOString(), draft: true, samples: Object.fromEntries((JSON.parse(p.draft) as Draft).sources.map((x) => [x.name, x.sample ?? null])), ...toBundle(JSON.parse(p.draft)) }, p.key_id, p.private_key, cfg.secret);
  });

  // ---- pictures ----
  const picture = async (id: string): Promise<{ type: string; bytes: Uint8Array } | undefined> => {
    const own = /^[a-z]+$/.test(id) && join(dir('../assets'), `${id}.png`);
    return own && existsSync(own) ? { type: 'image/png', bytes: readFileSync(own) } : (await db.q('select type, bytes from assets where id = $1', [id]))[0] as any;
  };
  r.on('POST', '/v1/projects/:id/assets', async (c) => {
    const { p } = await project(c), b = await c.bytes(5 * MB), type = imageType(b) ?? fail(415, 'not-a-picture', 'Use a PNG, JPEG, WebP or GIF picture.');
    const id = sha256(Buffer.concat([Buffer.from(p.id), b])).slice(0, 32);
    await db.q('insert into assets (id, project_id, type, bytes) values ($1, $2, $3, $4) on conflict (id) do nothing', [id, p.id, type, b]);
    return { id, src: `asset:${id}` };
  });
  r.on('GET', '/v1/projects/:id/assets', async (c) => { const { p } = await project(c); return (await db.q('select id from assets where project_id = $1 order by created_at desc', [p.id])).map((a) => ({ id: a.id, src: `asset:${a.id}` })); });
  r.on('GET', '/v1/assets/:asset', async (c) => {
    const a = await picture(c.params.asset) ?? fail(404, 'no-picture', 'There is no such picture.');
    c.res.writeHead(200, { 'Content-Type': a.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'Access-Control-Allow-Origin': '*', 'X-Content-Type-Options': 'nosniff' }).end(Buffer.from(a.bytes));
  });

  // ---- API keys ----
  r.on('GET', '/v1/projects/:id/keys', async (c) => { const { p } = await project(c); return (await db.q('select id, name, hint, created_at, last_used_at from api_keys where project_id = $1 order by created_at', [p.id])).map((k) => ({ id: k.id, name: k.name, hint: k.hint, createdAt: k.created_at, lastUsedAt: k.last_used_at })); });
  r.on('POST', '/v1/projects/:id/keys', async (c) => {
    const { p } = await project(c), name = text((await c.json()).name, 'The name', 40), key = `plk_${token(30)}`, id = token(9);
    await db.q('insert into api_keys (id, project_id, name, hash, hint) values ($1, $2, $3, $4, $5)', [id, p.id, name, sha256(key), `${key.slice(0, 8)}…`]);
    return { id, name, key };
  });
  r.on('DELETE', '/v1/projects/:id/keys/:key', async (c) => { const { p } = await project(c); await db.q('delete from api_keys where id = $1 and project_id = $2', [c.params.key, p.id]); return { ok: true }; });

  // ---- files for any web hosting: the same addresses as this server, so apps need no change ----
  r.on('GET', '/v1/projects/:id/export', async (c) => {
    const { p } = await project(c, true), row = (await db.q('select * from releases where project_id = $1 order by version desc limit 1', [p.id]))[0] ?? fail(404, 'not-published', 'Nothing has been published for this project yet.');
    const content = Buffer.from(row.payload, 'base64').toString(), files: Record<string, Uint8Array> = { [`v1/projects/${p.id}/release`]: Buffer.from(JSON.stringify({ keyId: p.key_id, payload: row.payload, signature: row.signature })), '.nojekyll': new Uint8Array() };
    for (const id of new Set([...(content + p.draft).matchAll(/"asset:([\w-]+)"/g)].map((m) => m[1]))) { const a = await picture(id); if (a) files[`v1/assets/${id}`] = a.bytes; }
    c.res.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${slug(p.name)}-version-${row.version}.zip"`, 'Cache-Control': 'no-store' }).end(Buffer.from(zipSync(files)));
  });

  // ---- demo app ----
  r.on('GET', '/v1/projects/:id/download/:kind', async (c) => {
    const { p } = await project(c), kind = c.params.kind as DemoKind;
    if (kind !== 'android' && kind !== 'multiplatform') fail(404, 'no-download', 'Choose android or multiplatform.');
    const root = dir('../templates/demo'); if (!existsSync(root)) fail(503, 'no-template', 'The demo app files are missing on this server. Run: npm run sync:mobile');
    const o = new URL(origin(c)), local = ['localhost', '127.0.0.1', '[::1]'].includes(o.hostname);
    if (local) { o.hostname = '10.0.2.2'; o.port = String(cfg.port); }
    const files = buildDemo(readTree(root), { projectId: p.id, name: p.name, publicKey: p.public_key, serverUrl: o.origin, draft: JSON.parse(p.draft) }, kind);
    const zip = zipSync(Object.fromEntries(Object.entries(files).map(([f, b]) => [f, f.endsWith('/gradlew') ? [b, { os: 3, attrs: 0o100755 << 16 }] : b])) as any);
    c.res.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${slug(p.name)}-${kind}.zip"`, 'Cache-Control': 'no-store' }).end(Buffer.from(zip));
  });

  // ---- the website ----
  const serveFile = (c: Ctx) => {
    if (!existsSync(join(cfg.staticDir, 'index.html'))) fail(404, 'not-found', 'The website is not built yet. Run: npm run build. While developing, open http://localhost:5173');
    let path: string; try { path = decodeURIComponent(c.url.pathname); } catch { return fail(400, 'bad-path', 'That address is not valid.'); }
    let file = normalize(join(cfg.staticDir, path));
    if (file !== cfg.staticDir && !file.startsWith(cfg.staticDir + sep)) fail(404, 'not-found', 'Nothing here.');
    if (!existsSync(file) || statSync(file).isDirectory()) { if (extname(file) && !path.startsWith('/docs/')) fail(404, 'not-found', 'Nothing here.'); file = join(cfg.staticDir, 'index.html'); }
    c.res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': file.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache' });
    if (c.req.method === 'HEAD') c.res.end(); else createReadStream(file).pipe(c.res);
  };

  return createServer(async (req, res) => {
    const c: Ctx = {
      req, res, url: new URL(req.url ?? '/', 'http://local'), params: {},
      ip: (cfg.trustProxy && String(req.headers['x-forwarded-for'] ?? '').split(',').pop()?.trim()) || req.socket.remoteAddress || '',
      bytes: (n) => readBytes(req, n),
      json: async () => { const b = await readBytes(req, 5 * MB); if (!b.length) return {}; try { const v = JSON.parse(b.toString('utf8')); return v && typeof v === 'object' ? v : {}; } catch { return fail(400, 'not-json', 'The request is not valid JSON.'); } },
    };
    try {
      res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'same-origin'); res.setHeader('X-Frame-Options', 'SAMEORIGIN');
      if (!c.url.pathname.startsWith('/v1/')) { if (req.method !== 'GET' && req.method !== 'HEAD') fail(405, 'method', 'Not allowed here.'); return serveFile(c) as void; }
      // A web page on another site must not be able to act for the person at this computer.
      if (req.method !== 'GET' && req.headers.origin && !req.headers.authorization) {
        let from = ''; try { from = new URL(req.headers.origin).host; } catch { /* Not an address, for example null. */ }
        if (from !== req.headers.host && from !== (cfg.publicUrl && new URL(cfg.publicUrl).host) && req.headers['sec-fetch-site'] !== 'same-origin') fail(403, 'other-site', 'This request came from another website.');
      }
      const found = r.find(req.method ?? 'GET', c.url.pathname);
      if (!found) return fail(404, 'not-found', 'There is nothing at this address.');
      if (found === 'method') return fail(405, 'method', 'This address does not accept that kind of request.');
      c.params = found.params;
      const out = await found.run(c);
      if (!res.writableEnded && !res.headersSent) { if (!res.hasHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(out ?? null)); }
    } catch (e) {
      const known = e instanceof HttpError;
      if (!known) console.error(e);
      if (res.headersSent) { res.end(); return; }
      res.writeHead(known ? e.status : 500, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ error: known ? e.code : 'server-error', message: known ? e.message : 'Something went wrong on the server.', ...(known ? e.extra : {}) }));
    }
  });
}

let tree: Record<string, Uint8Array> | undefined;
function readTree(root: string): Record<string, Uint8Array> {
  if (tree) return tree;
  tree = {};
  for (const f of readdirSync(root, { recursive: true, withFileTypes: true })) if (f.isFile()) { const p = join(f.parentPath, f.name); tree[relative(root, p).split(sep).join('/')] = readFileSync(p); }
  return tree;
}

/** What is different from the last published version, one line for each screen. */
export function changes(before: Release | undefined, after: { app: Release['app']; screens: Release['screens'] }) {
  const out: { screen?: string; what: 'added' | 'removed' | 'changed' }[] = [];
  const old = before?.screens ?? {};
  for (const id of Object.keys(after.screens)) if (!old[id]) out.push({ screen: id, what: 'added' }); else if (JSON.stringify(old[id]) !== JSON.stringify(after.screens[id])) out.push({ screen: id, what: 'changed' });
  for (const id of Object.keys(old)) if (!after.screens[id]) out.push({ screen: id, what: 'removed' });
  if (before) { const pick = (a: Release['app']) => JSON.stringify([a.name, a.start, a.theme]); if (pick(before.app) !== pick(after.app)) out.push({ what: 'changed' }); }
  return out;
}
