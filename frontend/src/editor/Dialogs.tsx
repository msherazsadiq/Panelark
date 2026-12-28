import type { Endpoint } from '@panelark/format';
import qrcode from 'qrcode-generator';
import { useEffect, useState } from 'react';
import { api } from '../lib/api.ts';
import type { Check } from '../lib/api.ts';
import { useStore } from '../lib/store.ts';
import { find } from '../lib/tree.ts';
import { Button, Copy, Dialog, I, IconButton, ago, useLoad } from '../lib/ui.tsx';
import { Player } from './Player.tsx';

export function Publish({ onClose }: { onClose(): void }) {
  const { info, flush, select } = useStore.getState(), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState<number>(), [error, setError] = useState<string>();
  const { value: c, error: failed } = useLoad<Check>(async () => { if (!(await flush())) throw new Error(useStore.getState().saveError ?? 'The draft could not be saved.'); return api.check(info!.id); }, []);
  const errors = c?.issues.filter((i) => i.level === 'error') ?? [], warnings = c?.issues.filter((i) => i.level === 'warning') ?? [];
  const go = async () => { setBusy(true); setError(undefined); try { const i = useStore.getState().info!; const r = await api.publish(i.id, i.rev, note); useStore.setState({ info: { ...i, live: r.version } }); setDone(r.version); } catch (e) { setError((e as Error).message); } setBusy(false); };
  const show = (screen?: string, node?: string) => { onClose(); if (!screen) return; const s = useStore.getState().draft!.screens[screen]; select({ screen, nodes: node && s && find(s, node) && node !== s.layout.id ? [node] : [] }); window.dispatchEvent(new CustomEvent('panelark-fit', { detail: screen })); };
  const title = (id: string) => useStore.getState().draft!.screens[id]?.title || id;
  if (done) return <Dialog title="Published" onClose={onClose} foot={<Button kind="ink" onClick={onClose}>Done</Button>}><div className="done"><span><I n="check" s={30} w={3} /></span><h3>Version {done} is live</h3><p>Installed apps show it the next time they open.</p></div></Dialog>;
  return <Dialog title="Publish" wide onClose={onClose} foot={<><span className="bad">{error}</span><Button onClick={onClose}>Cancel</Button><Button kind="ink" busy={busy} disabled={!c || errors.length > 0 || (!c.changes.length && !!info?.live)} onClick={go}>{c && !c.changes.length && info?.live ? 'Nothing to publish' : 'Publish'}</Button></>}>
    {failed ? <p className="bad">{failed}</p> : !c ? <p className="wait"><span className="spin" />Checking every screen</p> : <div className="pub">
      <div>
        <h3>{errors.length ? `Fix ${errors.length} ${errors.length === 1 ? 'problem' : 'problems'} first` : 'Ready to publish'}</h3>
        {[...errors, ...warnings].map((i, k) => <button key={k} type="button" className={`issue ${i.level}`} onClick={() => show(i.screen, i.node)}><I n="warn" /><span><b>{i.message}</b><small>{i.screen ? `${title(i.screen)}. ` : ''}{i.fix}</small></span></button>)}
        {c.issues.length ? null : <p className="ok"><I n="check" />No problems found.</p>}
        <h3>What changes</h3>
        {c.changes.length ? <ul className="changes">{c.changes.map((x, k) => <li key={k}><em className={x.what}>{x.what}</em>{x.screen ? title(x.screen) : 'Name, start screen or theme'}</li>)}</ul> : <p className="tip">Nothing since the last version.</p>}
      </div>
      <div>
        <h3>Installed apps</h3>
        {c.apps.length ? <table className="apps"><tbody>{c.apps.map((a, k) => { const bad = Object.entries(a.screens).filter(([, s]) => s.fit !== 'same'); return <tr key={k}><td><b>{a.appVersion}</b><small>{a.platform === 'ios' ? 'iPhone' : 'Android'}, seen {ago(a.lastSeen)}</small></td><td><span className={`fit ${a.fit}`}>{{ same: 'Shows everything', simpler: 'Shows a simpler version', missing: 'Leaves something out' }[a.fit]}</span>{bad.map(([s, v]) => <small key={s}>{title(s)}: {v.components.join(', ')}</small>)}</td></tr>; })}</tbody></table> : <p className="tip">Apps are listed here after they open with a published version. You will see how each version shows your screens.</p>}
        <label className="field"><span>Note for your team</span><input value={note} maxLength={200} placeholder="What changed?" onChange={(e) => setNote(e.target.value)} /></label>
      </div></div>}
  </Dialog>;
}

export function Versions({ onClose, id }: { onClose(): void; id: string }) {
  const { value, error, reload } = useLoad(() => api.versions(id), [id]), [busy, setBusy] = useState<number>(), [bad, setBad] = useState<string>(), [sure, setSure] = useState<number>();
  const back = async (v: number) => { setBusy(v); setBad(undefined); try { const r = await api.rollback(id, v); const i = useStore.getState().info; if (i?.id === id) useStore.setState({ info: { ...i, live: r.version } }); reload(); } catch (e) { setBad((e as Error).message); } setBusy(undefined); setSure(undefined); };
  return <Dialog title="Versions" onClose={onClose}>{error ? <p className="bad">{error}</p> : null}{bad ? <p className="bad">{bad}</p> : null}{value?.length === 0 ? <p className="tip">Nothing has been published yet.</p> : null}<ul className="versions">{value?.map((v, i) => <li key={v.version}><div><b>Version {v.version}</b>{i === 0 ? <em>Live</em> : null}<small>{v.note || (v.rollbackOf ? `Back to version ${v.rollbackOf}` : 'No note')}</small><small>{v.by}, {ago(v.publishedAt)}</small></div>{i === 0 ? null : sure === v.version ? <Button kind="ink" busy={busy === v.version} onClick={() => back(v.version)}>Put version {v.version} live</Button> : <Button onClick={() => setSure(v.version)}>Go back to this</Button>}</li>)}</ul>{value?.length ? <p className="tip">Going back publishes the old screens as a new version. Your draft stays as it is.</p> : null}</Dialog>;
}

function Qr({ text }: { text: string }) {
  const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return <svg className="qr" viewBox={`-3 -3 ${n + 6} ${n + 6}`} role="img" aria-label="Preview code"><rect x="-3" y="-3" width={n + 6} height={n + 6} fill="#fff" /><path d={d} fill="#18181B" shapeRendering="crispEdges" /></svg>;
}
export function Preview({ onClose }: { onClose(): void }) {
  const draft = useStore((s) => s.draft)!, info = useStore((s) => s.info)!, pick = useStore.getState().pick, [dark, setDark] = useState(false), [run, setRun] = useState(0), [server, setServer] = useState('');
  useEffect(() => { api.info().then((i) => setServer(i.lanUrl ?? i.serverUrl), () => {}); }, []);
  const link = `panelark://preview?${new URLSearchParams({ server, token: info.previewToken, key: info.publicKey })}`;
  return <Dialog title="Preview" wide onClose={onClose}><div className="previewbox">
    <div className="phone"><Player key={run} draft={draft} start={run ? undefined : pick?.screen} dark={dark} /></div>
    <div><h3>Try it here</h3><p>Taps, arrows, forms and sheets work. Data comes from your examples.</p><div className="btnrow"><Button onClick={() => setRun(run + 1)}>Start again</Button><Button icon={dark ? 'sun' : 'moon'} onClick={() => setDark(!dark)}>{dark ? 'Light' : 'Dark'}</Button></div>
      <h3>See it on a phone</h3><p>Run the <a href="/docs/demo-app" target="_blank">demo app</a> on it once, then scan this with the phone’s camera. The phone follows your edits while you work.</p><Qr text={link} /><p className="tip">The phone has to reach {server || 'your server'}. On your own computer, use the same Wi-Fi.</p><Copy text={link} label="Copy the link" /><Button onClick={async () => { const r = await api.renewPreview(info.id); useStore.setState({ info: { ...info, ...r } }); }}>Make a new code</Button><p className="tip">Anyone with the code can see the draft. A new code turns the old one off.</p></div>
  </div></Dialog>;
}

export function Sample({ value, onChange }: { value: unknown; onChange(v: never): void }) {
  const [t, setT] = useState(() => JSON.stringify(value ?? null, null, 2)), [bad, setBad] = useState('');
  return <><textarea className="mono" rows={9} spellCheck={false} aria-label="Example response" value={t} onChange={(e) => { setT(e.target.value); try { onChange(JSON.parse(e.target.value) as never); setBad(''); } catch (x) { setBad((x as Error).message); } }} />{bad ? <p className="bad">Not valid JSON yet. {bad}</p> : null}</>;
}
/** Asks an API once, from this browser, and keeps the answer as the example. */
function FromApi({ path, onGot }: { path: string; onGot(v: never): void }) {
  const [url, setUrl] = useState(''), [busy, setBusy] = useState(false), [said, setSaid] = useState<{ bad: boolean; t: string }>();
  const get = async () => { setBusy(true); setSaid(undefined); try {
    const u = new URL(url.trim()); if (!/^https?:$/.test(u.protocol)) throw new Error('Use an address that starts with https:// or http://.');
    const r = await fetch(u, { credentials: 'omit', headers: { Accept: 'application/json' } }); if (!r.ok) throw new Error(`Your API answered with ${r.status}.`);
    const v = await r.json().catch(() => { throw new Error('The answer is not JSON.'); }), few = Array.isArray(v) ? v.slice(0, 8) : v; if (JSON.stringify(few).length > 200_000) throw new Error('The answer is very long. Paste a shorter one below.');
    onGot(few as never); setSaid({ bad: false, t: Array.isArray(v) ? `Got ${v.length} items${v.length > 8 ? ' and kept the first 8' : ''}.` : 'Got one item.' });
  } catch (e) { setSaid({ bad: true, t: e instanceof TypeError ? (/URL/.test(e.message) ? 'That is not a full address. It starts with https://.' : 'The browser could not read it. Many APIs allow only their own website. Open the address in a new tab, copy the answer and paste it below.') : (e as Error).message }); } setBusy(false); };
  return <div className="fromapi"><form onSubmit={(e) => { e.preventDefault(); void get(); }}><input aria-label="Address of your API" className="mono" placeholder={`https://api.example.com${path}`} value={url} onChange={(e) => setUrl(e.target.value)} /><Button type="submit" icon="download" busy={busy} disabled={!url.trim()}>Get example</Button></form>{said ? <p className={said.bad ? 'bad' : 'ok'} role="status">{said.t}</p> : null}</div>;
}
export function DataDialog({ onClose }: { onClose(): void }) {
  const draft = useStore((s) => s.draft)!, { edit } = useStore.getState(), [open, setOpen] = useState(0), [got, setGot] = useState(0);
  const name = (v: string) => v.replace(/[^A-Za-z0-9._-]/g, ''), free = (b: string, l: { name: string }[]) => { let n = b, i = 2; while (l.some((x) => x.name === n)) n = `${b}${i++}`; return n; };
  const rename = (i: number, v: string) => edit((d) => { const old = d.sources[i].name; d.sources[i].name = name(v); for (const s of Object.values(d.screens)) for (const x of Object.values(s.data ?? {})) if (x.source === old) x.source = name(v); }, `sn${i}`);
  return <Dialog title="Data" wide onClose={onClose} foot={<Button kind="ink" onClick={onClose}>Done</Button>}>
    <p className="lead">Screens use names such as products.list. The app holds the real addresses, so a screen can never send anything to an unknown server.</p>
    <h3>Sources <small>what screens show</small></h3>
    {draft.sources.map((s, i) => <div key={i} className="src"><div className="srchead"><input aria-label="Source name" value={s.name} onChange={(e) => rename(i, e.target.value)} /><span>GET</span><input aria-label="Path" className="mono" value={s.path} onChange={(e) => edit((d) => { d.sources[i].path = e.target.value; }, `sp${i}`)} /><Button kind="plain" onClick={() => setOpen(open === i ? -1 : i)}>{open === i ? 'Hide example' : 'Example'}</Button><IconButton icon="trash" label="Remove source" onClick={() => edit((d) => { d.sources.splice(i, 1); })} /></div>{open === i ? <><p className="tip">The editor draws your screens with an example answer from your API. Get one, or paste it. It is never published.</p><FromApi path={s.path} onGot={(v) => { edit((d) => { d.sources[i].sample = v; }); setGot((n) => n + 1); }} /><Sample key={`${i}-${got}`} value={s.sample} onChange={(v) => edit((d) => { d.sources[i].sample = v; }, `sv${i}`)} /></> : null}</div>)}
    <Button icon="plus" onClick={() => { edit((d) => { d.sources.push({ name: free('items.list', d.sources), path: '/items', sample: [{ id: '1', name: 'First item' }, { id: '2', name: 'Second item' }] }); }); setOpen(draft.sources.length); }}>Add source</Button>
    <h3>Endpoints <small>where forms send</small></h3>
    {draft.endpoints.map((s, i) => <div key={i} className="src"><div className="srchead"><input aria-label="Endpoint name" value={s.name} onChange={(e) => edit((d) => { d.endpoints[i].name = name(e.target.value); }, `en${i}`)} /><select aria-label="Method" value={s.method} onChange={(e) => edit((d) => { d.endpoints[i].method = e.target.value as Endpoint['method']; })}>{['POST', 'PUT', 'PATCH', 'DELETE'].map((m) => <option key={m}>{m}</option>)}</select><input aria-label="Path" className="mono" value={s.path} onChange={(e) => edit((d) => { d.endpoints[i].path = e.target.value; }, `ep${i}`)} /><IconButton icon="trash" label="Remove endpoint" onClick={() => edit((d) => { d.endpoints.splice(i, 1); })} /></div></div>)}
    <Button icon="plus" onClick={() => edit((d) => { d.endpoints.push({ name: free('item.create', d.endpoints), method: 'POST', path: '/items' }); })}>Add endpoint</Button>
    <h3>From your app <small>names your developers registered</small></h3>
    <div className="two"><label className="field"><span>Functions, one per line</span><textarea rows={3} value={(draft.app.natives ?? []).join('\n')} placeholder="openCamera" onChange={(e) => edit((d) => { d.app.natives = e.target.value.split('\n').map(name).filter((v, k, l) => v || k === l.length - 1); }, 'nat')} /></label><label className="field"><span>Own components, one per line</span><textarea rows={3} value={(draft.app.components ?? []).join('\n')} placeholder="map" onChange={(e) => edit((d) => { d.app.components = e.target.value.split('\n').map(name).filter((v, k, l) => v || k === l.length - 1); }, 'cmp')} /></label></div>
  </Dialog>;
}

export function ThemeDialog({ onClose }: { onClose(): void }) {
  const theme = useStore((s) => s.draft!.app.theme), app = useStore((s) => s.draft!.app), { edit } = useStore.getState(), [fresh, setFresh] = useState('');
  const cell = (mode: 'colors' | 'dark', k: string) => <label className="swatch"><input type="color" aria-label={`${k}, ${mode === 'dark' ? 'dark' : 'light'}`} value={(theme[mode]?.[k] ?? theme.colors[k]).slice(0, 7)} onChange={(e) => edit((d) => { (d.app.theme[mode] ??= {})[k] = e.target.value.toUpperCase(); }, `th${mode}${k}`)} /><code>{theme[mode]?.[k] ?? 'same'}</code></label>;
  const core = ['primary', 'onPrimary', 'background', 'surface', 'text', 'quiet', 'line', 'danger', 'success'];
  return <Dialog title="Theme" onClose={onClose} foot={<Button kind="ink" onClick={onClose}>Done</Button>}>
    <label className="field"><span>App name</span><input value={app.name} maxLength={60} onChange={(e) => edit((d) => { d.app.name = e.target.value; }, 'name')} /></label>
    <table className="theme"><thead><tr><th>Color</th><th>Light</th><th>Dark</th><th /></tr></thead><tbody>{Object.keys(theme.colors).map((k) => <tr key={k}><td>{k}</td><td>{cell('colors', k)}</td><td>{cell('dark', k)}</td><td>{core.includes(k) ? null : <IconButton icon="trash" label={`Remove ${k}`} onClick={() => edit((d) => { delete d.app.theme.colors[k]; delete d.app.theme.dark?.[k]; })} />}</td></tr>)}</tbody></table>
    <form className="addrow" onSubmit={(e) => { e.preventDefault(); const k = fresh.replace(/[^A-Za-z0-9]/g, '').replace(/^\d+/, ''); if (!k || k in theme.colors) return; edit((d) => { d.app.theme.colors[k] = '#2F6BF2'; (d.app.theme.dark ??= {})[k] = '#7FA5FF'; }); setFresh(''); }}><input aria-label="New color name" placeholder="New color name" value={fresh} onChange={(e) => setFresh(e.target.value)} /><Button type="submit" icon="plus">Add color</Button></form>
    <label className="field"><span>Corners of buttons and fields: {theme.radius ?? 14}</span><input type="range" min={0} max={28} value={theme.radius ?? 14} onChange={(e) => edit((d) => { d.app.theme.radius = Number(e.target.value); }, 'rad')} /></label>
  </Dialog>;
}

export function JsonDialog({ onClose }: { onClose(): void }) {
  const draft = useStore((s) => s.draft)!, pick = useStore.getState().pick, id = pick?.screen ?? draft.app.start, text = JSON.stringify(draft.screens[id], null, 2);
  return <Dialog title={`${draft.screens[id].title || id} as JSON`} wide onClose={onClose} foot={<Copy text={text} label="Copy JSON" />}><p className="tip">This is what the phone receives. There is no code in it.</p><pre className="json">{text}</pre></Dialog>;
}
