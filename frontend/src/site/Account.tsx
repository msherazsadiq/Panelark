import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { DEMO, api } from '../lib/api.ts';
import type { Account as Me } from '../lib/api.ts';
import { Button, Dialog, I, useTitle } from '../lib/ui.tsx';
import { useAccount } from './Site.tsx';

type Change = 'name' | 'email' | 'password' | 'delete';

/** Changes one thing. A new email or password needs the current password. */
function Edit({ what, me, onClose, onDone }: { what: 'name' | 'email' | 'password'; me: Me; onClose(): void; onDone(said: string): void }) {
  const [value, setValue] = useState(what === 'password' ? '' : me[what]), [pw, setPw] = useState(''), [busy, setBusy] = useState(false), [bad, setBad] = useState('');
  const save = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setBad(''); try { await api.updateAccount(what === 'name' ? { name: value } : what === 'email' ? { email: value, password: pw } : { newPassword: value, password: pw }); onDone({ name: 'Your name is changed.', email: 'Your email is changed. Use it the next time you sign in.', password: 'Your password is changed. Other browsers are signed out.' }[what]); } catch (x) { setBad((x as Error).message); setBusy(false); } };
  return <Dialog title={`Change ${what}`} onClose={onClose}><form className="acc-form" onSubmit={save}>
    {what === 'password' ? <label className="field"><span>Current password</span><input type="password" autoFocus required autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label> : null}
    <label className="field"><span>{{ name: 'Name', email: 'New email', password: 'New password' }[what]}</span><input type={what === 'name' ? 'text' : what} autoFocus={what !== 'password'} required minLength={what === 'password' ? 10 : 1} maxLength={what === 'name' ? 60 : 200} autoComplete={what === 'password' ? 'new-password' : what} value={value} onChange={(e) => setValue(e.target.value)} />{what === 'password' ? <small className="tip">At least 10 characters</small> : null}</label>
    {what === 'email' ? <label className="field"><span>Current password</span><input type="password" required autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label> : null}
    {bad ? <p className="bad" role="alert">{bad}</p> : null}<div className="acc-foot"><Button onClick={onClose}>Cancel</Button><Button type="submit" kind="ink" busy={busy}>Save</Button></div></form></Dialog>;
}

function Settings({ me, reload }: { me: Me; reload(): void }) {
  const go = useNavigate(), [open, setOpen] = useState<Change>(), [said, setSaid] = useState('');
  const row = (label: string, value: string, what: Change) => <div className="acc-row"><span>{label}</span><b>{value}</b><Button onClick={() => { setSaid(''); setOpen(what); }}>Change</Button></div>;
  return <><h1>Account</h1>{said ? <p className="acc-said" role="status"><I n="check" />{said}</p> : null}
    <section className="acc-card">{row('Name', me.name, 'name')}{row('Email', me.email, 'email')}{row('Password', '••••••••••', 'password')}</section>
    <section className="acc-card"><div className="acc-row wide"><div><b>Sign out</b><p>Only in this browser.</p></div><Button onClick={async () => { await api.signOut(); go('/'); }}>Sign out</Button></div><div className="acc-row wide"><div><b>Delete account</b><p>Removes your projects, versions, pictures and API keys for good.</p></div><Button kind="danger" onClick={() => setOpen('delete')}>Delete</Button></div></section>
    {open === 'delete' ? <DeleteAccount onClose={() => setOpen(undefined)} /> : open ? <Edit what={open} me={me} onClose={() => setOpen(undefined)} onDone={(t) => { setOpen(undefined); setSaid(t); reload(); }} /> : null}</>;
}
/** Everything the person made here goes with the account. */
function DeleteAccount({ onClose }: { onClose(): void }) {
  const [pw, setPw] = useState(''), [busy, setBusy] = useState(false), [bad, setBad] = useState(''), go = useNavigate();
  return <Dialog title="Delete your account" onClose={onClose} foot={<><span className="bad">{bad}</span><Button onClick={onClose}>Cancel</Button><Button kind="danger" busy={busy} disabled={!pw && !DEMO} onClick={async () => { setBusy(true); try { await api.deleteAccount(pw); go('/'); } catch (e) { setBad((e as Error).message); setBusy(false); } }}>Delete account</Button></>}><p>This removes your account, all your projects, their versions, pictures and API keys. It cannot be undone.</p><p className="tip">Installed apps keep the last screens they saved, but cannot get new ones.</p>{DEMO ? null : <label className="field"><span>Your password</span><input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>}</Dialog>;
}

export function Account() {
  useTitle('Account'); const me = useAccount(), [fresh, setFresh] = useState<Me>();
  if (DEMO) return <main className="center"><h1>No account needed</h1><p>In this demo your projects are kept in this browser.</p></main>;
  if (me === null) return <Navigate to="/signin" replace />;
  return <main className="wrap page acc">{me ? <Settings me={fresh ?? me} reload={() => void api.me().then((m) => m && setFresh(m))} /> : <p className="wait"><span className="spin" />Loading your account</p>}</main>;
}
