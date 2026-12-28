import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { DEMO, api } from '../lib/api.ts';
import type { Account as Me } from '../lib/api.ts';
import { Button, Dialog, I, useTitle } from '../lib/ui.tsx';
import { Face, useAccount } from './Site.tsx';

/** One form that says whether it was saved. */
function Part({ title, about, children, run, label }: { title: string; about: string; children: ReactNode; run(): Promise<string>; label: string }) {
  const [busy, setBusy] = useState(false), [note, setNote] = useState<{ ok: boolean; text: string }>();
  const go = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setNote(undefined); try { setNote({ ok: true, text: await run() }); } catch (x) { setNote({ ok: false, text: (x as Error).message }); } setBusy(false); };
  return <section className="acc-part"><div><h2>{title}</h2><p>{about}</p></div><form onSubmit={go}>{children}<div className="acc-foot"><Button type="submit" kind="ink" busy={busy}>{label}</Button>{note ? <span role="status" className={note.ok ? 'ok' : 'bad'}>{note.ok ? <I n="check" s={16} /> : null}{note.text}</span> : null}</div></form></section>;
}
const Field = ({ label, value, set, type = 'text', auto }: { label: string; value: string; set(v: string): void; type?: string; auto?: string }) => <label className="field"><span>{label}</span><input type={type} autoComplete={auto} required value={value} onChange={(e) => set(e.target.value)} /></label>;

function Settings({ me }: { me: Me }) {
  const go = useNavigate(), [name, setName] = useState(me.name), [email, setEmail] = useState(me.email), [pw1, setPw1] = useState(''), [old, setOld] = useState(''), [fresh, setFresh] = useState(''), [leave, setLeave] = useState(false);
  return <><header className="acc-head"><Face name={name} size={64} /><div><h1>{name || 'Account'}</h1><p>{me.email}</p></div><Button onClick={async () => { await api.signOut(); go('/'); }}>Sign out</Button></header>
    <Part title="Name" about="Shown beside the versions you publish." label="Save name" run={async () => { await api.updateAccount({ name }); return 'Saved'; }}><Field label="Your name" value={name} set={setName} auto="name" /></Part>
    <Part title="Email" about="You sign in with it." label="Change email" run={async () => { await api.updateAccount({ email, password: pw1 }); setPw1(''); return 'Saved. Use it the next time you sign in.'; }}><Field label="Email" type="email" value={email} set={setEmail} auto="email" /><Field label="Current password" type="password" value={pw1} set={setPw1} auto="current-password" /></Part>
    <Part title="Password" about="At least 10 characters. Changing it signs you out in other browsers." label="Change password" run={async () => { await api.updateAccount({ password: old, newPassword: fresh }); setOld(''); setFresh(''); return 'Changed'; }}><Field label="Current password" type="password" value={old} set={setOld} auto="current-password" /><Field label="New password" type="password" value={fresh} set={setFresh} auto="new-password" /></Part>
    <section className="acc-part"><div><h2>Delete account</h2><p>Removes your account, projects, versions, pictures and API keys. It cannot be undone.</p></div><div><Button kind="danger" onClick={() => setLeave(true)}>Delete account</Button></div></section>
    {leave ? <DeleteAccount onClose={() => setLeave(false)} /> : null}</>;
}
/** Everything the person made here goes with the account. */
function DeleteAccount({ onClose }: { onClose(): void }) {
  const [pw, setPw] = useState(''), [busy, setBusy] = useState(false), [bad, setBad] = useState(''), go = useNavigate();
  return <Dialog title="Delete your account" onClose={onClose} foot={<><span className="bad">{bad}</span><Button onClick={onClose}>Cancel</Button><Button kind="danger" busy={busy} disabled={!pw && !DEMO} onClick={async () => { setBusy(true); try { await api.deleteAccount(pw); go('/'); } catch (e) { setBad((e as Error).message); setBusy(false); } }}>Delete account</Button></>}><p>This removes your account, all your projects, their versions, pictures and API keys. It cannot be undone.</p><p className="tip">Installed apps keep the last screens they saved, but cannot get new ones.</p>{DEMO ? null : <label className="field"><span>Your password</span><input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>}</Dialog>;
}

export function Account() {
  useTitle('Account'); const me = useAccount();
  if (DEMO) return <main className="center"><h1>No account needed</h1><p>In this demo your projects are kept in this browser.</p></main>;
  if (me === null) return <Navigate to="/signin" replace />;
  return <main className="wrap page acc">{me ? <Settings me={me} /> : <p className="wait"><span className="spin" />Loading your account</p>}</main>;
}
