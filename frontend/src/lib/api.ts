import type { Cover, DemoKind, Draft, Fit, Issue } from '@panelark/format';

declare const __SITE__: boolean, __EMBED__: boolean;
/** The public website: home, documentation and components, with no editor and no server. */
export const SITE = __SITE__;
/** The website inside another page, where the address bar is not ours. */
export const EMBED = __EMBED__;

export interface ProjectInfo { id: string; name: string; rev: number; publicKey: string; keyId: string; previewToken: string; createdAt: string; updatedAt: string; live?: number | null; screens?: number; cover?: Cover }
export interface Version { version: number; note: string; rollbackOf?: number; by: string; publishedAt: string }
export interface AppReport { appVersion: string; library: string; platform: string; lastSeen: string; fit: Fit; screens: Record<string, { fit: Fit; components: string[] }> }
export interface Check { issues: Issue[]; changes: { screen?: string; what: 'added' | 'removed' | 'changed' }[]; apps: AppReport[] }
export interface ApiKey { id: string; name: string; hint: string; createdAt: string; lastUsedAt?: string | null }
/** `access` is "in", or what is missing: the password, or being at the computer it runs on. */
export interface ServerInfo { serverUrl: string; lanUrl?: string; access: 'in' | 'password' | 'elsewhere'; password: boolean }

export interface Api {
  info(): Promise<ServerInfo>;
  signIn(password: string): Promise<void>;
  signOut(): Promise<void>;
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
  /** The live version as files for any web hosting. */
  files(id: string): Promise<Blob>;
  assetUrl(src: string): string;
}

export class ApiError extends Error { code: string; status: number; constructor(status: number, code: string, message: string) { super(message); this.code = code; this.status = status; } }

async function call(method: string, path: string, body?: unknown): Promise<any> {
  let r: Response;
  try { r = await fetch('/v1' + path, { method, headers: body instanceof Blob || body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : body instanceof Blob ? body : JSON.stringify(body) }); }
  catch { throw new ApiError(0, 'offline', 'The Panelark server did not answer. Check that it is running.'); }
  if ((r.headers.get('content-type') ?? '').includes('zip')) return r.blob();
  const v = await r.json().catch(() => null);
  if (r.status === 401 && v?.error === 'signed-out') window.dispatchEvent(new Event('panelark-locked'));
  if (!r.ok) throw new ApiError(r.status, v?.error ?? 'offline', v?.message ?? 'The Panelark server did not answer. Check that it is running.');
  return v;
}
const p = (id: string, rest = '') => `/projects/${encodeURIComponent(id)}${rest}`;

export const api: Api = {
  info: () => call('GET', '/info'),
  signIn: (password) => call('POST', '/auth/login', { password }),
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
  files: (id) => call('GET', p(id, '/export')),
  assetUrl: (src) => (!src.startsWith('asset:') ? src : SITE ? `${EMBED ? '.' : ''}/plants/${src.slice(6)}.png` : `/v1/assets/${encodeURIComponent(src.slice(6))}`),
};
