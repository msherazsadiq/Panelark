import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { copy, did, duplicate, nudge, pasteText, removeSelected, useGuide, useStore } from '../lib/store.ts';
import { Bird, Button, I, IconButton, ThemeButton, useTitle } from '../lib/ui.tsx';
import { Canvas } from './Canvas.tsx';
import { DataDialog, JsonDialog, Preview, Publish, ThemeDialog, Versions } from './Dialogs.tsx';
import { FlowCanvas, FlowLeft, FlowRight, removeChosen, useFlowUi } from './FlowView.tsx';
import { Guide } from './Guide.tsx';
import { Left } from './Left.tsx';
import { Right } from './Right.tsx';
import '../styles/editor.css';

type Open = 'publish' | 'versions' | 'preview' | 'data' | 'theme' | 'json' | undefined;

const SIZES = 'panelark-panels';
const readSizes = (): [number, number] => { try { const v = JSON.parse(localStorage.getItem(SIZES) ?? ''); if (Array.isArray(v) && v.every((x) => typeof x === 'number')) return v as [number, number]; } catch { /* First visit. */ } return [272, 320]; };
/** The edge of a side panel. Drag it, use the arrow keys, or double-click for the usual width. */
function Edge({ side, sizes, set }: { side: 0 | 1; sizes: [number, number]; set(s: [number, number]): void }) {
  const to = (w: number) => { const n = [...sizes] as [number, number]; n[side] = Math.round(Math.max(side ? 280 : 220, Math.min(520, innerWidth * 0.4, w))); set(n); try { localStorage.setItem(SIZES, JSON.stringify(n)); } catch { /* Kept until the page closes. */ } };
  return <div className={`edge ${side ? 'r' : 'l'}`} role="separator" aria-orientation="vertical" tabIndex={0} aria-label={side ? 'Width of the right panel' : 'Width of the left panel'} aria-valuenow={sizes[side]} title="Drag to change the width"
    onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) to(side ? innerWidth - e.clientX : e.clientX); }}
    onDoubleClick={() => to(side ? 320 : 272)} onKeyDown={(e) => { const by = e.key === 'ArrowRight' ? 16 : e.key === 'ArrowLeft' ? -16 : 0; if (by) { e.preventDefault(); e.stopPropagation(); to(sizes[side] + (side ? -by : by)); } }} />;
}

export default function Editor() {
  const { id = '' } = useParams(), draft = useStore((s) => s.draft), info = useStore((s) => s.info), save = useStore((s) => s.save), message = useStore((s) => s.message), past = useStore((s) => s.past.length), future = useStore((s) => s.future.length);
  const { open, close, undo, redo, flush } = useStore.getState(), [error, setError] = useState<string>(), [dlg, setDlg] = useState<Open>(), [sizes, setSizes] = useState(readSizes);
  useTitle(info?.name ?? 'Editor');
  useEffect(() => { setError(undefined); open(id).catch((e) => setError(e.message)); return () => { close(); useFlowUi.setState({ on: false, chosen: undefined, asking: undefined, screen: undefined }); }; }, [id]);
  const flow = useFlowUi((s) => s.on);
  const see = (on: boolean) => { const s = useStore.getState(), cur = useFlowUi.getState().screen; if (on) useFlowUi.setState({ on, chosen: undefined, screen: s.pick?.screen ?? (cur && s.draft!.screens[cur] ? cur : s.draft!.app.start) }); else { useFlowUi.setState({ on, asking: undefined }); if (cur && s.draft!.screens[cur]) s.select({ screen: cur, nodes: [] }); } };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement, typing = !!t.closest('input,textarea,select,[contenteditable]'), mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
      if (mod && k === 's') { e.preventDefault(); void flush(); return; }
      if (typing || document.querySelector('dialog[open]')) return;
      if (useFlowUi.getState().on) { if (mod && (k === 'z' || k === 'y')) { e.preventDefault(); if (k === 'y' || e.shiftKey) redo(); else undo(); } else if (k === 'delete' || k === 'backspace') { e.preventDefault(); removeChosen(); } else if (k === 'escape') useFlowUi.setState({ chosen: undefined }); return; }
      const run = (f: () => void) => { e.preventDefault(); f(); };
      if (mod && k === 'z') run(e.shiftKey ? redo : undo); else if (mod && k === 'y') run(redo);
      else if (mod && k === 'c') { if (!getSelection()?.toString()) run(copy); } else if (mod && k === 'x') run(() => { if (copy()) removeSelected(); }); else if (mod && k === 'd') run(duplicate);
      else if (k === 'delete' || k === 'backspace') run(removeSelected); else if (k === 'escape') useStore.getState().select(undefined);
      else if (k === 'arrowup' || k === 'arrowleft') run(() => nudge(-1)); else if (k === 'arrowdown' || k === 'arrowright') run(() => nudge(1));
    };
    const pasted = (e: ClipboardEvent) => { if ((e.target as HTMLElement).closest?.('input,textarea,select') || document.querySelector('dialog[open]') || useFlowUi.getState().on) return; e.preventDefault(); pasteText(e.clipboardData?.getData('text/plain') ?? ''); };
    const leave = (e: BeforeUnloadEvent) => { if (useStore.getState().save !== 'saved') { void flush(); e.preventDefault(); } }, want = (e: Event) => setDlg((e as CustomEvent).detail);
    window.addEventListener('keydown', key); window.addEventListener('paste', pasted); window.addEventListener('beforeunload', leave); window.addEventListener('panelark-open', want); window.addEventListener('panelark-unlocked', flush);
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('paste', pasted); window.removeEventListener('beforeunload', leave); window.removeEventListener('panelark-open', want); window.removeEventListener('panelark-unlocked', flush); };
  }, []);
  useEffect(() => { if (dlg === 'preview') did('preview'); }, [dlg]);
  if (error) return <main className="center"><h1>This project did not open</h1><p>{error}</p><Link className="btn ink" to="/projects">Your projects</Link></main>;
  if (!draft || !info) return <main className="center"><p className="wait"><span className="spin" />Opening the project</p></main>;
  const saved = { saved: 'Saved', waiting: 'Saving', saving: 'Saving', failed: 'Not saved', conflict: 'Changed in another window' }[save];
  return <div className="editor-all"><main className="small"><Bird size={44} /><h1>The editor needs more room</h1><p>Open it on a computer, or turn your tablet sideways. You can still try your app here.</p><Button kind="ink" icon="play" onClick={() => setDlg('preview')}>Try the app</Button><Link className="btn" to={`/projects/${id}`}>Back to the project</Link></main><div className="editor" style={{ gridTemplateColumns: `${sizes[0]}px minmax(0, 1fr) ${sizes[1]}px` }}>
    <header className="bar">
      <Link to={`/projects/${id}`} className="home" aria-label="Back to the project"><Bird size={30} /></Link><div className="pname"><b>{draft.app.name}</b><small className={save === 'failed' || save === 'conflict' ? 'bad' : ''}>{saved}{save === 'failed' ? <button type="button" onClick={() => void flush()}>Try again</button> : save === 'conflict' ? <button type="button" onClick={() => void open(id)}>Load the newest</button> : null}</small></div>
      <div className="grp"><IconButton icon="undo" label="Undo" disabled={!past} onClick={undo} /><IconButton icon="redo" label="Redo" disabled={!future} onClick={redo} /></div>
      <span className="push" /><div className="seg views" role="radiogroup" aria-label="View"><button type="button" role="radio" aria-checked={!flow} onClick={() => see(false)}>Design</button><button type="button" role="radio" aria-checked={flow} onClick={() => see(true)}>Flow</button></div><span className="push" />
      <Button kind="plain" icon="theme" onClick={() => setDlg('theme')}>Theme</Button><Button kind="plain" icon="braces" onClick={() => setDlg('json')}>JSON</Button><Button kind="plain" icon="history" onClick={() => setDlg('versions')}>{info.live ? `Version ${info.live}` : 'Versions'}</Button>
      <IconButton icon="info" label="First steps" onClick={() => did('closed', !useGuide.getState().done.closed)} /><ThemeButton /><Button icon="play" onClick={() => setDlg('preview')}>Preview</Button><Button kind="ink" onClick={() => setDlg('publish')}>Publish</Button>
    </header>
    {flow ? <FlowLeft /> : <Left />}<div className="canvas">{flow ? <FlowCanvas /> : <><Canvas /><Guide /></>}<Edge side={0} sizes={sizes} set={setSizes} /><Edge side={1} sizes={sizes} set={setSizes} /></div>{flow ? <FlowRight /> : <Right />}
    {message ? <div className="say" role="status"><I n="info" />{message}</div> : null}
    </div>
    {dlg === 'publish' ? <Publish onClose={() => setDlg(undefined)} /> : dlg === 'versions' ? <Versions id={id} onClose={() => setDlg(undefined)} /> : dlg === 'preview' ? <Preview onClose={() => setDlg(undefined)} /> : dlg === 'data' ? <DataDialog onClose={() => setDlg(undefined)} /> : dlg === 'theme' ? <ThemeDialog onClose={() => setDlg(undefined)} /> : dlg === 'json' ? <JsonDialog onClose={() => setDlg(undefined)} /> : null}
  </div>;
}
