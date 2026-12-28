import type { Cover, DemoKind, Draft, Fit, Issue } from '@panelark/format';
import { demoApi } from './demo.ts';

declare const __DEMO__: boolean;
export const DEMO = __DEMO__;

export interface Account { id: string; email: string; name: string }
export interface ProjectInfo { id: string; name: string; rev: number; publicKey: string; keyId: string; previewToken: string; createdAt: string; updatedAt: string; live?: number | null; screens?: number; cover?: Cover }
export interface Version { version: number; note: string; rollbackOf?: number; by: string; publishedAt: string }
export interface AppReport { appVersion: string; library: string; platform: string; lastSeen: string; fit: Fit; screens: Record<string, { fit: Fit; components: string[] }> }
export interface Check { issues: Issue[]; changes: { screen?: string; what: 'added' | 'removed' | 'changed' }[]; apps: AppReport[] }
export interface ApiKey { id: string; name: string; hint: string; createdAt: string; lastUsedAt?: string | null }
export interface ServerInfo { serverUrl: string; lanUrl?: string; signups: boolean }

export interface Api {
  info(): Promise<ServerInfo>;
  me(): Promise<Account | null>;
  signUp(name: string, email: string, password: string): Promise<Account>;
  signIn(email: string, password: string): Promise<Account>;
  signOut(): Promise<void>;
  deleteAccount(password: string): Promise<void>;
  updateAccount(change: { name?: string; email?: string; password?: string; newPassword?: string }): Promise<Account>;
  projects(): Promise<ProjectInfo[]>;
  create(name: string, template: 'shop' | 'blank'): Promise<ProjectInfo>;
  project(id: string): Promise<ProjectInfo & { draft: Draft }>;
  save(id: string, rev: number, draft: Draft): Promise<ProjectInfo>;
  remove(id: string): Promise<void>;
  check(id: string): Promise<Check>;
  publish(id: string, rev: number, note: string): Promise<{ version: number }>;
  rollback(id: string, to: number): Promise<{ version: number }>;
  versions(id: string): Promise<Version[]>;
  keys(id: string): Promise<ApiKey[]>;
  addKey(id: string, name: string): Promise<{ key: string }>;
  removeKey(id: string, key: string): Promise<void>;
  renewPreview(id: string): Promise<{ previewToken: string }>;
  upload(id: string, file: File): Promise<{ src: string }>;
  pictures(id: string): Promise<{ src: string }[]>;
  download(id: string, kind: DemoKind): Promise<Blob>;
  assetUrl(src: string): string;
}

export class ApiError extends Error { code: string; status: number; constructor(status: number, code: string, message: string) { super(message); this.code = code; this.status = status; } }

async function call(method: string, path: string, body?: unknown): Promise<any> {
  let r: Response;
  try { r = await fetch('/v1' + path, { method, headers: body instanceof Blob || body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : body instanceof Blob ? body : JSON.stringify(body) }); }
  catch { throw new ApiError(0, 'offline', 'The Panelark server did not answer. Check that it is running.'); }
  if ((r.headers.get('content-type') ?? '').includes('zip')) return r.blob();
  const v = await r.json().catch(() => null);
  if (!r.ok) throw new ApiError(r.status, v?.error ?? 'offline', v?.message ?? 'The Panelark server did not answer. Check that it is running.');
  return v;
}
const p = (id: string, rest = '') => `/projects/${encodeURIComponent(id)}${rest}`;

const httpApi: Api = {
  info: () => call('GET', '/info'),
  me: () => call('GET', '/auth/me').catch((e) => { if (e.status === 401) return null; throw e; }),
  signUp: (name, email, password) => call('POST', '/auth/signup', { name, email, password }),
  signIn: (email, password) => call('POST', '/auth/login', { email, password }),
  updateAccount: (change) => call('PUT', '/auth/me', change),
  deleteAccount: (password) => call('DELETE', '/auth/me', { password }),
  signOut: () => call('POST', '/auth/logout'),
  projects: () => call('GET', '/projects'),
  create: (name, template) => call('POST', '/projects', { name, template }),
  project: (id) => call('GET', p(id)),
  save: (id, rev, draft) => call('PUT', p(id), { rev, draft }),
  remove: (id) => call('DELETE', p(id)),
  check: (id) => call('GET', p(id, '/check')),
  publish: (id, rev, note) => call('POST', p(id, '/publish'), { rev, note }),
  rollback: (id, to) => call('POST', p(id, '/rollback'), { to }),
  versions: (id) => call('GET', p(id, '/versions')),
  keys: (id) => call('GET', p(id, '/keys')),
  addKey: (id, name) => call('POST', p(id, '/keys'), { name }),
  removeKey: (id, key) => call('DELETE', p(id, `/keys/${key}`)),
  renewPreview: (id) => call('POST', p(id, '/preview-token')),
  upload: (id, file) => call('POST', p(id, '/assets'), file),
  pictures: (id) => call('GET', p(id, '/assets')),
  download: (id, kind) => call('GET', p(id, `/download/${kind}`)),
  assetUrl: (src) => (src.startsWith('asset:') ? `/v1/assets/${encodeURIComponent(src.slice(6))}` : src),
};

export const api: Api = DEMO ? demoApi : httpApi;
