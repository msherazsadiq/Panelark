import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Cover, Draft } from '@panelark/format';
import { ScreenView } from '../editor/ScreenView.tsx';
import { api } from '../lib/api.ts';
import { importProject, readProjectFile } from '../lib/transfer.ts';
import { sampleScope } from '../lib/tree.ts';
import { Button, Dialog, I, ago, useLoad, useTitle } from '../lib/ui.tsx';

export default function Projects() {
  useTitle('Projects'); const { value, error, busy } = useLoad(() => api.projects(), []), [add, setAdd] = useState(false);
  return <main className="wrap page"><div className="phead2"><h1>Projects</h1><Button kind="ink" icon="plus" onClick={() => setAdd(true)}>New project</Button></div>
    {error ? <p className="bad">{error}</p> : null}{busy && !value ? <p className="wait"><span className="spin" />Loading your projects</p> : null}
    {value && !value.length ? <div className="emptybox"><h2>Make your first project</h2><p>Start from the plant shop to see how screens, arrows and data fit together, or begin with an empty screen. Everything stays on this server.</p><Button kind="ink" className="big" onClick={() => setAdd(true)}>New project</Button></div> : null}
    <div className="projects">{value?.map((p) => <Link key={p.id} to={`/projects/${p.id}`} className="pcard"><Picture c={p.cover} /><b>{p.name}</b><small>{p.screens} {p.screens === 1 ? 'screen' : 'screens'}, edited {ago(p.updatedAt)}</small><em className={p.live ? 'live' : ''}>{p.live ? `Version ${p.live} live` : 'Not published'}</em></Link>)}</div>
    {add ? <NewProject onClose={() => setAdd(false)} /> : null}</main>;
}
/** The project's own screens, drawn small. */
function Picture({ c }: { c?: Cover }) {
  return <div className="cover" aria-hidden="true" inert>{c ? Object.values(c.screens).map((s) => <div key={s.id} className="cover-s"><div><ScreenView grow screen={s} scope={sampleScope(c as Draft, s)} ctx={{ theme: c.app.theme, screen: s.id }} /></div></div>) : null}</div>;
}
type From = 'shop' | 'blank' | 'file';
const STARTS: [From, string, string, string][] = [['shop', 'list', 'Plant shop', 'Three connected screens with a list, a form and example data. Good for a first look.'], ['blank', 'phone', 'Empty app', 'One empty screen.'], ['file', 'download', 'From a file', 'A project saved from another Panelark.']];
function NewProject({ onClose }: { onClose(): void }) {
  const [name, setName] = useState(''), [t, setT] = useState<From>('shop'), [file, setFile] = useState<Awaited<ReturnType<typeof readProjectFile>>>(), [busy, setBusy] = useState(false), [bad, setBad] = useState(''), go = useNavigate(), usual = t === 'shop' ? 'Plant shop' : t === 'file' ? file?.name ?? '' : 'My app';
  const make = async () => { if (t === 'file' && !file) return; setBusy(true); setBad(''); try { const n = name.trim() || usual, p = t === 'file' ? await importProject(file!, n) : await api.create(n, t); go(`/projects/${p.id}/edit`); } catch (e) { setBad((e as Error).message); setBusy(false); } };
  const read = async (f?: File) => { if (!f) return; setBad(''); try { setFile(await readProjectFile(f)); } catch (e) { setFile(undefined); setBad((e as Error).message); } };
  return <Dialog title="New project" onClose={onClose} foot={<><span className="bad" role="alert">{bad}</span><Button onClick={onClose}>Cancel</Button><Button kind="ink" busy={busy} disabled={t === 'file' && !file} onClick={make}>Create project</Button></>}>
    <div className="choices three-up" role="radiogroup" aria-label="Start from">{STARTS.map(([k, i, l, d]) => <button key={k} type="button" role="radio" aria-checked={t === k} onClick={() => { setT(k); setBad(''); }}><I n={i} s={24} /><b>{l}</b><small>{d}</small></button>)}</div>
    {t === 'file' ? <label className="field"><span>Project file</span><input type="file" accept=".json,application/json" onChange={(e) => void read(e.target.files?.[0])} /><small className="tip">{file ? `${Object.keys(file.draft.screens).length} screens. ` : ''}It becomes a new project with its own ID and key.</small></label> : null}
    <label className="field"><span>Name</span><input autoFocus value={name} maxLength={60} placeholder={usual || 'My app'} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void make(); }} /></label></Dialog>;
}
