import { createContext, useContext, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Outlet } from 'react-router-dom';
import { api } from '../lib/api.ts';
import type { ServerInfo } from '../lib/api.ts';
import { Bird, Button, useTitle } from '../lib/ui.tsx';

const Info = createContext<ServerInfo | undefined>(undefined);
export const useServer = () => useContext(Info);

/** Asks for the password when this server has one. Work that is already open stays open behind it, so nothing is lost. */
export default function Gate() {
  const [info, setInfo] = useState<ServerInfo>(), [bad, setBad] = useState(''), [locked, setLocked] = useState(false);
  const look = () => api.info().then((i) => { setInfo(i); setBad(''); setLocked(i.access === 'password'); }, (e) => setBad(e.message));
  useEffect(() => { void look(); const l = () => setLocked(true); window.addEventListener('panelark-locked', l); return () => window.removeEventListener('panelark-locked', l); }, []);
  if (!info) return <main className="center">{bad ? <><h1>Panelark is not running</h1><p>Start it with <code>npm run dev</code> in the Panelark folder, then try again.</p><Button kind="ink" onClick={look}>Try again</Button></> : <p className="wait"><span className="spin" />Opening Panelark</p>}</main>;
  if (info.access === 'elsewhere') return <main className="center"><Bird size={52} /><h1>Open it on its own computer</h1><p>This Panelark has no password, so it opens only on the computer it runs on. To use it from here, set <code>PANELARK_PASSWORD</code> and start it again.</p></main>;
  return <Info.Provider value={info}>{info.access === 'in' ? <Outlet /> : null}{locked ? <Door onIn={() => { void look(); window.dispatchEvent(new Event('panelark-unlocked')); }} over={info.access === 'in'} /> : null}</Info.Provider>;
}

function Door({ onIn, over }: { onIn(): void; over: boolean }) {
  const [busy, setBusy] = useState(false), [bad, setBad] = useState(''); useTitle('Password');
  const send = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); setBusy(true); setBad(''); try { await api.signIn(String(new FormData(e.currentTarget).get('password') ?? '')); onIn(); } catch (x) { setBad((x as Error).message); setBusy(false); } };
  return <main className={`door${over ? ' over' : ''}`}><form onSubmit={send}><Bird size={52} /><h1>Panelark</h1><label className="field"><span>Password</span><input name="password" type="password" required autoFocus autoComplete="current-password" /></label>{bad ? <p className="bad" role="alert">{bad}</p> : null}<Button type="submit" kind="ink" className="big" busy={busy}>Open</Button><p className="tip">It is the <code>PANELARK_PASSWORD</code> that was set on this server.</p></form></main>;
}
