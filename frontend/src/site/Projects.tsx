import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import type { Cover, Draft } from '@panelark/format';
import { ScreenView } from '../editor/ScreenView.tsx';
import { DEMO, api } from '../lib/api.ts';
import { sampleScope } from '../lib/tree.ts';
import { Button, Dialog, I, ago, useLoad, useTitle } from '../lib/ui.tsx';
import { useAccount } from './Site.tsx';

export function Projects() {
  useTitle('Projects'); const me = useAccount(), { value, error, busy } = useLoad(() => api.projects(), [me?.id]), [add, setAdd] = useState(false), [leave, setLeave] = useState(false);
  if (me === null) return <Navigate to="/signin" replace />;
  return <main className="wrap page"><div className="phead2"><h1>Projects</h1><Button kind="ink" icon="plus" onClick={() => setAdd(true)}>New project</Button></div>
    {error ? <p className="bad">{error}</p> : null}{busy && !value ? <p className="wait"><span className="spin" />Loading your projects</p> : null}
    {value && !value.length ? <div className="emptybox"><h2>Make your first project</h2><p>Start from the plant shop to see how screens, arrows and data fit together, or begin with an empty screen.</p><Button kind="ink" className="big" onClick={() => setAdd(true)}>New project</Button></div> : null}
    <div className="projects">{value?.map((p) => <Link key={p.id} to={`/projects/${p.id}`} className="pcard"><Picture c={p.cover} /><b>{p.name}</b><small>{p.screens} {p.screens === 1 ? 'screen' : 'screens'}, edited {ago(p.updatedAt)}</small><em className={p.live ? 'live' : ''}>{p.live ? `Version ${p.live} live` : 'Not published'}</em></Link>)}</div>
    {value ? <p className="acct">{me ? <>Signed in as {me.email}. </> : null}<button type="button" className="linkish" onClick={() => setLeave(true)}>Delete account</button></p> : null}{add ? <NewProject onClose={() => setAdd(false)} /> : null}{leave ? <DeleteAccount onClose={() => setLeave(false)} /> : null}</main>;
}
/** The project's own screens, drawn small. */
function Picture({ c }: { c?: Cover }) {
  return <div className="cover" aria-hidden="true" inert>{c ? Object.values(c.screens).map((s) => <div key={s.id} className="cover-s"><div><ScreenView grow screen={s} scope={sampleScope(c as Draft, s)} ctx={{ theme: c.app.theme, screen: s.id }} /></div></div>) : null}</div>;
}
/** Everything the person made here goes with the account. */
function DeleteAccount({ onClose }: { onClose(): void }) {
  const [pw, setPw] = useState(''), [busy, setBusy] = useState(false), [bad, setBad] = useState(''), go = useNavigate();
  return <Dialog title="Delete your account" onClose={onClose} foot={<><span className="bad">{bad}</span><Button onClick={onClose}>Cancel</Button><Button kind="danger" busy={busy} disabled={!pw && !DEMO} onClick={async () => { setBusy(true); try { await api.deleteAccount(pw); go('/'); } catch (e) { setBad((e as Error).message); setBusy(false); } }}>Delete account</Button></>}><p>This removes your account, all your projects, their versions, pictures and API keys. It cannot be undone.</p><p className="tip">Installed apps keep the last screens they saved, but cannot get new ones.</p>{DEMO ? null : <label className="field"><span>Your password</span><input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>}</Dialog>;
}
function NewProject({ onClose }: { onClose(): void }) {
  const [name, setName] = useState(''), [t, setT] = useState<'shop' | 'blank'>('shop'), [busy, setBusy] = useState(false), [bad, setBad] = useState(''), go = useNavigate();
  const make = async () => { setBusy(true); try { const p = await api.create(name.trim() || (t === 'shop' ? 'Plant shop' : 'My app'), t); go(`/projects/${p.id}/edit`); } catch (e) { setBad((e as Error).message); setBusy(false); } };
  return <Dialog title="New project" onClose={onClose} foot={<><span className="bad">{bad}</span><Button onClick={onClose}>Cancel</Button><Button kind="ink" busy={busy} onClick={make}>Create project</Button></>}><label className="field"><span>Name</span><input autoFocus value={name} maxLength={60} placeholder="Plant shop" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void make(); }} /></label>
    <div className="choices" role="radiogroup" aria-label="Start from">{([['shop', 'list', 'Plant shop', 'Three connected screens with a list, a form and example data.'], ['blank', 'phone', 'Empty app', 'One empty screen.']] as const).map(([k, i, l, d]) => <button key={k} type="button" role="radio" aria-checked={t === k} onClick={() => setT(k)}><I n={i} s={24} /><b>{l}</b><small>{d}</small></button>)}</div></Dialog>;
}
