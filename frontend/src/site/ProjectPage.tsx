import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import type { DemoKind } from '@panelark/format';
import { Versions } from '../editor/Dialogs.tsx';
import { DEMO, api } from '../lib/api.ts';
import { Button, Copy, Dialog, I, IconButton, ago, save, useLoad, useTitle } from '../lib/ui.tsx';
import { useAccount } from './Site.tsx';
import { Code } from './Code.tsx';

export function DownloadButtons({ id, name }: { id: string; name: string }) {
  const [busy, setBusy] = useState<DemoKind>(), [bad, setBad] = useState('');
  const get = async (k: DemoKind) => { setBusy(k); setBad(''); try { await save(await api.download(id, k), `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app'}-${k}.zip`); } catch (e) { setBad((e as Error).message); } setBusy(undefined); };
  return <div><div className="dl2"><button type="button" onClick={() => get('android')} disabled={!!busy}><I n="download" s={22} /><span><b>Android app</b><small>Opens in Android Studio</small></span>{busy === 'android' ? <span className="spin" /> : null}</button><button type="button" onClick={() => get('multiplatform')} disabled={!!busy}><I n="download" s={22} /><span><b>Android and iPhone app</b><small>Android Studio, and Xcode on a Mac</small></span>{busy === 'multiplatform' ? <span className="spin" /> : null}</button></div>{bad ? <p className="bad">{bad}</p> : null}</div>;
}

export function ProjectPage() {
  const { id = '' } = useParams(), me = useAccount(), { value: p, error } = useLoad(() => api.project(id), [id]), info = useLoad(() => api.info(), []), keys = useLoad(() => api.keys(id), [id]), [dlg, setDlg] = useState<'versions' | 'key' | 'delete'>(), [made, setMade] = useState(''), [name, setName] = useState(''), [bad, setBad] = useState(''), go = useNavigate();
  useTitle(p?.name ?? 'Project');
  if (me === null) return <Navigate to="/signin" replace />;
  if (error) return <main className="center"><h1>This project did not open</h1><p>{error}</p><Link className="btn ink" to="/projects">Your projects</Link></main>;
  if (!p) return <main className="center"><p className="wait"><span className="spin" />Loading the project</p></main>;
  const server = info.value?.serverUrl.replace(/\/\/(localhost|127\.0\.0\.1)/, '//10.0.2.2') ?? '';
  const setup = `val panelark = PanelarkClient(\n    serverUrl = "${server}",\n    projectId = "${p.id}",\n    publicKey = "${p.publicKey}",\n    dataBaseUrl = "https://api.example.com",\n) {\n${p.draft.sources.map((s) => `    source("${s.name}", get("${s.path}"))`).join('\n')}${p.draft.endpoints.length ? '\n' : ''}${p.draft.endpoints.map((e) => `    endpoint("${e.name}", ${e.method.toLowerCase()}("${e.path}"))`).join('\n')}\n}\n\nsetContent { PanelarkApp(panelark) }`;
  return <main className="wrap page project">
    <p className="crumb"><Link to="/projects">Projects</Link></p>
    <div className="phead2"><div><h1>{p.name}</h1><p>{Object.keys(p.draft.screens).length} screens. {p.live ? `Version ${p.live} is live.` : 'Not published yet.'}</p></div><div className="btnrow"><Button icon="history" className="big" onClick={() => setDlg('versions')}>Versions</Button><Link className="btn ink big" to={`/projects/${id}/edit`}>Open the editor</Link></div></div>
    <section><h2>Project values</h2><p>Your app needs these two. Both are safe to put inside an app.</p><dl className="vals"><div><dt>Project ID</dt><dd><code>{p.id}</code><Copy text={p.id} /></dd></div><div><dt>Public key</dt><dd><code>{p.publicKey}</code><Copy text={p.publicKey} /></dd></div></dl></section>
    <section><h2>Try it on a phone</h2><p>A complete demo app for this project. The values above, the library and your example data are already inside. Unzip it, open the folder and press Run.</p>{p.live ? null : <p className="notice"><I n="info" />Publish once in the editor first, so the app has something to show.</p>}<DownloadButtons id={id} name={p.name} /><p className="tip">First time? Follow the <Link to="/docs/demo-app">demo app steps</Link>.</p></section>
    <section><h2>Add it to your own app</h2><p>After <Link to="/docs/install">adding the library</Link>, use this. It already has your project’s values and data names.</p><Code lang="kotlin" title="MainActivity.kt" code={setup} /></section>
    <section><h2>API keys</h2><p>For your build system or scripts, to publish without opening the editor. Never put one in an app. <Link to="/docs/api-keys">How to use them</Link></p>
      {keys.value?.length ? <ul className="keys">{keys.value.map((k) => <li key={k.id}><I n="key" /><div><b>{k.name}</b><small><code>{k.hint}</code> {k.lastUsedAt ? `used ${ago(k.lastUsedAt)}` : 'never used'}</small></div><IconButton icon="trash" label={`Turn off ${k.name}`} onClick={async () => { try { await api.removeKey(id, k.id); keys.reload(); } catch (e) { setBad((e as Error).message); } }} /></li>)}</ul> : null}{bad ? <p className="bad">{bad}</p> : null}<Button icon="plus" onClick={() => { setMade(''); setName(''); setBad(''); setDlg('key'); }}>New API key</Button></section>
    <section><h2>Delete</h2><p>Removes the project with all its versions and pictures. Installed apps keep showing the last screens they saved.</p><Button kind="danger" onClick={() => { setName(''); setDlg('delete'); }}>Delete project</Button></section>
    {dlg === 'versions' ? <Versions id={id} onClose={() => setDlg(undefined)} /> : null}
    {dlg === 'key' ? <Dialog title="New API key" onClose={() => { setDlg(undefined); keys.reload(); }} foot={made ? <Button kind="ink" onClick={() => { setDlg(undefined); keys.reload(); }}>Done</Button> : <Button kind="ink" disabled={!name.trim()} onClick={async () => { try { setMade((await api.addKey(id, name)).key); } catch (e) { setBad((e as Error).message); } }}>Make key</Button>}>{made ? <><p>Copy it now. It is shown only once{DEMO ? ', and in this demo it does not open anything' : ''}.</p><div className="onekey"><code>{made}</code><Copy text={made} /></div></> : <label className="field"><span>What is it for?</span><input autoFocus value={name} maxLength={40} placeholder="GitHub Actions" onChange={(e) => setName(e.target.value)} /></label>}{bad ? <p className="bad">{bad}</p> : null}</Dialog> : null}
    {dlg === 'delete' ? <Dialog title={`Delete ${p.name}?`} onClose={() => setDlg(undefined)} foot={<><Button onClick={() => setDlg(undefined)}>Keep it</Button><Button kind="ink" disabled={name !== p.name} onClick={async () => { try { await api.remove(id); go('/projects'); } catch (e) { setBad((e as Error).message); } }}>Delete for good</Button></>}><p>This cannot be undone.</p><label className="field"><span>Type {p.name} to confirm</span><input autoFocus value={name} onChange={(e) => setName(e.target.value)} /></label></Dialog> : null}
  </main>;
}
