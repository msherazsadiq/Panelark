// Stands in for the server in the live demo. Everything stays in this browser.
import { buildDemo, checkBundle, compatibility, cover, newDraft, toBundle } from '@panelark/format';
import type { Bundle, DemoKind, Draft } from '@panelark/format';
import type { Api, ApiKey, ProjectInfo, Version } from './api.ts';

interface Saved { info: ProjectInfo; draft: Draft; versions: (Version & { bundle: Bundle })[]; keys: ApiKey[]; pictures: Record<string, string> }
const STORE = 'panelark-demo-1';
let memory: Record<string, Saved> | undefined;
const all = (): Record<string, Saved> => { if (!memory) { try { memory = JSON.parse(localStorage.getItem(STORE) ?? '{}'); } catch { memory = {}; } } return memory!; };
const keep = () => { try { localStorage.setItem(STORE, JSON.stringify(all())); } catch { /* The browser is full or private. The demo still works until the page closes. */ } };
const get = (id: string) => { const s = all()[id]; if (!s) throw new Error('There is no project with this id in this browser.'); return s; };
const random = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => (b % 36).toString(36)).join('');
const b64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b)));
const now = () => new Date().toISOString();
const OLD_APP = ['column', 'row', 'stack', 'scroll', 'list', 'card', 'spacer', 'text', 'image', 'icon', 'divider', 'badge', 'button', 'textField', 'topBar', 'bottomTabs', 'sheet'];
const NEW_APP = [...OLD_APP, 'switch', 'checkbox', 'select'];
const strip = ({ bundle: _b, ...v }: Version & { bundle: Bundle }): Version => v;

function publish(s: Saved, bundle: Bundle, note: string, rollbackOf?: number) {
  const version = (s.versions[0]?.version ?? 0) + 1;
  s.versions.unshift({ version, note, rollbackOf, by: 'You', publishedAt: now(), bundle: structuredClone(bundle) });
  s.info.live = version; keep();
  return { version };
}

export const demoApi: Api = {
  info: async () => ({ serverUrl: 'http://10.0.2.2:8080', signups: false }),
  me: async () => ({ id: 'demo', email: '', name: 'Demo' }),
  signUp: async () => ({ id: 'demo', email: '', name: 'Demo' }),
  signIn: async () => ({ id: 'demo', email: '', name: 'Demo' }),
  signOut: async () => {},
  updateAccount: async () => { throw new Error('There are no accounts in this demo.'); },
  deleteAccount: async () => { memory = {}; keep(); },
  projects: async () => {
    if (!Object.keys(all()).length) await demoApi.create('Plant shop', 'shop');
    return Object.values(all()).map((s) => ({ ...s.info, screens: Object.keys(s.draft.screens).length, cover: cover(s.draft) })).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },
  create: async (name, template) => {
    const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app'}-${random(5)}`;
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const info: ProjectInfo = { id, name, rev: 1, publicKey: b64(await crypto.subtle.exportKey('spki', k.publicKey)), keyId: random(12), previewToken: random(24), createdAt: now(), updatedAt: now(), live: null };
    all()[id] = { info, draft: newDraft(id, name, template), versions: [], keys: [], pictures: {} }; keep();
    return info;
  },
  project: async (id) => { const s = get(id); return { ...structuredClone(s.info), draft: structuredClone(s.draft) }; },
  save: async (id, _rev, draft) => { const s = get(id); s.draft = structuredClone(draft); s.info = { ...s.info, rev: s.info.rev + 1, name: draft.app.name, updatedAt: now() }; keep(); return s.info; },
  remove: async (id) => { delete all()[id]; keep(); },
  check: async (id) => {
    const s = get(id), bundle = toBundle(s.draft), last = s.versions[0]?.bundle, changes: { screen?: string; what: 'added' | 'removed' | 'changed' }[] = [];
    for (const [k, v] of Object.entries(bundle.screens)) if (!last?.screens[k]) changes.push({ screen: k, what: 'added' }); else if (JSON.stringify(last.screens[k]) !== JSON.stringify(v)) changes.push({ screen: k, what: 'changed' });
    for (const k of Object.keys(last?.screens ?? {})) if (!bundle.screens[k]) changes.push({ screen: k, what: 'removed' });
    if (last && JSON.stringify([last.app.name, last.app.start, last.app.theme]) !== JSON.stringify([bundle.app.name, bundle.app.start, bundle.app.theme])) changes.push({ what: 'changed' });
    const app = (appVersion: string, platform: string, supports: string[], days: number) => ({ appVersion, library: '0.1.0', platform, lastSeen: new Date(Date.now() - days * 864e5).toISOString(), ...compatibility(bundle, supports) });
    return { issues: checkBundle(bundle), changes, apps: s.versions.length ? [app('2.1 (example)', 'android', NEW_APP, 0), app('1.8 (example)', 'android', OLD_APP, 3)] : [] };
  },
  publish: async (id, _rev, note) => { const s = get(id); const b = toBundle(s.draft); if (checkBundle(b).some((i) => i.level === 'error')) throw new Error('Fix the problems before publishing.'); return publish(s, b, note); },
  rollback: async (id, to) => { const s = get(id), v = s.versions.find((x) => x.version === to); if (!v) throw new Error('There is no such version.'); return publish(s, v.bundle, `Back to version ${to}`, to); },
  versions: async (id) => get(id).versions.map(strip),
  keys: async (id) => get(id).keys,
  addKey: async (id, name) => { const s = get(id), key = `plk_demo_${random(20)}`; s.keys.push({ id: random(8), name, hint: `${key.slice(0, 12)}…`, createdAt: now() }); keep(); return { key }; },
  removeKey: async (id, key) => { const s = get(id); s.keys = s.keys.filter((k) => k.id !== key); keep(); },
  renewPreview: async (id) => { const s = get(id); s.info.previewToken = random(24); keep(); return { previewToken: s.info.previewToken }; },
  upload: async (id, file) => {
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error('Use a PNG, JPEG, WebP or GIF picture.');
    if (file.size > 1.5e6) throw new Error('In this demo a picture can be up to 1.5 MB.');
    const url = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(file); });
    const name = random(16); get(id).pictures[name] = url; keep();
    return { src: `asset:${name}1` };
  },
  pictures: async (id) => Object.keys(get(id).pictures).map((n) => ({ src: `asset:${n}1` })),
  download: async (id, kind: DemoKind) => {
    const s = get(id), { zipSync } = await import('fflate');
    const r = await fetch('./demo-template.json'); if (!r.ok) throw new Error('The demo app files are missing from this page.');
    const t = await r.json() as Record<string, string>;
    const files = Object.fromEntries(Object.entries(t).map(([f, v]) => [f, Uint8Array.from(atob(v), (c) => c.charCodeAt(0))]));
    const made = buildDemo(files, { projectId: s.info.id, name: s.info.name, publicKey: s.info.publicKey, serverUrl: 'http://10.0.2.2:8080', draft: s.draft }, kind);
    return new Blob([zipSync(Object.fromEntries(Object.entries(made).map(([f, b]) => [f, f.endsWith('/gradlew') ? [b, { os: 3, attrs: 0o100755 << 16 }] : b])) as any) as Uint8Array<ArrayBuffer>], { type: 'application/zip' });
  },
  assetUrl: (src) => {
    if (!src.startsWith('asset:')) return src;
    const name = src.slice(6);
    if (/^(monstera|cactus|snake|coin)$/.test(name)) return `./plants/${name}.png`;
    for (const s of Object.values(all())) if (s.pictures[name.slice(0, -1)]) return s.pictures[name.slice(0, -1)];
    return '';
  },
};
