import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { DEMO, api } from '../lib/api.ts';
import { Bird, Button, useTitle } from '../lib/ui.tsx';

export function SignIn({ fresh }: { fresh?: boolean }) {
  const [busy, setBusy] = useState(false), [bad, setBad] = useState(''), go = useNavigate(); useTitle(fresh ? 'Create an account' : 'Sign in');
  if (DEMO) return <Navigate to="/projects" replace />;
  const send = async (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? ''); setBusy(true); setBad(''); try { if (fresh) await api.signUp(v('name'), v('email'), v('password')); else await api.signIn(v('email'), v('password')); go('/projects'); } catch (x) { setBad((x as Error).message); setBusy(false); } };
  return <main className="signin"><Bird size={56} /><h1>{fresh ? 'Create an account' : 'Sign in'}</h1><form key={String(fresh)} onSubmit={send}>
    {fresh ? <label className="field"><span>Name</span><input name="name" required autoComplete="name" maxLength={80} /></label> : null}
    <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>
    <label className="field"><span>Password</span><input name="password" type="password" required minLength={fresh ? 10 : undefined} autoComplete={fresh ? 'new-password' : 'current-password'} />{fresh ? <small className="tip">At least 10 characters.</small> : null}</label>
    {bad ? <p className="bad" role="alert">{bad}</p> : null}<Button type="submit" kind="ink" className="big" busy={busy}>{fresh ? 'Create account' : 'Sign in'}</Button></form>
    <p>{fresh ? <>Have an account? <Link to="/signin">Sign in</Link></> : <>New here? <Link to="/signup">Create an account</Link></>}</p></main>;
}
