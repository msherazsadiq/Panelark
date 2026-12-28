import { useEffect, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

/** Line icons for the website and editor itself. */
const P: Record<string, string> = {
  column: 'M5 4H19V9H5ZM5 12H19V20H5Z', row: 'M4 6H10V18H4ZM14 6H20V18H14Z', stack: 'M4 4H15V15H4ZM9 19.500H20V9', scroll: 'M6 3H18V21H6ZM12 8V16M9.500 13.500L12 16L14.500 13.500', list: 'M4 6H5M9 6H20M4 12H5M9 12H20M4 18H5M9 18H20', card: 'M4 5H20V19H4ZM4 14H20',
  spacer: 'M4 5H20M4 19H20M12 9V15', text: 'M5 6V4H19V6M12 4V20M9 20H15', image: 'M4 5H20V19H4ZM4 16L9 11L13 15L16 12L20 16', star: 'M12 3L14.700 8.700L21 9.500L16.400 13.800L17.600 20L12 17L6.400 20L7.600 13.800L3 9.500L9.300 8.700Z', divider: 'M4 12H20', badge: 'M8 8H16A4 4 0 0 1 16 16H8A4 4 0 0 1 8 8Z',
  button: 'M4 8H20V16H4ZM9 12H15', textField: 'M3 7H21V17H3ZM7 10V14', switch: 'M8 7H16A5 5 0 0 1 16 17H8A5 5 0 0 1 8 7ZM16 12H16.010', checkbox: 'M4 4H20V20H4ZM8 12L11 15L16 9', select: 'M4 7H20V17H4ZM13 11L15 13L17 11', topBar: 'M4 4H20V20H4ZM4 9H20', bottomTabs: 'M4 4H20V20H4ZM4 15H20M9.300 15V20M14.700 15V20', sheet: 'M4 4H20V20H4ZM4 12H20M10 15H14',
  user: 'M8 8A4 4 0 1 0 16 8A4 4 0 1 0 8 8M4 21C4 16.500 7.500 14.500 12 14.500C16.500 14.500 20 16.500 20 21', out: 'M14 4H5V20H14M10 12H21M17 8L21 12L17 16', left: 'M15 5L8 12L15 19',
  undo: 'M9 14L4 9L9 4M4 9H14A6 6 0 0 1 14 21H11', redo: 'M15 14L20 9L15 4M20 9H10A6 6 0 0 0 10 21H13', play: 'M7 4L20 12L7 20Z', phone: 'M7 2H17V22H7ZM11 18.500H13', history: 'M3 12A9 9 0 1 0 6 5.300L3 8M3 3V8H8M12 7V12L15 14', data: 'M4 6C4 3 20 3 20 6V18C20 21 4 21 4 18ZM4 6C4 9 20 9 20 6M4 12C4 15 20 15 20 12', theme: 'M12 3A9 9 0 1 0 12 21C14 21 13 18 14 17C15.500 15.500 21 17 21 12A9 9 0 0 0 12 3ZM7.500 11H7.510M10 7H10.010M15 7.500H15.010',
  plus: 'M12 5V19M5 12H19', trash: 'M4 7H20M9 7V4H15V7M6 7L7 20H17L18 7', copy: 'M8 8H20V20H8ZM16 8V4H4V16H8', eye: 'M2 12C5 6 19 6 22 12C19 18 5 18 2 12ZM9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12', eyeOff: 'M3 3L21 21M6 7.500C4.300 8.600 3 10.200 2 12C5 17.500 12 18.700 17 16.300M10 5.600C15 4.800 20 7.500 22 12C21.500 13 20.800 14 20 14.800', lock: 'M5 11H19V20H5ZM8 11V8A4 4 0 0 1 16 8V11', unlock: 'M5 11H19V20H5ZM8 11V8A4 4 0 0 1 15.500 6',
  close: 'M6 6L18 18M18 6L6 18', check: 'M4 12.500L9.500 18L20 7', right: 'M9 5L16 12L9 19', down: 'M5 9L12 16L19 9', up: 'M5 15L12 8L19 15', search: 'M4 11A7 7 0 1 0 18 11A7 7 0 1 0 4 11M16 16L21 21', sun: 'M8 12A4 4 0 1 0 16 12A4 4 0 1 0 8 12M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6.500 6.500M17.500 17.500L19 19M19 5L17.500 6.500M6.500 17.500L5 19', moon: 'M20 14A8.500 8.500 0 1 1 10 4A7 7 0 0 0 20 14Z', menu: 'M4 7H20M4 12H20M4 17H20',
  link: 'M10 14L20 4M14 4H20V10M18 14V20H4V6H10', braces: 'M9 4C5 4 8 12 4 12C8 12 5 20 9 20M15 4C19 4 16 12 20 12C16 12 19 20 15 20', download: 'M12 4V15M7 10.500L12 15.500L17 10.500M4 20H20', arrow: 'M4 18V12H18M14 7.500L18.500 12L14 16.500', bolt: 'M13 3L5 13.500H11L10 21L19 10H12.500Z', dots: 'M6 12H6.010M12 12H12.010M18 12H18.010', info: 'M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12M12 11V16.500M12 7.500V7.600', warn: 'M12 4L21 20H3ZM12 10V14.500M12 17V17.100', key: 'M4 16A4 4 0 1 0 12 16A4 4 0 1 0 4 16M11 13L20 4M17 7L20 10', github: 'M9 20C5 21 5 18 3 18M15 21V17.500C15 16.500 15 16 14.500 15.500C17.500 15 20 14 20 9.500C20 8.300 19.500 7.200 18.700 6.300C19 5.300 19 4.300 18.600 3.300C17.500 3.300 16 4 15 4.700C13 4.200 11 4.200 9 4.700C8 4 6.500 3.300 5.400 3.300C5 4.300 5 5.300 5.300 6.300C4.500 7.200 4 8.300 4 9.500C4 14 6.500 15 9.500 15.500C9 16 9 16.600 9 17.500V21',
};
export const I = ({ n, s = 18, w = 2 }: { n: string; s?: number; w?: number }) => <svg className="i" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n] ?? ''} /></svg>;

export const Bird = ({ size = 30 }: { size?: number }) => (
  <svg width={size} height={(size * 58) / 64} viewBox="0 0 64 58" aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
    <path d="M14 24V3A21 21 0 0 1 35 24Z" fill="#FFC533" /><path d="M14 24H45A31 31 0 0 1 14 55Z" fill="#2F6BF2" /><path d="M14 38V55H0A17 17 0 0 1 14 38Z" fill="#39C3F2" /><path d="M37 24V15A9 9 0 0 1 55 15V24Z" fill="#FF5D73" /><path d="M55 14L64 19L55 24Z" fill="#FF9338" /><circle cx="46" cy="15.5" r="2.3" fill="#fff" />
  </svg>
);
export const Logo = ({ size = 24 }: { size?: number }) => <span className="logo" style={{ fontSize: size }}><Bird size={size * 1.35} /><span>Panelark</span></span>;

type B = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'ink' | 'line' | 'plain' | 'danger'; icon?: string; busy?: boolean };
export const Button = ({ kind = 'line', icon, busy, children, className = '', ...p }: B) => <button type="button" {...p} disabled={p.disabled || busy} className={`btn ${kind} ${className}`}>{icon ? <I n={icon} /> : null}{children}{busy ? <span className="spin" /> : null}</button>;
export const IconButton = ({ icon, label, on, ...p }: { icon: string; label: string; on?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) => <button type="button" aria-label={label} title={label} aria-pressed={on} {...p} className={`ibtn ${p.className ?? ''}`}><I n={icon} /></button>;

export function Dialog({ title, onClose, children, wide, foot }: { title: string; onClose(): void; children: ReactNode; wide?: boolean; foot?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  return <dialog ref={ref} className={`dlg${wide ? ' wide' : ''}`} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onPointerDown={(e) => { if (e.target === ref.current) onClose(); }}><div className="dlg-in"><header><h2>{title}</h2><IconButton icon="close" label="Close" onClick={onClose} /></header><div className="dlg-body">{children}</div>{foot ? <footer>{foot}</footer> : null}</div></dialog>;
}

export async function copyText(t: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* Some pages block the clipboard. Use the older way. */ }
  const a = Object.assign(document.createElement('textarea'), { value: t }); a.style.position = 'fixed'; a.style.opacity = '0'; (document.querySelector('dialog[open]') ?? document.body).append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok;
}
export function Copy({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" className="copy" aria-label={label} onClick={async () => { if (await copyText(text)) { setDone(true); setTimeout(() => setDone(false), 1500); } }}><I n={done ? 'check' : 'copy'} s={16} />{done ? 'Copied' : label}</button>;
}
export function useTitle(t: string) { useEffect(() => { document.title = t ? `${t} | Panelark` : 'Panelark'; }, [t]); }
export function useLoad<T>(run: () => Promise<T>, deps: unknown[]) {
  const [v, set] = useState<{ value?: T; error?: string; busy: boolean }>({ busy: true }), [n, again] = useState(0);
  useEffect(() => { let live = true; set((o) => ({ ...o, busy: true })); run().then((value) => live && set({ value, busy: false }), (e) => live && set({ error: e.message, busy: false })); return () => { live = false; }; }, [...deps, n]);
  return { ...v, reload: () => again((x) => x + 1) };
}
export const ago = (d: string) => { const s = (Date.now() - new Date(d).getTime()) / 1000; return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : s < 7 * 86400 ? `${Math.floor(s / 86400)} d ago` : new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };
export async function save(blob: Blob, name: string) {
  // The live demo runs inside a page that saves files its own way.
  const host = (window as any).claude?.use; if (typeof host === 'function') { const d = await host('downloads'); if (!d) throw new Error('This page cannot save files. Run Panelark on your computer to get the demo app.'); try { await d.save({ filename: name, data: blob }); } catch (e) { if (!/cancel|declin|denied/i.test(String((e as { code?: string }).code ?? e))) throw e; } return; }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000); }

export function ThemeButton() {
  const now = () => document.documentElement.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const [t, set] = useState(now);
  return <IconButton icon={t === 'dark' ? 'sun' : 'moon'} label={t === 'dark' ? 'Light colors' : 'Dark colors'} onClick={() => { const n = t === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = n; try { localStorage.setItem('panelark-theme', n); } catch { /* private window */ } set(n); }} />;
}
