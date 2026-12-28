import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';

export type Row = Record<string, any>;
export interface Query { (sql: string, params?: unknown[]): Promise<Row[]> }
export interface Db { q: Query; tx<T>(run: (q: Query) => Promise<T>): Promise<T>; close(): Promise<void> }

/** Uses PostgreSQL when an address is given, and a built-in copy of it otherwise. */
export async function openDb(url: string | undefined, dataDir: string): Promise<Db> {
  let db: Db;
  if (url) {
    const pool = new pg.Pool({ connectionString: url });
    db = {
      q: async (s, p) => (await pool.query(s, p as any[])).rows,
      tx: async (run) => {
        const c = await pool.connect();
        try { await c.query('begin'); const r = await run(async (s, p) => (await c.query(s, p as any[])).rows); await c.query('commit'); return r; }
        catch (e) { await c.query('rollback'); throw e; } finally { c.release(); }
      },
      close: () => pool.end(),
    };
  } else {
    if (dataDir !== 'memory') mkdirSync(dataDir, { recursive: true });
    const lite = new PGlite(dataDir === 'memory' ? 'memory://' : join(dataDir, 'db'));
    db = { q: async (s, p) => (await lite.query(s, p)).rows as Row[], tx: (run) => lite.transaction((t) => run(async (s, p) => (await t.query(s, p)).rows as Row[])) as Promise<any>, close: () => lite.close() };
  }
  await migrate(db);
  return db;
}

/** Add new steps at the end. Never change one that has been released. */
export const STEPS: string[][] = [[
  `create table accounts (id text primary key, email text not null unique, name text not null, password text not null, created_at timestamptz not null default now())`,
  `create table sessions (token text primary key, account_id text not null references accounts(id) on delete cascade, expires_at timestamptz not null)`,
  `create table projects (id text primary key, owner_id text not null references accounts(id) on delete cascade, name text not null, draft text not null, rev integer not null default 1,
    key_id text not null, public_key text not null, private_key text not null, preview_token text not null unique, created_at timestamptz not null default now(), updated_at timestamptz not null default now())`,
  `create table releases (project_id text not null references projects(id) on delete cascade, version integer not null, payload text not null, signature text not null, note text not null default '', rollback_of integer,
    published_by text not null, published_at timestamptz not null default now(), primary key (project_id, version))`,
  `create table assets (id text primary key, project_id text not null references projects(id) on delete cascade, type text not null, bytes bytea not null, created_at timestamptz not null default now())`,
  `create table api_keys (id text primary key, project_id text not null references projects(id) on delete cascade, name text not null, hash text not null unique, hint text not null, created_at timestamptz not null default now(), last_used_at timestamptz)`,
  `create table app_versions (project_id text not null references projects(id) on delete cascade, app_version text not null, library text not null, platform text not null, supports text not null, last_seen timestamptz not null default now(),
    primary key (project_id, app_version, library, platform))`,
  `create index projects_owner on projects(owner_id)`,
], [
  // Accounts are gone: one password, or none, opens everything on a server.
  `drop table sessions`, `alter table projects drop column owner_id`, `drop table accounts`,
  `create table sessions (token text primary key, lock text not null, expires_at timestamptz not null)`,
]];

async function migrate(db: Db) {
  await db.q('create table if not exists migrations (step integer primary key)');
  const done = Number((await db.q('select coalesce(max(step), 0) as n from migrations'))[0].n);
  for (let i = done; i < STEPS.length; i++) await db.tx(async (q) => { for (const s of STEPS[i]) await q(s); await q('insert into migrations values ($1)', [i + 1]); });
}
